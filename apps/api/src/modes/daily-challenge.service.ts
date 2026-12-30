import {
  type ChallengePlan,
  type PartReach,
  TRAIL_RULES,
  challengeSeed,
  drawDailyChallenge,
  firstOpenPart,
  planDailyChallenge,
  saoPauloDate,
} from '@clube/games';
import { ConflictException, Injectable } from '@nestjs/common';
import { ClassroomsService } from '../classrooms/classrooms.service.js';
import type { AuthUser } from '../common/auth/auth-user.js';
import { isOwn, openParts } from '../common/open-parts.js';
import { TransactionHost } from '../prisma/transaction-host.js';
import { isUniqueViolation } from '../prisma/prisma-errors.js';
import { studentClassroom } from '../common/student-classroom.js';
import type { MixedRoundDto } from '../games/dto/mixed-round.dto.js';
import { type StoredQuestion, readStoredRound } from '../games/stored-question.js';
import { GamesService } from '../games/games.service.js';
import { RoundRecoveryService } from '../games/round-recovery.service.js';
import { EnrollmentsRepository } from '../repositories/enrollments.repository.js';
import { GameSessionsRepository, challengeDay } from '../repositories/game-sessions.repository.js';
import { StageProgressRepository } from '../repositories/stage-progress.repository.js';
import { StageCatalog } from '../trail/stage-catalog.js';
import { TrailReleasesRepository } from '../repositories/trail-releases.repository.js';
import type { ClassTodayDto } from '../teaching/dto/teaching.dto.js';
import type { DailyChallengeDto } from './dto/modes.dto.js';

/** The challenge of a class on a day: its part and levels and, once someone opened it, its questions. */
interface TodayChallenge {
  plan: ChallengePlan;
  /** The questions of the first try of the day: the same for everyone after it. */
  questions?: StoredQuestion[];
}

/** A date some days before ("2026-12-22", 1 → "2026-12-21"). */
const daysBefore = (date: string, days: number) =>
  new Date(challengeDay(date).getTime() - days * 86_400_000).toISOString().slice(0, 10);

/** How far back the parts asked count: more days than any stage has parts. */
const HISTORY_DAYS = 120;

/**
 * Desafio do dia: the same 10 questions for the whole class, one try a day, from what every student
 * of the class already has (a part open to all, at the levels all have passed: `planDailyChallenge`).
 * The date is the seed; the first try of the day fixes the questions for the class.
 */
@Injectable()
export class DailyChallengeService {
  constructor(
    private readonly games: GamesService,
    private readonly recovery: RoundRecoveryService,
    private readonly classrooms: ClassroomsService,
    private readonly enrollments: EnrollmentsRepository,
    private readonly sessions: GameSessionsRepository,
    private readonly progressRows: StageProgressRepository,
    private readonly releases: TrailReleasesRepository,
    private readonly catalog: StageCatalog,
    private readonly transaction: TransactionHost,
  ) {}

  /** Today's challenge of the student's class, and the student's try if there is one. */
  async dailyChallenge(user: AuthUser, now = new Date()): Promise<DailyChallengeDto> {
    const classroomsId = await studentClassroom(this.enrollments, user);
    const date = saoPauloDate(now);
    const substage = (await this.todayChallenge(classroomsId, date))?.plan.substage ?? null;
    const [mine, classmatesPlayed] = await Promise.all([
      this.sessions.challengeTry(user.id, date),
      this.sessions.countChallengeFinished(classroomsId, date, { except: user.id }),
    ]);
    // an interrupted try goes on today, with the answers already given: it is not lost
    const canResume =
      mine !== null &&
      mine.finishedAt === null &&
      (await this.recovery.resumable(user, { flow: 'daily_challenge' }, now)).round !== null;
    return {
      date,
      substage,
      game: substage ? (this.catalog.findSubstage(substage)?.substage.game ?? null) : null,
      questionCount: TRAIL_RULES.questionsPerRound,
      classmatesPlayed,
      played: mine
        ? {
            correctCount: mine.correctCount,
            total: TRAIL_RULES.questionsPerRound,
            finished: mine.finishedAt !== null,
            durationSeconds: mine.durationSeconds,
            canResume,
          }
        : null,
    };
  }

