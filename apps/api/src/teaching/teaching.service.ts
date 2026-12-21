import {
  TRAIL,
  TRAIL_RULES,
  estimateParts,
  findStage,
  findSubstage,
  nextClosedPart,
  minimumRounds,
  readySubstages,
  saoPauloDate,
  isCurrentQuestion,
} from '@clube/games';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ClassroomsService } from '../classrooms/classrooms.service.js';
import {
  type AssignmentWithStudents,
  SHOWN_DAYS_AFTER_DUE,
  dueAtOf,
  dueDateOf,
  inTrailOrder,
  isFor,
  isOverdue,
  runningAssignments,
} from '../common/assignments.js';
import type { AuthUser } from '../common/auth/auth-user.js';
import { toReviewItemDto } from '../modes/modes.service.js';
import { ModesService } from '../modes/modes.service.js';
import { type PartRow, openParts, releasedParts } from '../common/open-parts.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { localDate, weekOf } from '../reports/week.js';
import { currentStageIndex, stageSummary, TrailService } from '../trail/trail.service.js';
import type {
  AssignmentDraftDto,
  AssignmentDto,
  AssignmentListItemDto,
  AssignmentStatus,
  ClassTodayDto,
  ClassTrailCellDto,
  ClassTrailDto,
  CreateAssignmentDto,
  CreatedAssignmentDto,
  CurrentAssignmentDto,
  StudentReportDto,
  StudentRoundDto,
} from './dto/teaching.dto.js';

type ProgressRow = PartRow & { studentId: string };

const LAST_ROUNDS = 10;
const MOST_MISSED = 3;

/**
 * What the teacher sees and does with the class's trail: tasks ("Passar tarefa"), the trail of
 * the class, one student's report and today's challenge. Only for a class the teacher manages
 * (404 otherwise, as if it did not exist).
 */
