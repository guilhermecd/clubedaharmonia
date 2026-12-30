import {
  NEW_PROGRESS,
  TRAIL_RULES,
  CONTENT_VERSION,
  type Substage,
  applyRound,
  firstOpenPart,
  readySubstages,
  roundsNeededOnLastLevel,
} from '@clube/games';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { dueDateOf, isFor, runningFrom } from '../common/assignments.js';
import type { AuthUser } from '../common/auth/auth-user.js';
import { type PartRow, isOwn, openParts } from '../common/open-parts.js';
import { studentClassroom } from '../common/student-classroom.js';
import type { ProgressionModel } from '../generated/prisma/client.js';
import { AssignmentsRepository } from '../repositories/assignments.repository.js';
import { ClassroomsRepository } from '../repositories/classrooms.repository.js';
import { EnrollmentsRepository } from '../repositories/enrollments.repository.js';
import { GameSessionsRepository } from '../repositories/game-sessions.repository.js';
import { StageProgressRepository } from '../repositories/stage-progress.repository.js';
import { TrailReleasesRepository } from '../repositories/trail-releases.repository.js';
import { UsersRepository } from '../repositories/users.repository.js';
import { localDate } from '../reports/week.js';
import type {
  StageDetailDto,
  StampsDto,
  StudentAssignmentDto,
  SubstageDto,
  TrailDto,
  TrailOutcomeDto,
} from './dto/trail.dto.js';
import { StageCatalog } from './stage-catalog.js';
import { currentStageIndex, existingLevel, isPlayable, stageSummary } from './trail-map.js';

/** Where to start a trail round: everything the game session needs. */
export interface TrailRoundPlan {
  classroomsId: string;
  stage: string;
  substage: Substage;
  level: number;
  /**
   * Good rounds already made at this level: a level played in variants (T5-O19: A, B, C) plays
   * the one of the next good round, and a round under 8 plays the same one again.
   */
  goodRounds: number;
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

/** Tries to save a round's progress when another round of the same part saves at the same time. */
const SAVE_ATTEMPTS = 3;

/**
 * The student's trail: the map, the parts of each stage, whether a round may start and at which
 * level, and the passing rule after each round. Content comes from `packages/games` (the sheets
 * in `docs/trilha`); the database keeps one row per part of a student, and the parts released to
 * a whole class in their own table. What the teacher opens by hand is in `TrailReleaseService`.
 */
@Injectable()
export class TrailService {
  constructor(
    private readonly progressRows: StageProgressRepository,
    private readonly releases: TrailReleasesRepository,
    private readonly enrollments: EnrollmentsRepository,
    private readonly classrooms: ClassroomsRepository,
    private readonly assignments: AssignmentsRepository,
    private readonly sessions: GameSessionsRepository,
    private readonly users: UsersRepository,
    private readonly catalog: StageCatalog,
  ) {}

  /** The map of the 12 stages and the student's current part. */
  async getTrail(user: AuthUser): Promise<TrailDto> {
    const classroomsId = await studentClassroom(this.enrollments, user);
    const rows = await this.progress(user.id, classroomsId);
    const trail = this.catalog.trail();
    const stages = trail.map((stage) => stageSummary(stage, rows));
    const assignment = await this.studentAssignment(user.id, classroomsId, rows);
    const index = currentStageIndex(stages, rows, assignment?.stage);
    const open = stages[index];
    const current =
      open && open.currentNumber !== null
        ? {
            stage: open.stage,
            stageNumber: index + 1,
            substage: trail[index]!.substages[open.currentNumber - 1]!.id,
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
    rows: readonly PartRow[],
    now = new Date(),
  ): Promise<StudentAssignmentDto | null> {
    const running = await this.assignments.running(classroomsId, runningFrom(now));
    const mine = running.find((a) => isFor(a, studentId));
    if (!mine || !mine.stage) return null;
    const done = new Set(rows.filter((r) => r.completedAt).map((r) => r.substage));
    return {
      stage: mine.stage,
      substages: mine.substages,
      dueDate: dueDateOf(mine.dueAt)!,
      teacherName: await this.users.nameOf(mine.createdBy),
      doneCount: mine.substages.filter((s) => done.has(s)).length,
    };
  }

  /** The parts of one stage, with the student's place in each. */
  async getStage(user: AuthUser, stageId: string): Promise<StageDetailDto> {
    const stage = this.catalog.findStage(stageId);
    if (!stage) throw new NotFoundException('no such stage');
    const classroomsId = await studentClassroom(this.enrollments, user);
    const rows = await this.progress(user.id, classroomsId);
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
      stageNumber: this.catalog.trail().indexOf(stage) + 1,
      state: stageSummary(stage, rows).state,
      substages,
    };
  }

