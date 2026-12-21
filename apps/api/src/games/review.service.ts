import { type TrailAnswer, type TrailQuestion, isCurrentQuestion, reviewTarget } from '@clube/games';
import { Injectable } from '@nestjs/common';
import type { GameMode, ReviewItem } from '../generated/prisma/client.js';
import { ReviewItemsRepository } from '../repositories/review-items.repository.js';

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

/**
 * The Revisão dos erros: every wrong answer of a class's round puts its subject on the student's
 * list (or counts it again); right answers given in the Revisão take it off.
 */
@Injectable()
export class ReviewService {
  constructor(private readonly items: ReviewItemsRepository) {}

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
   * The errors still on the list, most missed first. An error kept from content 1.0 whose question
   * left the app (the stems of T4.8) stays in the history as it was, but is never offered again.
   */
  async openItems(studentId: string, classroomsId: string): Promise<ReviewItem[]> {
    const items = await this.items.open(studentId, classroomsId);
    return items.filter((item) => isCurrentQuestion(item.question));
  }
}