@Injectable()
export class TeachingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly classrooms: ClassroomsService,
    private readonly trail: TrailService,
    private readonly modes: ModesService,
  ) {}

  // ---- Passar tarefa

  /** The parts of a stage for the task form: which the whole class has done, and the students. */
  async draft(user: AuthUser, classroomId: string, stageId: string): Promise<AssignmentDraftDto> {
    await this.classrooms.findManaged(user, classroomId);
    const stage = findStage(stageId);
    if (!stage) throw new NotFoundException('no such stage');
    const students = await this.enrolled(classroomId);
    const rows = await this.rowsOf(
      classroomId,
      students.map((s) => s.studentId),
    );
    const inStage = (r: ProgressRow) => stage.substages.some((s) => s.id === r.substage);
    return {
      stage: stage.id,
      parts: stage.substages.map((s) => ({
        substage: s.id,
        ready: s.assetsReady,
        doneByAll:
          students.length > 0 &&
          students.every((st) =>
            rows.some((r) => r.studentId === st.studentId && r.substage === s.id && r.completedAt),
          ),
        rounds: minimumRounds(s),
      })),
      students: students.map((s) => ({
        ...s,
        reachedStage: rows.some((r) => r.studentId === s.studentId && inStage(r)),
      })),
    };
  }

  /** Gives a task: parts of one stage, until a day, for the class or some students. */
  async createAssignment(
    user: AuthUser,
    classroomId: string,
    dto: CreateAssignmentDto,
    now = new Date(),
  ): Promise<CreatedAssignmentDto> {
    await this.classrooms.findManaged(user, classroomId);
    const stage = findStage(dto.stage)!;
    const parts = inTrailOrder([...new Set(dto.substages)]);
    for (const id of parts) {
      const found = findSubstage(id);
      if (!found || found.stage.id !== stage.id) throw new BadRequestException(`${id} is not a part of ${stage.id}`);
      if (!found.substage.assetsReady) throw new BadRequestException(`${id} is not ready yet`);
    }
    if (dto.dueDate < saoPauloDate(now)) throw new BadRequestException('the due day has passed');

    const students = await this.enrolled(classroomId);
    const chosen = dto.studentIds ? [...new Set(dto.studentIds)] : null;
    if (chosen && chosen.some((id) => !students.some((s) => s.studentId === id))) {
      throw new NotFoundException('student not found in this classroom');
    }

    const created = await this.prisma.assignment.create({
      data: {
        classroomsId: classroomId,
        createdBy: user.id,
        title: stage.id,
        game: 'trail',
        stage: stage.id,
        substages: parts,
        allStudents: !chosen,
        opensStage: dto.openStage,
        dueAt: dueAtOf(dto.dueDate),
        ...(chosen ? { students: { create: chosen.map((studentId) => ({ studentId })) } } : {}),
      },
      include: { students: { select: { studentId: true } } },
    });

    // "Abrir a etapa para quem ainda não chegou nela": the first part of the task
    let opened = 0;
    if (dto.openStage) {
      const targets = chosen ?? students.map((s) => s.studentId);
      const rows = await this.rowsOf(classroomId, targets);
      const notThere = targets.filter(
        (id) => !rows.some((r) => r.studentId === id && stage.substages.some((s) => s.id === r.substage)),
      );
      if (notThere.length > 0) {
        opened = (await this.trail.unlock(user, classroomId, { substage: parts[0]!, studentIds: notThere })).opened;
      }
    }
    return { ...(await this.withProgress(created, students, now)), opened };
  }

  /** Every task of the class, newest first; the cancelled ones do not show. */
  async listAssignments(user: AuthUser, classroomId: string, now = new Date()): Promise<AssignmentListItemDto[]> {
    await this.classrooms.findManaged(user, classroomId);
    const students = await this.enrolled(classroomId);
    const [assignments, rows] = await Promise.all([
      this.prisma.assignment.findMany({
        where: {
          classroomsId: classroomId,
          deletedAt: null,
          game: 'trail',
          stage: { not: null },
          dueAt: { not: null },
        },
        include: { students: { where: { deletedAt: null }, select: { studentId: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.rowsOf(
        classroomId,
        students.map((s) => s.studentId),
      ),
    ]);
    const completed = new Set(rows.filter((r) => r.completedAt).map((r) => `${r.studentId} ${r.substage}`));
    return assignments.map((a) => {
      const targets = students.filter((s) => isFor(a, s.studentId));
      return {
        id: a.id,
        stage: a.stage!,
        substages: a.substages,
        dueDate: dueDateOf(a.dueAt)!,
        overdue: isOverdue(a.dueAt!, now),
        allStudents: a.allStudents,
        studentCount: targets.length,
        doneCount: targets.filter((s) => a.substages.every((id) => completed.has(`${s.studentId} ${id}`))).length,
        createdAt: a.createdAt,
      };
    });
  }

  /** The task shown on the class panel: the newest one due today or later (or a few days ago). */
  async currentAssignment(user: AuthUser, classroomId: string, now = new Date()): Promise<CurrentAssignmentDto> {
    await this.classrooms.findManaged(user, classroomId);
    const [latest] = await runningAssignments(this.prisma, classroomId, now, SHOWN_DAYS_AFTER_DUE);
    if (!latest) return { assignment: null };
    return { assignment: await this.withProgress(latest, await this.enrolled(classroomId), now) };
  }

  /**
   * Cancels a task. Nothing the students did changes: the parts it opened stay open and the
   * rounds count. An earlier task still on time shows again.
   */
  async cancelAssignment(user: AuthUser, classroomId: string, assignmentId: string, now = new Date()): Promise<void> {
    await this.classrooms.findManaged(user, classroomId);
    const { count } = await this.prisma.assignment.updateMany({
      where: { id: assignmentId, classroomsId: classroomId, deletedAt: null },
      data: { deletedAt: now },
    });
    if (count === 0) throw new NotFoundException('task not found in this classroom');
  }

  private async withProgress(
    assignment: AssignmentWithStudents,
    students: { studentId: string; nickname: string }[],
    now: Date,
  ): Promise<AssignmentDto> {
    const targets = students.filter((s) => isFor(assignment, s.studentId));
    const ids = targets.map((s) => s.studentId);
    const [rows, played] = await Promise.all([
      this.rowsOf(assignment.classroomsId, ids),
      // trail rounds of the task's parts since it was given
      this.prisma.gameSession.findMany({
        where: {
          classroomsId: assignment.classroomsId,
          studentId: { in: ids },
          mode: 'trail',
          substage: { in: assignment.substages },
          startedAt: { gte: assignment.createdAt },
          isTeacherTrial: false,
          deletedAt: null,
        },
        select: { studentId: true },
        distinct: ['studentId'],
      }),
    ]);
    const studentsDto = targets.map((s) => {
      const doneParts = assignment.substages.filter((id) =>
        rows.some((r) => r.studentId === s.studentId && r.substage === id && r.completedAt),
      ).length;
      const status: AssignmentStatus =
        doneParts === assignment.substages.length
          ? 'done'
          : doneParts > 0 || played.some((p) => p.studentId === s.studentId)
            ? 'inProgress'
            : 'notStarted';
      return { ...s, status, doneParts };
    });
    const count = (status: AssignmentStatus) => studentsDto.filter((s) => s.status === status).length;
    const dueDate = dueDateOf(assignment.dueAt)!;
    return {
      id: assignment.id,
      stage: assignment.stage!,
      substages: assignment.substages,
      dueDate,
      overdue: isOverdue(assignment.dueAt!, now),
      allStudents: assignment.allStudents,
      estimate: estimateParts(assignment.substages),
      doneCount: count('done'),
      inProgressCount: count('inProgress'),
      notStartedCount: count('notStarted'),
      students: studentsDto,
    };
  }

  // ---- Trilha da turma

  /** What is released and how far the class is in each part; and every student × T1…T12: done, where they are, opened by the teacher, closed. */
  async classTrail(user: AuthUser, classroomId: string): Promise<ClassTrailDto> {
    await this.classrooms.findManaged(user, classroomId);
    const students = await this.enrolled(classroomId);
    const ids = students.map((s) => s.studentId);
    const [rows, running, released, played] = await Promise.all([
      this.rowsOf(classroomId, ids),
      runningAssignments(this.prisma, classroomId, new Date()),
      releasedParts(this.prisma, classroomId),
      this.prisma.gameSession.findMany({
        where: {
          classroomsId: classroomId,
          studentId: { in: ids },
          mode: 'trail',
          substage: { not: null },
          isTeacherTrial: false,
          deletedAt: null,
        },
        select: { studentId: true, substage: true },
        distinct: ['studentId', 'substage'],
      }),
    ]);
    const completed = new Set(rows.filter((r) => r.completedAt).map((r) => `${r.studentId} ${r.substage}`));
    const started = new Set([...completed, ...played.map((p) => `${p.studentId} ${p.substage}`)]);
    /** Done: every one of these parts. In progress: played any of them. */
    const countsOf = (parts: string[]) => {
      const done = ids.filter((id) => parts.length > 0 && parts.every((p) => completed.has(`${id} ${p}`))).length;
      const begun = ids.filter((id) => parts.some((p) => started.has(`${id} ${p}`))).length;
      return { doneCount: done, inProgressCount: begun - done, notStartedCount: ids.length - begun };
    };
    return {
      stages: TRAIL.map((stage) => ({
        stage: stage.id,
        ...countsOf(readySubstages(stage).map((s) => s.id)),
        parts: stage.substages.map((s) => ({
          substage: s.id,
          ready: s.assetsReady,
          released: released.has(s.id),
          ...countsOf([s.id]),
        })),
      })),
      students: students.map((s) => {
        const mine = rowsWithStart(rows.filter((r) => r.studentId === s.studentId));
        const task = running.find((a) => isFor(a, s.studentId));
        const stages = cellsOf(mine, task?.stage ?? undefined);
        const current = stages.find((c) => c.state === 'current')?.substage;
        return {
          ...s,
          stages,
          nextSubstage: nextClosedPart(new Set(mine.map((r) => r.substage)), current)?.id ?? null,
        };
      }),
    };
  }

  // ---- Relatório do aluno

  /** One student of the class: where they are, the task, this week, the Revisão and the last rounds. */
  async studentReport(
    user: AuthUser,
    classroomId: string,
    studentId: string,
    now = new Date(),
  ): Promise<StudentReportDto> {
    const classroom = await this.classrooms.findManaged(user, classroomId);
    const enrollment = await this.prisma.enrollment.findFirst({
      where: { classroomsId: classroomId, studentId, leftAt: null, deletedAt: null },
    });
    if (!enrollment) throw new NotFoundException('student not found in this classroom');

    const week = weekOf(now);
    const inClass = { studentId, classroomsId: classroomId, isTeacherTrial: false, deletedAt: null };
    const [rawRows, weekSessions, last, openItems, running] = await Promise.all([
      this.rowsOf(classroomId, [studentId]),
      this.prisma.gameSession.findMany({
        where: { ...inClass, startedAt: { gte: week.start, lt: week.end } },
        select: {
          startedAt: true,
          finishedAt: true,
          durationSeconds: true,
          answers: { select: { createdAt: true }, orderBy: { createdAt: 'desc' }, take: 1 },
        },
      }),
      this.prisma.gameSession.findMany({
        where: { ...inClass, finishedAt: { not: null } },
        orderBy: { finishedAt: 'desc' },
        take: LAST_ROUNDS,
      }),
      this.prisma.reviewItem.findMany({
        where: { studentId, classroomsId: classroomId, resolvedAt: null, deletedAt: null },
        orderBy: [{ misses: 'desc' }, { updatedAt: 'desc' }],
      }),
      runningAssignments(this.prisma, classroomId, now),
    ]);
    const rows = rowsWithStart(rawRows);
    const task = running.find((a) => isFor(a, studentId));
    // errors kept from content 1.0 whose question left the app (stems) are history, not shown
    const reviewItems = openItems.filter((item) => isCurrentQuestion(item.question));
    const reviewCount = reviewItems.length;
    const missed = reviewItems.slice(0, MOST_MISSED);

    const stages = TRAIL.map((stage) => stageSummary(stage, rows));
    const index = currentStageIndex(stages, rows, task?.stage ?? undefined);
    const open = stages[index];
    const placeId = open?.currentNumber ? TRAIL[index]!.substages[open.currentNumber - 1]!.id : null;
    const placeRow = rows.find((r) => r.substage === placeId);

    const seconds = weekSessions.reduce((sum, s) => {
      if (s.finishedAt && s.durationSeconds !== null) return sum + s.durationSeconds;
      const lastAnswer = s.answers[0]?.createdAt;
      return sum + (lastAnswer ? Math.max(0, (lastAnswer.getTime() - s.startedAt.getTime()) / 1000) : 0);
    }, 0);
    const days = new Set(weekSessions.map((s) => localDate(s.startedAt)));

    const rounds: StudentRoundDto[] = last.map((s) => ({
      at: s.finishedAt!,
      mode: s.mode,
      substage: s.substage,
      level: s.level,
      stage: s.stage,
      correct: s.correctCount,
      total: s.correctCount + s.wrongCount,
      result: s.mode !== 'trail' ? 'practice' : s.correctCount >= TRAIL_RULES.passScore ? 'passed' : 'repeat',
    }));

    return {
      studentId,
      nickname: enrollment.nickname,
      classroomName: classroom.name,
      place: placeId ? { substage: placeId, level: placeRow?.level ?? 1 } : null,
      task:
        task && task.stage
          ? {
              stage: task.stage,
              doneParts: task.substages.filter((id) => rows.some((r) => r.substage === id && r.completedAt)).length,
              totalParts: task.substages.length,
              dueDate: dueDateOf(task.dueAt)!,
            }
          : null,
      daysThisWeek: days.size,
      minutesThisWeek: Math.round(seconds / 60),
      reviewCount,
      mostMissed: missed.map(toReviewItemDto),
      rounds,
      nextSubstage: nextClosedPart(new Set(rows.map((r) => r.substage)), placeId)?.id ?? null,
    };
  }

  // ---- Hoje

  /** Today's challenge of the class: its part and how many finished it. */
  async today(user: AuthUser, classroomId: string, now = new Date()): Promise<ClassTodayDto> {
    await this.classrooms.findManaged(user, classroomId);
    const date = saoPauloDate(now);
    const students = await this.enrolled(classroomId);
    const [challengeSubstage, played] = await Promise.all([
      this.modes.challengeSubstage(classroomId, date),
      this.prisma.gameSession.count({
        where: {
          classroomsId: classroomId,
          mode: 'daily_challenge',
          dailyChallengeDate: new Date(`${date}T00:00:00Z`),
          finishedAt: { not: null },
          isTeacherTrial: false,
          deletedAt: null,
          studentId: { in: students.map((s) => s.studentId) },
        },
      }),
    ]);
    return { date, challengeSubstage, challengePlayed: played, enrolledCount: students.length };
  }

  // ---- helpers

  private async enrolled(classroomId: string): Promise<{ studentId: string; nickname: string }[]> {
    return this.prisma.enrollment.findMany({
      where: { classroomsId: classroomId, leftAt: null, deletedAt: null, student: { deletedAt: null } },
      select: { studentId: true, nickname: true },
      orderBy: { nicknameKey: 'asc' },
    });
  }

  /** The open parts of each student, the ones released to the class included. */
  private async rowsOf(classroomId: string, studentIds: string[]): Promise<ProgressRow[]> {
    const [rows, released] = await Promise.all([
      this.prisma.stageProgress.findMany({
        where: { classroomsId: classroomId, studentId: { in: studentIds }, deletedAt: null },
        select: {
          studentId: true,
          substage: true,
          level: true,
          goodRounds: true,
          completedAt: true,
          unlockedBy: true,
          cardSeenAt: true,
          createdAt: true,
        },
      }),
      releasedParts(this.prisma, classroomId),
    ]);
    return studentIds.flatMap((studentId) =>
      openParts(
        rows.filter((r) => r.studentId === studentId),
        released,
      ).map((r) => ({ ...r, studentId })),
    );
  }
}

/**
 * A student who never opened the trail has no rows yet: the first part of T1 is open for them
 * all the same (the student's own screen creates it on the first visit).
 */
function rowsWithStart(rows: ProgressRow[]): ProgressRow[] {
  const first = TRAIL[0]!.substages.find((s) => s.assetsReady)!;
  if (rows.some((r) => r.substage === first.id)) return rows;
  return [
    ...rows,
    {
      studentId: rows[0]?.studentId ?? '',
      substage: first.id,
      level: 1,
      goodRounds: 0,
      completedAt: null,
      unlockedBy: 'trail',
      cardSeenAt: null,
      createdAt: new Date(0),
    },
  ];
}

/** The 12 cells of a student on the class trail. */
function cellsOf(rows: ProgressRow[], taskStage: string | undefined): ClassTrailCellDto[] {
  const stages = TRAIL.map((stage) => stageSummary(stage, rows));
  const current = currentStageIndex(stages, rows, taskStage);
  return stages.map((s, i) => {
    const stage = TRAIL[i]!;
    const base = { stage: s.stage, openedByTeacher: s.openedByTeacher, substage: null };
    if (s.state === 'comingSoon') return { ...base, state: 'comingSoon' };
    if (s.state === 'done') return { ...base, state: 'done' };
    if (i === current && s.currentNumber !== null) {
      return { ...base, state: 'current', substage: stage.substages[s.currentNumber - 1]!.id };
    }
    if (s.state === 'open') return { ...base, state: s.openedByTeacher ? 'openedByTeacher' : 'open' };
    return { ...base, state: 'locked' };
  });
}
