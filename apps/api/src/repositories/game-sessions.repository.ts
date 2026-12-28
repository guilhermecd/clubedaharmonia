import { Injectable } from '@nestjs/common';
import type { GameMode, GameSession, Prisma } from '../generated/prisma/client.js';
import { TransactionHost } from '../prisma/transaction-host.js';

/** A round, with how many of its questions were answered. */
export type SessionWithAnswerCount = GameSession & { _count: { answers: number } };

/** A round of the week as the reports read it. */
export interface WeekSession {
  studentId: string;
  startedAt: Date;
  finishedAt: Date | null;
  durationSeconds: number | null;
  answers: { createdAt: Date; isCorrect: boolean; question: Prisma.JsonValue }[];
}

/** Rounds of a class that count: never a teacher's trial, never deleted. */
const counted = { isTeacherTrial: false, deletedAt: null } as const;

/** The day of a Desafio do dia as stored ("2026-12-18" → that day at 00:00 UTC). */
export const challengeDay = (date: string) => new Date(`${date}T00:00:00Z`);

/**
 * Rounds (game sessions): every round played, with its questions kept as drawn, so each answer
 * is graded from that copy.
 */
@Injectable()
export class GameSessionsRepository {
  constructor(private readonly db: TransactionHost) {}

  create(data: Prisma.GameSessionUncheckedCreateInput): Promise<GameSession> {
    return this.db.client.gameSession.create({ data });
  }

  /** A round not deleted, with how many answers it has. */
  findWithAnswerCount(id: string): Promise<SessionWithAnswerCount | null> {
    return this.db.client.gameSession.findFirst({
      where: { id, deletedAt: null },
      include: { _count: { select: { answers: true } } },
    });
  }

  /**
   * The latest round of a flow of a student (a part of the trail, a teacher's trial of a level,
   * a Treino livre of a stage and game, the Revisão, a day's challenge), with its answer count:
   * the only one that can be taken up again.
   */
  latestOfFlow(where: {
    studentId: string;
    mode: GameMode;
    isTeacherTrial: boolean;
    classroomsId?: string | null;
    /** null: only rounds of no part (a Treino livre of a whole stage). */
    substage?: string | null;
    level?: number;
    stage?: string;
    game?: string;
    dailyChallengeDate?: Date;
  }): Promise<SessionWithAnswerCount | null> {
    return this.db.client.gameSession.findFirst({
      where: { ...where, deletedAt: null },
      orderBy: { startedAt: 'desc' },
      include: { _count: { select: { answers: true } } },
    });
  }

  /** The counts of a round after an answer, and its end with the last one. */
  update(
    id: string,
    data: Pick<
      Prisma.GameSessionUncheckedUpdateInput,
      'correctCount' | 'wrongCount' | 'finishedAt' | 'durationSeconds' | 'score'
    >,
  ): Promise<GameSession> {
    return this.db.client.gameSession.update({ where: { id }, data });
  }

  /** Trail rounds a student finished at this level of a part, in this content version. */
  countFinishedAtLevel(where: {
    studentId: string;
    classroomsId: string;
    substage: string;
    level: number;
    contentVersion: string;
  }): Promise<number> {
    return this.db.client.gameSession.count({
      where: { ...where, mode: 'trail', finishedAt: { not: null }, deletedAt: null },
    });
  }

  /**
   * The latest trail rounds of a student at a level of a part, in this content version, finished
   * or not (never a teacher's trial, never deleted): their questions and how many were answered.
   * Walks the index (student_id, started_at desc) and stops at the `take`-th.
   */
  latestAtLevel(
    where: { studentId: string; substage: string; level: number; contentVersion: string },
    take: number,
  ): Promise<{ questions: Prisma.JsonValue; finishedAt: Date | null; _count: { answers: number } }[]> {
    return this.db.client.gameSession.findMany({
      where: { ...where, mode: 'trail', isTeacherTrial: false, deletedAt: null },
      orderBy: { startedAt: 'desc' },
      take,
      select: { questions: true, finishedAt: true, _count: { select: { answers: true } } },
    });
  }

  /** Trail rounds a student finished in a stage. */
  countFinishedInStage(studentId: string, classroomsId: string, stage: string): Promise<number> {
    return this.db.client.gameSession.count({
      where: { studentId, classroomsId, mode: 'trail', stage, finishedAt: { not: null }, deletedAt: null },
    });
  }

  /** The students (of `studentIds`) who played a trail round of these parts since a moment. */
  async studentsWhoPlayed(
    classroomsId: string,
    studentIds: readonly string[],
    substages: readonly string[],
    since: Date,
  ): Promise<string[]> {
    const rows = await this.db.client.gameSession.findMany({
      where: {
        ...counted,
        classroomsId,
        studentId: { in: [...studentIds] },
        mode: 'trail',
        substage: { in: [...substages] },
        startedAt: { gte: since },
      },
      select: { studentId: true },
      distinct: ['studentId'],
    });
    return rows.map((r) => r.studentId);
  }

