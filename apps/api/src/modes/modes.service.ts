import {
  type PracticeGame,
  type TrailQuestion,
  PRACTICE_GAMES,
  TRAIL,
  TRAIL_RULES,
  challengePart,
  challengeSeed,
  drawMixedRound,
  drawReviewRound,
  partSubject,
  findStage,
  findSubstage,
  isCurrentQuestion,
  newSeed,
  plannedTrailRound,
  partsWithGame,
  publicQuestion,
  rightAnswerOf,
  saoPauloDate,
  streakDays,
} from '@clube/games';
import { ConflictException, Injectable } from '@nestjs/common';
import type { AuthUser } from '../common/auth/auth-user.js';
import { studentClassroom } from '../common/student-classroom.js';
import type { MixedRoundDto } from '../games/dto/mixed-round.dto.js';
import { GamesService, type StoredQuestion, questionDto } from '../games/games.service.js';
import type { ReviewItem } from '../generated/prisma/client.js';
import { isOwn, releasedParts } from '../common/open-parts.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TrailService } from '../trail/trail.service.js';
import type {
  DailyChallengeDto,
  PracticeOptionsDto,
  ReviewItemDto,
  ReviewListDto,
  StoredAnswerDto,
  StudentSummaryDto,
} from './dto/modes.dto.js';

/** Most errors a Revisão round asks. */
const REVIEW_ROUND = TRAIL_RULES.questionsPerRound;
/** How far back the streak looks. */
const STREAK_WINDOW_DAYS = 400;

const asDate = (day: string) => new Date(`${day}T00:00:00Z`);

/**
 * Treino livre, Desafio do dia and Revisão dos erros: rounds made of the trail's questions
 * that never move the student on the trail. Every rule is here; the device only shows them.
 */
