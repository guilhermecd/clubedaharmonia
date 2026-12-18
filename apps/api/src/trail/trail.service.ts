import {
  NEW_PROGRESS,
  type Stage,
  type Substage,
  TRAIL,
  TRAIL_RULES,
  activeVersionOf,
  applyRound,
  isPlayableV2,
  findStage,
  findSubstage,
  isPlayableSubstage,
  nextStage,
  readySubstages,
  roundsNeededOnLastLevel,
} from '@clube/games';
import type { ProgressionModel } from '../generated/prisma/client.js';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../common/auth/auth-user.js';
import { studentClassroom } from '../common/student-classroom.js';
import { ClassroomsService } from '../classrooms/classrooms.service.js';
import { dueDateOf, isFor, runningAssignments } from '../common/assignments.js';
import { type PartRow, isOwn, openParts, releasedParts } from '../common/open-parts.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  ReleaseTrailDto,
  ReleasedPartsDto,
  StageDetailDto,
  StageState,
  StudentAssignmentDto,
  SubstageDto,
  TrailDto,
  TrailOutcomeDto,
  TrailStageDto,
  UnlockResultDto,
  UnlockTrailDto,
} from './dto/trail.dto.js';

/**
 * Games the app can already play, per part. A part whose game is not here is listed
 * but cannot start a round yet (parts B and C of the trail task add the others).
 */
export function isPlayable(substage: Substage): boolean {
  return substage.assetsReady && isPlayableSubstage(substage.id);
}

/** The level of a row, or the last one when the part now has fewer levels. */
const existingLevel = (row: { level: number }, substage: Substage) => Math.min(row.level, substage.levels);

/** Where to start a trail round: everything the game session needs. */
export interface TrailRoundPlan {
  classroomsId: string;
  stage: string;
  substage: Substage;
  level: number;
  /** Content version of the stage now, kept with the round. */
  contentVersion: string;
  /** Passing rule of the class now, kept with the round. */
  progressionModel: ProgressionModel;
}

/** A finished trail round, as stored. */
interface FinishedTrailSession {
  studentId: string;
  classroomsId: string | null;
  substage: string | null;
  correctCount: number;
  contentVersion: string;
  progressionModel: ProgressionModel;
}

type Rows = PartRow[];

/** Opening again this soon undoes the closing: the part keeps the date it had. */
const UNDO_MS = 60_000;

/**
 * The trail of phase 1: the student's map, the parts of each stage, the passing rule after
 * each round and the parts a teacher opens by hand. Content comes from `packages/games`
 * (the sheets in `docs/trilha`); the database keeps one row per part of a student, and the
 * parts released to a whole class in their own table.
 */