  /**
   * Checks that the student may play this part now and returns the level to play.
   * The level is always the API's choice, never the device's. Marks the card as seen.
   */
  async planRound(user: AuthUser, substageId: string, cardSeen: boolean): Promise<TrailRoundPlan> {
    const found = this.catalog.findSubstage(substageId);
    if (!found) throw new NotFoundException('no such part');
    const classroomsId = await studentClassroom(this.enrollments, user);
    await this.ensureStarted(user.id, classroomsId);
    const key = { studentId: user.id, classroomsId, substage: substageId };
    const released = (await this.releases.releasedParts(classroomsId)).has(substageId);
    // the first round of a released part: from now on there is progress to keep
    if (released) await this.progressRows.addIfAbsent([{ ...key, stage: found.stage.id, unlockedBy: 'classroom' }]);
    const row = await this.progressRows.find(key);
    if (!row || !(released || isOwn(row)) || !found.substage.assetsReady)
      throw new ConflictException('this part is not open');
    if (row.completedAt) throw new ConflictException('this part is already done');
    if (!isPlayable(found.substage)) throw new ConflictException('the game of this part is not ready yet');
    // progress made in content 1.0 and not finished moves to 2.0 only by the migration the owner
    // runs (`pnpm migration:v2`): until then the part waits, and nothing of 1.0 is touched
    if (row.contentVersion !== CONTENT_VERSION) {
      throw new ConflictException('this part is waiting for the move to content 2.0');
    }
    if (cardSeen && !row.cardSeenAt) await this.progressRows.markCardSeen(row.id, new Date());
    const level = existingLevel(row, found.substage);
    return {
      classroomsId,
      stage: found.stage.id,
      substage: found.substage,
      level,
      goodRounds: level === row.level ? row.goodRounds : 0,
      progressionModel: await this.classrooms.progressionModelOf(classroomsId),
    };
  }

  /**
   * Applies the passing rule to a finished trail round and opens what comes next:
   * the next part of the stage, or, when the stage is done, the first part of the next stage.
   * Runs inside the transaction of the last answer (`GamesService.submitAnswer`).
   */
  async applyFinishedRound(session: FinishedTrailSession): Promise<TrailOutcomeDto> {
    const found = session.substage ? this.catalog.findSubstage(session.substage) : undefined;
    if (!found || !session.classroomsId) throw new ConflictException('not a trail round');
    const { stage, substage } = found;
    const key = { studentId: session.studentId, classroomsId: session.classroomsId, substage: substage.id };

    const { before, progress, outcome, stampEarned } = await this.saveRound(key, substage, session);

    let nextSubstage: string | null = null;
    let stageDone = false;
    if (progress.completed && !before.completed) {
      const rows = await this.progress(session.studentId, session.classroomsId);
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

    const next = this.catalog.nextStage(stage.id);
    const nextReady = next ? readySubstages(next)[0] : undefined;
    if (stageDone && nextReady) await this.open(session.studentId, session.classroomsId, nextReady.id, next!.id);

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
      roundsInStage: await this.sessions.countFinishedInStage(session.studentId, session.classroomsId, stage.id),
      stampEarned,
      // the round that finished the stage's last part finished the stage: its special sticker too
      stageStampEarned: stageDone && stampEarned,
    };
  }