@Injectable()
export class ModesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly trail: TrailService,
    private readonly games: GamesService,
  ) {}

  // ---- Treino livre

  /** The stages the student has opened and the games of each one. */
  async practiceOptions(user: AuthUser): Promise<PracticeOptionsDto> {
    const classroomsId = await studentClassroom(this.prisma, user);
    const opened = new Set((await this.trail.progress(user.id, classroomsId)).map((r) => r.substage));
    return {
      stages: TRAIL.map((stage) => {
        const open = stage.substages.some((s) => opened.has(s.id));
        return {
          stage: stage.id,
          open,
          games: PRACTICE_GAMES.map((game) => {
            const parts = partsWithGame(stage, game);
            const blocked = parts.length === 0 ? 'notInStage' : parts.some((p) => opened.has(p)) ? null : 'notOpenYet';
            return { game, available: open && blocked === null, blocked };
          }),
        };
      }),
    };
  }

  /**
   * 10 questions of one game, drawn from the parts of the stage the student has opened, each
   * at the level reached there (the last level for a part already done).
   */
  async openPractice(user: AuthUser, stageId: string, game: PracticeGame): Promise<MixedRoundDto> {
    const classroomsId = await studentClassroom(this.prisma, user);
    const stage = findStage(stageId)!;
    const rows = new Map((await this.trail.progress(user.id, classroomsId)).map((r) => [r.substage, r]));
    const parts = partsWithGame(stage, game).flatMap((id) => {
      const row = rows.get(id);
      if (!row) return [];
      const levels = findSubstage(id)!.substage.levels;
      return [{ substage: id, level: row.completedAt ? levels : Math.min(row.level, levels) }];
    });
    if (parts.length === 0) throw new ConflictException('no open part of this stage uses this game');
    const seed = newSeed();
    return this.games.openPlannedRound(user, {
      classroomsId,
      mode: 'free_practice',
      game,
      stage: stage.id,
      seed,
      questions: drawMixedRound(parts, seed, game),
    });
  }

  // ---- Desafio do dia

  /** Today's challenge of the student's class, and the student's try if there is one. */
  async dailyChallenge(user: AuthUser, now = new Date()): Promise<DailyChallengeDto> {
    const classroomsId = await studentClassroom(this.prisma, user);
    const date = saoPauloDate(now);
    const substage = await this.challengeSubstage(classroomsId, date);
    const [mine, classmatesPlayed] = await Promise.all([
      this.prisma.gameSession.findFirst({
        where: {
          studentId: user.id,
          mode: 'daily_challenge',
          dailyChallengeDate: asDate(date),
          isTeacherTrial: false,
          deletedAt: null,
        },
      }),
      this.prisma.gameSession.count({
        where: {
          classroomsId,
          mode: 'daily_challenge',
          dailyChallengeDate: asDate(date),
          finishedAt: { not: null },
          studentId: { not: user.id },
          isTeacherTrial: false,
          deletedAt: null,
        },
      }),
    ]);
    return {
      date,
      substage,
      game: substage ? findSubstage(substage)!.substage.game : null,
      questionCount: TRAIL_RULES.questionsPerRound,
      classmatesPlayed,
      played: mine
        ? {
            correctCount: mine.correctCount,
            total: TRAIL_RULES.questionsPerRound,
            finished: mine.finishedAt !== null,
            durationSeconds: mine.durationSeconds,
          }
        : null,
    };
  }

  /** Starts today's challenge: the same 10 questions for the whole class, 1 try a day. */
  async openDailyChallenge(user: AuthUser, now = new Date()): Promise<MixedRoundDto> {
    const classroomsId = await studentClassroom(this.prisma, user);
    const date = saoPauloDate(now);
    const substage = await this.challengeSubstage(classroomsId, date);
    if (!substage) throw new ConflictException('there is no challenge for this class yet');
    const tried = await this.prisma.gameSession.count({
      where: {
        studentId: user.id,
        mode: 'daily_challenge',
        dailyChallengeDate: asDate(date),
        isTeacherTrial: false,
        deletedAt: null,
      },
    });
    if (tried > 0) throw new ConflictException('the challenge of today was already played');
    const seed = challengeSeed(classroomsId, date);
    const found = findSubstage(substage)!;
    try {
      return await this.games.openPlannedRound(user, {
        classroomsId,
        mode: 'daily_challenge',
        game: found.substage.game,
        stage: found.stage.id,
        substage,
        seed,
        dailyChallengeDate: asDate(date),
        questions: plannedTrailRound(substage, 1, seed),
      });
    } catch (error) {
      // two taps at once: the database keeps one try a day
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictException('the challenge of today was already played');
      }
      throw error;
    }
  }

  /**
   * The part of the day's challenge. The first student to open it fixes it for the day; until
   * then it comes from the stages every student of the class has opened (level 1, so all can).
   */
  async challengeSubstage(classroomsId: string, date: string): Promise<string | null> {
    const first = await this.prisma.gameSession.findFirst({
      where: {
        classroomsId,
        mode: 'daily_challenge',
        dailyChallengeDate: asDate(date),
        isTeacherTrial: false,
        deletedAt: null,
      },
      orderBy: { startedAt: 'asc' },
      select: { substage: true },
    });
    if (first?.substage) return first.substage;
    const [students, rows, released] = await Promise.all([
      this.prisma.enrollment.findMany({
        where: { classroomsId, leftAt: null, deletedAt: null },
        select: { studentId: true },
      }),
      this.prisma.stageProgress.findMany({
        where: { classroomsId, deletedAt: null },
        select: { studentId: true, stage: true, unlockedBy: true, completedAt: true },
      }),
      releasedParts(this.prisma, classroomsId),
    ]);
    const byStudent = new Map<string, Set<string>>();
    for (const r of rows.filter(isOwn))
      byStudent.set(r.studentId, (byStudent.get(r.studentId) ?? new Set()).add(r.stage));
    const forAll = new Set([...released.keys()].map((id) => findSubstage(id)?.stage.id));
    // a student who has not played yet has the first stage open
    const common = TRAIL.map((s) => s.id).filter(
      (stage) =>
        forAll.has(stage) || students.every((s) => (byStudent.get(s.studentId) ?? new Set([TRAIL[0]!.id])).has(stage)),
    );
    return challengePart(common, challengeSeed(classroomsId, date)) ?? null;
  }

  // ---- Revisão dos erros

  /** The errors still to train, most missed first. */
  async reviewList(user: AuthUser): Promise<ReviewListDto> {
    const classroomsId = await studentClassroom(this.prisma, user);
    const items = await this.openItems(user.id, classroomsId);
    return { items: items.map(toReviewItemDto) };
  }

  /**
   * A Revisão round: a new question for each of the first (up to 10) errors on the list, of any
   * type, about the same subject.
   * With the sound of the app off, the sound errors stay on the list for later.
   */
  async openReview(user: AuthUser, withoutSound = false): Promise<MixedRoundDto> {
    const classroomsId = await studentClassroom(this.prisma, user);
    const items = (await this.openItems(user.id, classroomsId))
      .filter((i) => !withoutSound || (i.question as unknown as TrailQuestion).kind !== 'listen')
      .slice(0, REVIEW_ROUND);
    if (items.length === 0) throw new ConflictException('there are no errors to review');
    const seed = newSeed();
    const round = drawReviewRound(
      items.map((i) => ({
        substage: i.substage,
        target: i.target,
        question: i.question as unknown as TrailQuestion,
      })),
      seed,
    );
    const questions: StoredQuestion[] = round.map((q, i) => ({ ...q, reviewItemId: items[i]!.id }));
    return this.games.openPlannedRound(user, { classroomsId, mode: 'review', game: 'mixed', seed, questions });
  }

  /**
   * The errors still on the list. An error kept from content 1.0 whose question left the app (the
   * stems of T4.8) stays in the history as it was, but is never offered again.
   */
  private async openItems(studentId: string, classroomsId: string) {
    const items = await this.prisma.reviewItem.findMany({
      where: { studentId, classroomsId, resolvedAt: null, deletedAt: null },
      orderBy: [{ misses: 'desc' }, { updatedAt: 'desc' }],
    });
    return items.filter((item) => isCurrentQuestion(item.question));
  }

  // ---- Início

  /** Days in a row and the size of the Revisão, for the start screen. */
  async summary(user: AuthUser, now = new Date()): Promise<StudentSummaryDto> {
    const classroomsId = await studentClassroom(this.prisma, user);
    const since = new Date(now.getTime() - STREAK_WINDOW_DAYS * 86_400_000);
    const [finished, items] = await Promise.all([
      this.prisma.gameSession.findMany({
        where: { studentId: user.id, finishedAt: { gte: since }, isTeacherTrial: false, deletedAt: null },
        select: { finishedAt: true },
      }),
      this.openItems(user.id, classroomsId),
    ]);
    const reviewCount = items.length;
    const dates = finished.map((s) => saoPauloDate(s.finishedAt!));
    return { streakDays: streakDays(dates, saoPauloDate(now)), reviewCount };
  }
}

/** The right answer of a stored question. */
/** An error of the Revisão as the API sends it (to the student, and to the class's teacher). */
export function toReviewItemDto(item: ReviewItem): ReviewItemDto {
  const question = item.question as unknown as TrailQuestion;
  const subject = partSubject(item.target);
  return {
    id: item.id,
    stage: item.stage,
    substage: item.substage,
    source: item.source,
    question: questionDto(publicQuestion(question)),
    rightAnswer: { ...rightAnswerOf(question) } as StoredAnswerDto,
    lastAnswer: item.lastAnswer as StoredAnswerDto,
    misses: item.misses,
    hits: item.hits,
    level: subject?.level ?? null,
    pair: subject?.pair ? [...subject.pair] : null,
  };
}