@Injectable()
export class TrailService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly classrooms: ClassroomsService,
  ) {}

  /** The map of the 12 stages and the student's current part. */
  async getTrail(user: AuthUser): Promise<TrailDto> {
    const classroomsId = await studentClassroom(this.prisma, user);
    const rows = await this.rows(user.id, classroomsId);
    const stages = TRAIL.map((stage) => stageSummary(stage, rows));
    const assignment = await this.studentAssignment(user.id, classroomsId, rows);
    const index = currentStageIndex(stages, rows, assignment?.stage);
    const open = stages[index];
    const current =
      open && open.currentNumber !== null
        ? {
            stage: open.stage,
            stageNumber: index + 1,
            substage: TRAIL[index]!.substages[open.currentNumber - 1]!.id,
            substageNumber: open.currentNumber,
            substageCount: open.substageCount,
            doneCount: open.doneCount,
          }
        : null;
    return { stages, assignment, current };
  }

  /** The newest running task of the class that is for this student. */
  private async studentAssignment(
    studentId: string,
    classroomsId: string,
    rows: Rows,
    now = new Date(),
  ): Promise<StudentAssignmentDto | null> {
    const running = await runningAssignments(this.prisma, classroomsId, now);
    const mine = running.find((a) => isFor(a, studentId));
    if (!mine || !mine.stage) return null;
    const author = await this.prisma.user.findUnique({ where: { id: mine.createdBy }, select: { name: true } });
    const done = new Set(rows.filter((r) => r.completedAt).map((r) => r.substage));
    return {
      stage: mine.stage,
      substages: mine.substages,
      dueDate: dueDateOf(mine.dueAt)!,
      teacherName: author?.name ?? null,
      doneCount: mine.substages.filter((s) => done.has(s)).length,
    };
  }

  /** The parts of one stage, with the student's place in each. */
  async getStage(user: AuthUser, stageId: string): Promise<StageDetailDto> {
    const stage = findStage(stageId);
    if (!stage) throw new NotFoundException('no such stage');
    const classroomsId = await studentClassroom(this.prisma, user);
    const rows = await this.rows(user.id, classroomsId);
    const byId = new Map(rows.map((r) => [r.substage, r]));
    const substages: SubstageDto[] = stage.substages.map((s, i) => {
      const row = byId.get(s.id);
      return {
        substage: s.id,
        number: i + 1,
        game: s.game,
        state: !s.assetsReady ? 'comingSoon' : row?.completedAt ? 'done' : row ? 'open' : 'locked',
        levels: s.levels,
        level: row?.level ?? 1,
        goodRounds: row?.goodRounds ?? 0,
        roundsNeeded: roundsNeededOnLastLevel(s),
        hasCard: s.hasCard,
        cardSeen: Boolean(row?.cardSeenAt),
        playable: isPlayable(s),
        openedByTeacher: row !== undefined && row.unlockedBy !== 'trail',
      };
    });
    return {
      stage: stage.id,
      stageNumber: TRAIL.indexOf(stage) + 1,
      state: stageSummary(stage, rows).state,
      substages,
    };
  }

  /**
   * Checks that the student may play this part now and returns the level to play.
   * The level is always the API's choice, never the device's. Marks the card as seen.
   */
  async planRound(user: AuthUser, substageId: string, cardSeen: boolean): Promise<TrailRoundPlan> {
    const found = findSubstage(substageId);
    if (!found) throw new NotFoundException('no such part');
    const classroomsId = await studentClassroom(this.prisma, user);
    await this.ensureStarted(user.id, classroomsId);
    const key = { studentId: user.id, classroomsId, substage: substageId };
    const released = (await releasedParts(this.prisma, classroomsId)).has(substageId);
    // the first round of a released part: from now on there is progress to keep
    if (released) {
      await this.prisma.stageProgress.createMany({
        data: [{ ...key, stage: found.stage.id, unlockedBy: 'classroom' }],
        skipDuplicates: true,
      });
    }
    const row = await this.prisma.stageProgress.findUnique({ where: { studentId_classroomsId_substage: key } });
    if (!row || !(released || isOwn(row)) || !found.substage.assetsReady)
      throw new ConflictException('this part is not open');
    if (row.completedAt) throw new ConflictException('this part is already done');
    if (!isPlayable(found.substage)) throw new ConflictException('the game of this part is not ready yet');
    const contentVersion = activeVersionOf(found.stage.id);
    // a stage switched to 2.0 plays only the levels already built in it
    if (contentVersion === '2.0' && !isPlayableV2(found.substage.id, existingLevel(row, found.substage))) {
      throw new ConflictException('the game of this part is not ready yet');
    }
    if (cardSeen && !row.cardSeenAt) {
      await this.prisma.stageProgress.update({ where: { id: row.id }, data: { cardSeenAt: new Date() } });
    }
    const classroom = await this.prisma.classroom.findUniqueOrThrow({
      where: { id: classroomsId },
      select: { progressionModel: true },
    });
    return {
      classroomsId,
      stage: found.stage.id,
      substage: found.substage,
      level: existingLevel(row, found.substage),
      contentVersion,
      progressionModel: classroom.progressionModel,
    };
  }

  /**
   * Applies the passing rule to a finished trail round and opens what comes next:
   * the next part of the stage, or, when the stage is done, the first part of the next stage.
   */
  async applyFinishedRound(session: FinishedTrailSession): Promise<TrailOutcomeDto> {
    const found = session.substage ? findSubstage(session.substage) : undefined;
    if (!found || !session.classroomsId) throw new ConflictException('not a trail round');
    const { stage, substage } = found;
    const key = { studentId: session.studentId, classroomsId: session.classroomsId, substage: substage.id };
    const row = await this.prisma.stageProgress.findUnique({ where: { studentId_classroomsId_substage: key } });
    const before = row
      ? { level: existingLevel(row, substage), goodRounds: row.goodRounds, completed: Boolean(row.completedAt) }
      : NEW_PROGRESS;
    // a round of another content version (drawn before the stage changed version) never moves
    // this version's progress: attempts of two versions are not mixed
    const sameVersion = !row || row.contentVersion === session.contentVersion;
    const { progress, outcome } = sameVersion
      ? applyRound(substage, before, session.correctCount, session.progressionModel)
      : { progress: before, outcome: 'repeat' as const };

    if (row && !row.completedAt && sameVersion) {
      await this.prisma.stageProgress.update({
        where: { id: row.id },
        data: {
          level: progress.level,
          goodRounds: progress.goodRounds,
          ...(progress.completed ? { completedAt: new Date() } : {}),
        },
      });
    }

    let nextSubstage: string | null = null;
    let stageDone = false;
    if (progress.completed && !before.completed) {
      const rows = await this.rows(session.studentId, session.classroomsId);
      // a part only released to the class is still to be reached: reaching it keeps it open
      const opened = new Set(rows.filter(isOwn).map((r) => r.substage));
      // forward from here first: a teacher may have opened the stage in the middle (a task
      // from T2.3 on); the parts skipped come at the end
      const ready = readySubstages(stage);
      const after = ready.findIndex((s) => s.id === substage.id) + 1;
      const following = [...ready.slice(after), ...ready.slice(0, after)].find((s) => !opened.has(s.id));
      if (following) {
        await this.open(session.studentId, session.classroomsId, following.id, stage.id);
        nextSubstage = following.id;
      } else if (stageSummary(stage, rows).state === 'done') {
        stageDone = true;
      }
    }

    const next = nextStage(stage.id);
    const nextReady = next ? readySubstages(next)[0] : undefined;
    if (stageDone && nextReady) await this.open(session.studentId, session.classroomsId, nextReady.id, next!.id);

    const roundsInStage = await this.prisma.gameSession.count({
      where: {
        studentId: session.studentId,
        classroomsId: session.classroomsId,
        mode: 'trail',
        stage: stage.id,
        finishedAt: { not: null },
        deletedAt: null,
      },
    });

    return {
      outcome: stageDone ? 'stageDone' : outcome,
      stage: stage.id,
      substage: substage.id,
      level: progress.level,
      levels: substage.levels,
      goodRounds: progress.goodRounds,
      roundsNeeded: roundsNeededOnLastLevel(substage),
      passScore: TRAIL_RULES.passScore,
      nextSubstage,
      nextStage: stageDone ? (next?.id ?? null) : null,
      nextStageReady: stageDone && Boolean(nextReady),
      roundsInStage,
    };
  }

  /**
   * A teacher opens a part, or a whole stage (its first part), for some students of a class
   * they manage, or for the whole class. Parts already open stay as they are.
   */
  async unlock(user: AuthUser, classroomId: string, dto: UnlockTrailDto): Promise<UnlockResultDto> {
    await this.classrooms.findManaged(user, classroomId);
    if (Boolean(dto.stage) === Boolean(dto.substage)) {
      throw new BadRequestException('give either stage or substage');
    }
    let target: { stage: Stage; substage: Substage } | undefined;
    if (dto.substage) {
      const found = findSubstage(dto.substage);
      if (found) target = { stage: found.stage, substage: found.substage };
    } else {
      const stage = findStage(dto.stage!);
      const first = stage ? readySubstages(stage)[0] : undefined;
      if (stage && first) target = { stage, substage: first };
    }
    if (!target) throw new NotFoundException('no such part');
    if (!target.substage.assetsReady) throw new BadRequestException('this part is not ready yet');

    const enrollments = await this.prisma.enrollment.findMany({
      where: {
        classroomsId: classroomId,
        leftAt: null,
        deletedAt: null,
        ...(dto.studentIds ? { studentId: { in: dto.studentIds } } : {}),
      },
      select: { studentId: true },
    });
    if (dto.studentIds && enrollments.length !== new Set(dto.studentIds).size) {
      throw new NotFoundException('student not found in this classroom');
    }
    const created = await this.prisma.stageProgress.createMany({
      data: enrollments.map((e) => ({
        studentId: e.studentId,
        classroomsId: classroomId,
        stage: target.stage.id,
        substage: target.substage.id,
        unlockedBy: 'teacher' as const,
        unlockedByUserId: user.id,
      })),
      skipDuplicates: true,
    });
    const kept = await this.prisma.stageProgress.updateMany({
      where: {
        classroomsId: classroomId,
        studentId: { in: enrollments.map((e) => e.studentId) },
        substage: target.substage.id,
        unlockedBy: 'classroom',
      },
      data: { unlockedBy: 'teacher', unlockedByUserId: user.id },
    });
    return { opened: created.count + kept.count };
  }

  /**
   * The checkboxes of "Trilha da turma": releases parts to the whole class, or closes them. It
   * is kept on the class, so who joins later has them too. Closing only takes the release away:
   * what the students did stays, and so do the parts they reached or were opened for them.
   */
  async setReleased(
    user: AuthUser,
    classroomId: string,
    dto: ReleaseTrailDto,
    now = new Date(),
  ): Promise<ReleasedPartsDto> {
    await this.classrooms.findManaged(user, classroomId);
    const parts = [...new Set(dto.substages)].map((id) => {
      const found = findSubstage(id);
      if (!found) throw new NotFoundException('no such part');
      if (!found.substage.assetsReady) throw new BadRequestException(`${id} is not ready yet`);
      return { substage: id, stage: found.stage.id };
    });
    const where = { classroomsId: classroomId, substage: { in: parts.map((p) => p.substage) } };
    if (dto.released) {
      const by = { releasedByUserId: user.id };
      await this.prisma.$transaction([
        this.prisma.trailRelease.createMany({
          data: parts.map((p) => ({ ...p, ...by, classroomsId: classroomId, releasedAt: now })),
          skipDuplicates: true,
        }),
        this.prisma.trailRelease.updateMany({
          where: { ...where, deletedAt: { gte: new Date(now.getTime() - UNDO_MS) } },
          data: { ...by, deletedAt: null },
        }),
        this.prisma.trailRelease.updateMany({
          where: { ...where, deletedAt: { not: null } },
          data: { ...by, deletedAt: null, releasedAt: now },
        }),
      ]);
    } else {
      await this.prisma.trailRelease.updateMany({ where: { ...where, deletedAt: null }, data: { deletedAt: now } });
    }
    const released = await releasedParts(this.prisma, classroomId);
    return { substages: TRAIL.flatMap((s) => s.substages.map((p) => p.id)).filter((id) => released.has(id)) };
  }

  /** Every student starts with the first ready part of T1 open. */
  private async ensureStarted(studentId: string, classroomsId: string): Promise<void> {
    const first = readySubstages(TRAIL[0]!)[0]!;
    await this.prisma.stageProgress.createMany({
      data: [{ studentId, classroomsId, stage: TRAIL[0]!.id, substage: first.id }],
      skipDuplicates: true,
    });
  }

  /**
   * The first parts a student has already earned and does not have: who finished a stage while
   * the next one was still "em breve" goes on as soon as it is ready.
   */
  private async openEarned(studentId: string, classroomsId: string, rows: readonly PartRow[]): Promise<boolean> {
    const done = new Set(rows.filter((r) => r.completedAt).map((r) => r.substage));
    const own = new Set(rows.filter(isOwn).map((r) => r.substage));
    let opened = false;
    for (const stage of TRAIL) {
      const ready = readySubstages(stage);
      const next = nextStage(stage.id);
      const first = next && readySubstages(next)[0];
      if (!first || ready.length === 0 || own.has(first.id) || !ready.every((s) => done.has(s.id))) continue;
      await this.open(studentId, classroomsId, first.id, next.id);
      opened = true;
    }
    return opened;
  }

  /** The student reached this part: it is theirs, even if the class had it released already. */
  private async open(studentId: string, classroomsId: string, substage: string, stage: string): Promise<void> {
    const key = { studentId, classroomsId, substage };
    await this.prisma.stageProgress.createMany({ data: [{ ...key, stage }], skipDuplicates: true });
    await this.prisma.stageProgress.updateMany({
      where: { ...key, unlockedBy: 'classroom' },
      data: { unlockedBy: 'trail' },
    });
  }

  /** The student's open parts in this class (starting the trail if needed). */
  progress(studentId: string, classroomsId: string): Promise<Rows> {
    return this.rows(studentId, classroomsId);
  }

  private async rows(studentId: string, classroomsId: string): Promise<Rows> {
    await this.ensureStarted(studentId, classroomsId);
    const read = () =>
      this.prisma.stageProgress.findMany({
        where: { studentId, classroomsId, deletedAt: null },
        select: {
          substage: true,
          level: true,
          goodRounds: true,
          completedAt: true,
          unlockedBy: true,
          cardSeenAt: true,
          createdAt: true,
        },
      });
    let rows = await read();
    if (await this.openEarned(studentId, classroomsId, rows)) rows = await read();
    return openParts(rows, await releasedParts(this.prisma, classroomsId));
  }
}

