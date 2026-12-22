import { TRAIL_RULES, challengePart, challengeSeed, plannedTrailRound, saoPauloDate } from '@clube/games';
import { ConflictException, Injectable } from '@nestjs/common';
import { ClassroomsService } from '../classrooms/classrooms.service.js';
import type { AuthUser } from '../common/auth/auth-user.js';
import { isOwn } from '../common/open-parts.js';
import { isUniqueViolation } from '../prisma/prisma-errors.js';
import { studentClassroom } from '../common/student-classroom.js';
import type { MixedRoundDto } from '../games/dto/mixed-round.dto.js';
import { GamesService } from '../games/games.service.js';
import { RoundRecoveryService } from '../games/round-recovery.service.js';
import { EnrollmentsRepository } from '../repositories/enrollments.repository.js';
import { GameSessionsRepository, challengeDay } from '../repositories/game-sessions.repository.js';
import { StageProgressRepository } from '../repositories/stage-progress.repository.js';
import { StageCatalog } from '../trail/stage-catalog.js';
import { TrailReleasesRepository } from '../repositories/trail-releases.repository.js';
import type { ClassTodayDto } from '../teaching/dto/teaching.dto.js';
import type { DailyChallengeDto } from './dto/modes.dto.js';

/**
 * Desafio do dia: the same 10 questions for the whole class, one try a day, from a part every
 * student of the class has opened. The date is the seed.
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
  ) {}

  /** Today's challenge of the student's class, and the student's try if there is one. */
  async dailyChallenge(user: AuthUser, now = new Date()): Promise<DailyChallengeDto> {
    const classroomsId = await studentClassroom(this.enrollments, user);
    const date = saoPauloDate(now);
    const substage = await this.challengeSubstage(classroomsId, date);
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

  /** Starts today's challenge: the same 10 questions for the whole class, 1 try a day. */
  async openDailyChallenge(user: AuthUser, now = new Date()): Promise<MixedRoundDto> {
    const classroomsId = await studentClassroom(this.enrollments, user);
    const date = saoPauloDate(now);
    const substage = await this.challengeSubstage(classroomsId, date);
    if (!substage) throw new ConflictException('there is no challenge for this class yet');
    // the try of today was opened: it is taken up again (`GET /games/sessions/resumable`), never drawn anew
    if (await this.sessions.challengeTry(user.id, date)) {
      throw new ConflictException('the challenge of today was already played');
    }
    const seed = challengeSeed(classroomsId, date);
    const found = this.catalog.findSubstage(substage);
    if (!found) throw new ConflictException('there is no challenge for this class yet');
    try {
      return await this.games.openPlannedRound(user, {
        classroomsId,
        mode: 'daily_challenge',
        game: found.substage.game,
        stage: found.stage.id,
        substage,
        seed,
        dailyChallengeDate: challengeDay(date),
        questions: plannedTrailRound(substage, 1, seed),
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
    const [challengeSubstage, played] = await Promise.all([
      this.challengeSubstage(classroomId, date),
      this.sessions.countChallengeFinished(classroomId, date, { in: students.map((s) => s.studentId) }),
    ]);
    return { date, challengeSubstage, challengePlayed: played, enrolledCount: students.length };
  }

  /**
   * The part of the day's challenge. The first student to open it fixes it for the day; until
   * then it comes from the stages every student of the class has opened (level 1, so all can).
   * A part fixed earlier in a stage no longer open here (`STAGE_AVAILABILITY` changed) is left
   * aside, kept as it was in its tries: the day's challenge comes from the open stages.
   */
  async challengeSubstage(classroomsId: string, date: string): Promise<string | null> {
    const first = await this.sessions.firstChallengePart(classroomsId, date);
    if (first && this.catalog.findSubstage(first)) return first;
    const [students, rows, released] = await Promise.all([
      this.enrollments.studentIds(classroomsId),
      this.progressRows.stagesOfClass(classroomsId),
      this.releases.releasedParts(classroomsId),
    ]);
    const byStudent = new Map<string, Set<string>>();
    for (const r of rows.filter(isOwn))
      byStudent.set(r.studentId, (byStudent.get(r.studentId) ?? new Set()).add(r.stage));
    const forAll = new Set([...released.keys()].map((id) => this.catalog.findSubstage(id)?.stage.id));
    // a student who has not played yet has the first stage open
    const trail = this.catalog.trail();
    const common = trail
      .map((s) => s.id)
      .filter(
        (stage) =>
          forAll.has(stage) || students.every((id) => (byStudent.get(id) ?? new Set([trail[0]!.id])).has(stage)),
      );
    return challengePart(trail, common, challengeSeed(classroomsId, date)) ?? null;
  }
}