  /**
   * The student's stamps in the current class: one per part finished by the trail rule (the part's
   * `completedAt`, which only `applyFinishedRound` writes), with the day, in trail order. A part
   * only opened by the teacher has none; parts finished in content 1.0 keep theirs.
   *
   * Phase 9.2: and one per stage done, read from the same rows (every ready part of the stage
   * finished, as the trail map says "done"), on the day of its last part. Nothing is saved for it:
   * who finished a stage before has its sticker, and a resent last answer cannot count it twice.
   */
  async stamps(user: AuthUser): Promise<StampsDto> {
    const classroomsId = await studentClassroom(this.enrollments, user);
    const rows = await this.progressRows.finishedParts(user.id, classroomsId);
    // trail order is the order of the codes' numbers: T2.10 after T2.9, T12 after T5
    const place = (substage: string) => substage.slice(1).split('.').map(Number);
    const before = (a: string, b: string) => {
      const [sa = 0, pa = 0] = place(a);
      const [sb = 0, pb = 0] = place(b);
      return sa - sb || pa - pb;
    };
    const finished = new Map(rows.map((r) => [r.substage, r.completedAt]));
    const stages = this.catalog.trail().flatMap((stage) => {
      const ready = readySubstages(stage);
      const days = ready.map((s) => finished.get(s.id));
      if (ready.length === 0 || days.some((d) => !d)) return [];
      const last = Math.max(...days.map((d) => d!.getTime()));
      return [{ stage: stage.id, earnedOn: localDate(new Date(last)) }];
    });
    return {
      stamps: rows
        .sort((a, b) => before(a.substage, b.substage))
        .map((r) => ({ stage: r.stage, substage: r.substage, earnedOn: localDate(r.completedAt) })),
      stages,
    };
  }

  /**
   * The passing rule on the part's row, saved only if nobody saved it since it was read: two
   * rounds of the same part finished at once both count (the second reads the first's result).
   */
  private async saveRound(
    key: { studentId: string; classroomsId: string; substage: string },
    substage: Substage,
    session: FinishedTrailSession,
  ) {
    for (let attempt = 1; ; attempt++) {
      const row = await this.progressRows.find(key);
      const before = row
        ? { level: existingLevel(row, substage), goodRounds: row.goodRounds, completed: Boolean(row.completedAt) }
        : NEW_PROGRESS;
      // a round of another content version (drawn before the stage changed version) never moves
      // this version's progress: attempts of two versions are not mixed
      const sameVersion = !row || row.contentVersion === session.contentVersion;
      const { progress, outcome } = sameVersion
        ? applyRound(substage, before, session.correctCount, session.progressionModel)
        : { progress: before, outcome: 'repeat' as const };
      // nothing saved here, so no stamp: the part has no row, was already finished or is of another version
      if (!row || row.completedAt || !sameVersion) return { before, progress, outcome, stampEarned: false };
      const saved = await this.progressRows.advance(
        row.id,
        { level: row.level, goodRounds: row.goodRounds },
        {
          level: progress.level,
          goodRounds: progress.goodRounds,
          ...(progress.completed ? { completedAt: new Date() } : {}),
        },
      );
      // the stamp is earned only by the round that saved the finished part (the lock above)
      if (saved) return { before, progress, outcome, stampEarned: progress.completed && !before.completed };
      if (attempt >= SAVE_ATTEMPTS) throw new ConflictException('the part changed while saving: send the answer again');
    }
  }

  /** Every student starts with the first part of the trail open; with no stage open here, with nothing. */
  private async ensureStarted(studentId: string, classroomsId: string): Promise<void> {
    const first = firstOpenPart(this.catalog.trail());
    if (!first) return;
    await this.progressRows.addIfAbsent([
      { studentId, classroomsId, stage: first.stage.id, substage: first.substage.id },
    ]);
  }

  /**
   * The first parts a student has already earned and does not have: who finished a stage while
   * the next one was still "em breve" goes on as soon as it is ready.
   */
  private async openEarned(studentId: string, classroomsId: string, rows: readonly PartRow[]): Promise<boolean> {
    const done = new Set(rows.filter((r) => r.completedAt).map((r) => r.substage));
    const own = new Set(rows.filter(isOwn).map((r) => r.substage));
    let opened = false;
    for (const stage of this.catalog.trail()) {
      const ready = readySubstages(stage);
      const next = this.catalog.nextStage(stage.id);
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
    await this.progressRows.addIfAbsent([{ ...key, stage }]);
    await this.progressRows.claimReleased(key);
  }

  /** The student's open parts in this class (starting the trail if needed). */
  async progress(studentId: string, classroomsId: string): Promise<PartRow[]> {
    await this.ensureStarted(studentId, classroomsId);
    let rows = await this.progressRows.partRows(studentId, classroomsId);
    if (await this.openEarned(studentId, classroomsId, rows)) {
      rows = await this.progressRows.partRows(studentId, classroomsId);
    }
    return openParts(rows, await this.releases.releasedParts(classroomsId));
  }
}