/**
 * The stage the start screen leads to: the stage of the teacher's running task, if it is open
 * and not done; else the stage a teacher opened most recently, for the student or for the class,
 * and that is not done yet (the teacher opened it for the student to go there; of the ones opened
 * together, the first); otherwise the first open stage.
 */
export function currentStageIndex(
  stages: readonly TrailStageDto[],
  rows: Rows,
  assignmentStage?: string | undefined,
): number {
  const assigned = stages.findIndex((s) => s.stage === assignmentStage);
  if (assigned >= 0 && stages[assigned]!.state === 'open' && stages[assigned]!.currentNumber !== null) {
    return assigned;
  }
  let latest: { index: number; at: number } | undefined;
  for (const row of rows) {
    if (row.unlockedBy === 'trail' || row.completedAt) continue;
    const index = TRAIL.findIndex((stage) => stage.substages.some((s) => s.id === row.substage));
    if (stages[index]?.state !== 'open' || stages[index]?.currentNumber === null) continue;
    const at = row.createdAt.getTime();
    if (!latest || at > latest.at || (at === latest.at && index < latest.index)) latest = { index, at };
  }
  return latest?.index ?? stages.findIndex((s) => s.state === 'open');
}

/** A stage on the map, from the student's open parts. */
export function stageSummary(stage: Stage, rows: Rows): TrailStageDto {
  const ready = readySubstages(stage);
  const inStage = rows.filter((r) => stage.substages.some((s) => s.id === r.substage));
  const done = new Set(inStage.filter((r) => r.completedAt).map((r) => r.substage));
  const openIds = new Set(inStage.map((r) => r.substage));
  let state: StageState;
  if (ready.length === 0) state = 'comingSoon';
  else if (ready.every((s) => done.has(s.id))) state = 'done';
  else if (inStage.length > 0) state = 'open';
  else state = 'locked';
  const current = stage.substages.findIndex((s) => s.assetsReady && openIds.has(s.id) && !done.has(s.id));
  return {
    stage: stage.id,
    block: stage.block,
    state,
    substageCount: stage.substages.length,
    doneCount: done.size,
    currentNumber: state === 'open' && current >= 0 ? current + 1 : null,
    openedByTeacher: inStage.some((r) => r.unlockedBy !== 'trail'),
  };
}
