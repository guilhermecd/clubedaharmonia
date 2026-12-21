import { type TrailAnswer, type TrailQuestion, reviewTarget } from '@clube/games';
import { parseTrailAnswer, readStoredQuestion } from '@clube/games/stored';
import { Injectable, Logger } from '@nestjs/common';
import type { GameMode, ReviewItem } from '../generated/prisma/client.js';
import { ReviewItemsRepository } from '../repositories/review-items.repository.js';
import { StageCatalog } from '../trail/stage-catalog.js';

/** Right answers in the Revisão that take an error off the list. */
export const REVIEW_HITS_TO_CLEAR = 2;

/** An answer just graded, as the Revisão needs it. */
export interface GradedAnswer {
  substage: string;
  level: number;
  question: TrailQuestion;
  answer: TrailAnswer;
  isCorrect: boolean;
}

/** An error on the list, its question and last answer read back and checked. */
export interface OpenReviewItem extends Omit<ReviewItem, 'question' | 'lastAnswer'> {
  readonly question: TrailQuestion;
  readonly lastAnswer: TrailAnswer;
}

/**
 * The Revisão dos erros: every wrong answer of a class's round puts its subject on the student's
 * list (or counts it again); right answers given in the Revisão take it off.
 */
@Injectable()
export class ReviewService {
  private readonly logger = new Logger(ReviewService.name);

  constructor(
    private readonly items: ReviewItemsRepository,
    private readonly catalog: StageCatalog,
  ) {}

  /**
   * Keeps the list up to date after an answer. `reviewItemId` is the item a Revisão question
   * was drawn for. Runs inside the transaction of the answer.
   */
  async recordAnswer(
    session: { studentId: string; classroomsId: string; mode: GameMode },
    graded: GradedAnswer,
    reviewItemId: string | undefined,
    now = new Date(),
  ): Promise<void> {
    const { substage, level, question, answer, isCorrect } = graded;
    if (isCorrect) {
      if (session.mode !== 'review' || !reviewItemId) return;
      const item = await this.items.countHit(reviewItemId);
      if (item.hits >= REVIEW_HITS_TO_CLEAR && !item.resolvedAt) await this.items.resolve(item.id, now);
      return;
    }
    const miss = { question: JSON.parse(JSON.stringify(question)) as object, lastAnswer: { ...answer } };
    // missed again in the Revisão: the same item (a sound question there is a new draw); it keeps
    // where the error first came from (trail, practice, challenge)
    if (session.mode === 'review' && reviewItemId) {
      await this.items.countMissAgain(reviewItemId, miss);
      return;
    }
    const key = {
      studentId: session.studentId,
      classroomsId: session.classroomsId,
      substage,
      target: reviewTarget(question, level, answer),
    };
    if (await this.items.addIfAbsent(key, substage.split('.')[0]!, session.mode, miss)) return;
    const existing = await this.items.findByKey(key);
    if (existing) await this.items.countMiss(existing, session.mode, miss);
  }

  /**
   * The errors still on the list, most missed first, their question checked. An error kept from
   * content 1.0 whose question left the app (the stems of T4.8, the melody of T2.7) stays in the
   * history as it was, but is never offered again; one whose record does not fit is not offered
   * either, and is reported: the record is never changed or deleted here. An error of a stage not
   * open in this environment (`STAGE_AVAILABILITY`) is kept as it is and comes back if the stage
   * opens again; meanwhile it is neither offered nor counted.
   */
  async openItems(studentId: string, classroomsId: string): Promise<OpenReviewItem[]> {
    const items = await this.items.open(studentId, classroomsId);
    const open = new Set<string>(this.catalog.available());
    return items.flatMap((item): OpenReviewItem[] => {
      if (!open.has(item.stage)) return [];
      const read = readStoredQuestion(item.question);
      if (read.status === 'retired') return [];
      const last = parseTrailAnswer(item.lastAnswer);
      if (read.status === 'invalid' || !last.ok) {
        const problem = read.status === 'invalid' ? read.problem : last.ok ? '' : `lastAnswer ${last.problem}`;
        this.logger.warn(`review item ${item.id} kept, not offered: ${problem}`);
        return [];
      }
      return [{ ...item, question: read.question, lastAnswer: last.value }];
    });
  }
}