  /**
   * Starts today's challenge: the same 10 questions for the whole class, 1 try a day. The class's
   * day is held while the try is created (`lockChallengeDay`): two first tries at once never plan
   * apart, even if the class moves on in between; the second gets the questions of the first.
   */
  async openDailyChallenge(user: AuthUser, now = new Date()): Promise<MixedRoundDto> {
    const classroomsId = await studentClassroom(this.enrollments, user);
    const date = saoPauloDate(now);
    try {
      return await this.transaction.run(async () => {
        await this.sessions.lockChallengeDay(classroomsId, date);
        const today = await this.todayChallenge(classroomsId, date);
        const found = today && this.catalog.findSubstage(today.plan.substage);
        if (!today || !found) throw new ConflictException('there is no challenge for this class yet');
        // the try of today was opened: it is taken up again (`GET /games/sessions/resumable`), never drawn anew
        if (await this.sessions.challengeTry(user.id, date)) {
          throw new ConflictException('the challenge of today was already played');
        }
        return this.games.openPlannedRound(user, {
          classroomsId,
          mode: 'daily_challenge',
          game: found.substage.game,
          stage: found.stage.id,
          substage: found.substage.id,
          seed: challengeSeed(classroomsId, date),
          dailyChallengeDate: challengeDay(date),
          questions: today.questions ?? drawDailyChallenge(today.plan, classroomsId, date),
        });
      });
    } catch (error) {
      // two taps at once: the database keeps one try a day
      if (isUniqueViolation(error)) throw new ConflictException('the challenge of today was already played');
      throw error;
    }
  }

  /** The teacher's "Hoje": today's challenge of a class they manage, and how many finished it. */
  async classToday(user: AuthUser, classroomId: string, now = new Date()): Promise<ClassTodayDto> {
    await this.classrooms.findManaged(user, classroomId);
    const date = saoPauloDate(now);
    const students = await this.enrollments.activeStudents(classroomId);
    const [today, played] = await Promise.all([
      this.todayChallenge(classroomId, date),
      this.sessions.countChallengeFinished(classroomId, date, { in: students.map((s) => s.studentId) }),
    ]);
    return {
      date,
      challengeSubstage: today?.plan.substage ?? null,
      challengePlayed: played,
      enrolledCount: students.length,
    };
  }

  /**
   * The challenge of a class on a day. The first try fixes it, questions included, so a student who
   * moves on during the day changes nothing for the others; until then it is planned from what every
   * student has (`planDailyChallenge`): the part asked longest ago in the class, never yesterday's.
   * A try fixed earlier in a stage no longer open here (`STAGE_AVAILABILITY` changed), or stored in
   * a shape this version does not know, is left as it was: the day's challenge is planned again
   * from the open stages.
   */
  private async todayChallenge(classroomsId: string, date: string): Promise<TodayChallenge | null> {
    const first = await this.sessions.firstChallengeTry(classroomsId, date);
    const found = first?.substage ? this.catalog.findSubstage(first.substage) : undefined;
    const read = found && first?.questions ? readStoredRound(first.questions) : undefined;
    if (found && read?.ok && read.value.every((q) => this.catalog.findSubstage(q.substage))) {
      const levels = [...new Set(read.value.map((q) => q.level))].sort();
      return { plan: { stage: found.stage.id, substage: found.substage.id, levels }, questions: read.value };
    }
    const [reach, history] = await Promise.all([
      this.classReach(classroomsId),
      this.sessions.challengePartsSince(classroomsId, daysBefore(date, HISTORY_DAYS)),
    ]);
    const asked = new Map(history.map((day) => [day.substage, day.date]));
    const plan = planDailyChallenge(this.catalog.trail(), reach, classroomsId, date, asked);
    return plan ? { plan } : null;
  }

  /**
   * What each student of the class has: the parts open to them (`openParts`: their own and the ones
   * released to the class), with the level reached. A student who has not played yet has the first
   * part of the trail (nothing when no stage is open here).
   */
  private async classReach(classroomsId: string): Promise<Map<string, PartReach>[]> {
    const students = await this.enrollments.studentIds(classroomsId);
    const [rows, released] = await Promise.all([
      this.progressRows.partRowsOf(classroomsId, students),
      this.releases.releasedParts(classroomsId),
    ]);
    const first = firstOpenPart(this.catalog.trail())?.substage;
    return students.map((studentId) => {
      const own = rows.filter((r) => r.studentId === studentId);
      const reach = new Map(
        openParts(own, released).map((r): [string, PartReach] => [
          r.substage,
          { level: r.level, done: r.completedAt !== null },
        ]),
      );
      if (first && !own.some(isOwn) && !reach.has(first.id)) reach.set(first.id, { level: 1, done: false });
      return reach;
    });
  }
}
