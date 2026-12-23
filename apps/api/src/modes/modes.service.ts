import {
  type PracticeGame,
  PRACTICE_GAMES,
  TRAIL_RULES,
  drawMixedRound,
  drawReviewRound,
  newSeed,
  partsWithGame,
} from '@clube/games';
import { ConflictException, Injectable } from '@nestjs/common';
import type { AuthUser } from '../common/auth/auth-user.js';
import { studentClassroom } from '../common/student-classroom.js';
import type { MixedRoundDto } from '../games/dto/mixed-round.dto.js';
import { GamesService } from '../games/games.service.js';
import { ReviewService } from '../games/review.service.js';
import type { StoredQuestion } from '../games/stored-question.js';
import { playedWeekDays, weekOf } from '../reports/week.js';
import { EnrollmentsRepository } from '../repositories/enrollments.repository.js';
import { GameSessionsRepository } from '../repositories/game-sessions.repository.js';
import { StageCatalog } from '../trail/stage-catalog.js';
import { TrailService } from '../trail/trail.service.js';
import type { PracticeOptionsDto, ReviewListDto, StudentSummaryDto } from './dto/modes.dto.js';
import { toReviewItemDto } from './review-item.mapper.js';

/** Most errors a Revisão round asks. */
const REVIEW_ROUND = TRAIL_RULES.questionsPerRound;

/**
 * Treino livre and Revisão dos erros, and the summary of the start screen: rounds made of the
 * trail's questions that never move the student on the trail. Every rule is here; the device
 * only shows them. The Desafio do dia is in `DailyChallengeService`.
 */
@Injectable()
export class ModesService {
  constructor(
    private readonly trail: TrailService,
    private readonly games: GamesService,
    private readonly review: ReviewService,
    private readonly enrollments: EnrollmentsRepository,
    private readonly sessions: GameSessionsRepository,
    private readonly catalog: StageCatalog,
  ) {}

  // ---- Treino livre

  /** The stages the student has opened and the games of each one. */
  async practiceOptions(user: AuthUser): Promise<PracticeOptionsDto> {
    const classroomsId = await studentClassroom(this.enrollments, user);
    const opened = new Set((await this.trail.progress(user.id, classroomsId)).map((r) => r.substage));
    return {
      stages: this.catalog.trail().map((stage) => {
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
    const classroomsId = await studentClassroom(this.enrollments, user);
    const stage = this.catalog.findStage(stageId);
    if (!stage) throw new ConflictException('no open part of this stage uses this game');
    const rows = new Map((await this.trail.progress(user.id, classroomsId)).map((r) => [r.substage, r]));
    const parts = partsWithGame(stage, game).flatMap((id) => {
      const row = rows.get(id);
      if (!row) return [];
      const levels = this.catalog.findSubstage(id)!.substage.levels;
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

  // ---- Revisão dos erros

  /** The errors still to train, most missed first. */
  async reviewList(user: AuthUser): Promise<ReviewListDto> {
    const classroomsId = await studentClassroom(this.enrollments, user);
    const items = await this.review.openItems(user.id, classroomsId);
    return { items: items.map(toReviewItemDto) };
  }

  /**
   * A Revisão round: a new question for each of the first (up to 10) errors on the list, of any
   * type, about the same subject.
   * With the sound of the app off, the sound errors stay on the list for later.
   */
  async openReview(user: AuthUser, withoutSound = false): Promise<MixedRoundDto> {
    const classroomsId = await studentClassroom(this.enrollments, user);
    const items = (await this.review.openItems(user.id, classroomsId))
      .filter((i) => !withoutSound || i.question.kind !== 'listen')
      .slice(0, REVIEW_ROUND);
    if (items.length === 0) throw new ConflictException('there are no errors to review');
    const seed = newSeed();
    const round = drawReviewRound(
      items.map((i) => ({
        substage: i.substage,
        target: i.target,
        question: i.question,
      })),
      seed,
    );
    const questions: StoredQuestion[] = round.map((q, i) => ({ ...q, reviewItemId: items[i]!.id }));
    return this.games.openPlannedRound(user, { classroomsId, mode: 'review', game: 'mixed', seed, questions });
  }

  // ---- Início

  /**
   * The days of this week (Monday to Sunday, São Paulo time) with a finished round of any path and
   * any grade, and the size of the Revisão, for the start screen. Missing a day never resets anything.
   */
  async summary(user: AuthUser, now = new Date()): Promise<StudentSummaryDto> {
    const classroomsId = await studentClassroom(this.enrollments, user);
    const week = weekOf(now);
    const [finished, items] = await Promise.all([
      this.sessions.finishedBetween(user.id, week.start, week.end),
      this.review.openItems(user.id, classroomsId),
    ]);
    return { weekDays: playedWeekDays(week, finished), reviewCount: items.length };
  }
}