  /** Each part each student (of `studentIds`) has played on the trail at least once. */
  partsPlayed(
    classroomsId: string,
    studentIds: readonly string[],
  ): Promise<{ studentId: string; substage: string | null }[]> {
    return this.db.client.gameSession.findMany({
      where: { ...counted, classroomsId, studentId: { in: [...studentIds] }, mode: 'trail', substage: { not: null } },
      select: { studentId: true, substage: true },
      distinct: ['studentId', 'substage'],
    });
  }

  /** A student's rounds in a class started in a period, with their last answer. */
  studentRoundsBetween(
    studentId: string,
    classroomsId: string,
    start: Date,
    end: Date,
  ): Promise<
    {
      startedAt: Date;
      finishedAt: Date | null;
      durationSeconds: number | null;
      answers: { createdAt: Date }[];
    }[]
  > {
    return this.db.client.gameSession.findMany({
      where: { ...counted, studentId, classroomsId, startedAt: { gte: start, lt: end } },
      select: {
        startedAt: true,
        finishedAt: true,
        durationSeconds: true,
        answers: { select: { createdAt: true }, orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
  }

  /** A student's last finished rounds in a class, newest first. */
  lastFinished(studentId: string, classroomsId: string, take: number): Promise<GameSession[]> {
    return this.db.client.gameSession.findMany({
      where: { ...counted, studentId, classroomsId, finishedAt: { not: null } },
      orderBy: { finishedAt: 'desc' },
      take,
    });
  }

  /** The rounds of the class's students started in a period, with every answer (weekly report). */
  classRoundsBetween(
    classroomsId: string,
    studentIds: readonly string[],
    start: Date,
    end: Date,
  ): Promise<WeekSession[]> {
    return this.db.client.gameSession.findMany({
      where: { ...counted, classroomsId, studentId: { in: [...studentIds] }, startedAt: { gte: start, lt: end } },
      select: {
        studentId: true,
        startedAt: true,
        finishedAt: true,
        durationSeconds: true,
        answers: { where: { deletedAt: null }, select: { createdAt: true, isCorrect: true, question: true } },
      },
    });
  }

  /**
   * When a student finished each round in a period (`from` included, `to` left out), in any mode:
   * the days of the week on the start screen. A teacher's trial round never counts; an unfinished
   * round has no finish time.
   */
  async finishedBetween(studentId: string, from: Date, to: Date): Promise<Date[]> {
    const rows = await this.db.client.gameSession.findMany({
      where: { ...counted, studentId, finishedAt: { gte: from, lt: to } },
      select: { finishedAt: true },
    });
    return rows.map((r) => r.finishedAt!);
  }

  // ---- Desafio do dia

  /** A student's try at the challenge of a day, if any. */
  challengeTry(studentId: string, date: string): Promise<GameSession | null> {
    return this.db.client.gameSession.findFirst({
      where: { ...counted, studentId, mode: 'daily_challenge', dailyChallengeDate: challengeDay(date) },
    });
  }

  /** The tries at the challenge of a day finished in the class; with `studentIds` / `except`, among those. */
  countChallengeFinished(
    classroomsId: string,
    date: string,
    students: { in?: readonly string[]; except?: string } = {},
  ): Promise<number> {
    return this.db.client.gameSession.count({
      where: {
        ...counted,
        classroomsId,
        mode: 'daily_challenge',
        dailyChallengeDate: challengeDay(date),
        finishedAt: { not: null },
        ...(students.in ? { studentId: { in: [...students.in] } } : {}),
        ...(students.except ? { studentId: { not: students.except } } : {}),
      },
    });
  }

  /** The part and questions of the first try at a day's challenge in the class: they fix the day's challenge. */
  firstChallengeTry(
    classroomsId: string,
    date: string,
  ): Promise<{ substage: string | null; questions: Prisma.JsonValue } | null> {
    return this.db.client.gameSession.findFirst({
      where: { ...counted, classroomsId, mode: 'daily_challenge', dailyChallengeDate: challengeDay(date) },
      orderBy: { startedAt: 'asc' },
      select: { substage: true, questions: true },
    });
  }

  /** The part of each day's challenge in a class since a day (the first try of each day fixes it). */
  async challengePartsSince(classroomsId: string, since: string): Promise<{ date: string; substage: string }[]> {
    const tries = await this.db.client.gameSession.findMany({
      where: {
        ...counted,
        classroomsId,
        mode: 'daily_challenge',
        dailyChallengeDate: { gte: challengeDay(since) },
        substage: { not: null },
      },
      orderBy: [{ dailyChallengeDate: 'asc' }, { startedAt: 'asc' }],
      distinct: ['dailyChallengeDate'],
      select: { dailyChallengeDate: true, substage: true },
    });
    return tries.map((t) => ({ date: t.dailyChallengeDate!.toISOString().slice(0, 10), substage: t.substage! }));
  }

  /**
   * Holds the day's challenge of a class until the transaction ends: two first tries at once wait
   * for each other, so the second finds the first and gets its questions. Only inside
   * `TransactionHost.run`.
   */
  async lockChallengeDay(classroomsId: string, date: string): Promise<void> {
    await this.db.client
      .$queryRaw`select 1 as locked from pg_advisory_xact_lock(hashtext(${`daily-challenge:${classroomsId}:${date}`}))`;
  }
}
