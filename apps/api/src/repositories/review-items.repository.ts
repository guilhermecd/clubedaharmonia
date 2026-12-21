import { Injectable } from '@nestjs/common';
import type { GameMode, Prisma, ReviewItem } from '../generated/prisma/client.js';
import { TransactionHost } from '../prisma/transaction-host.js';

/** Which subject of which student: one item of the Revisão per key. */
export interface ReviewKey {
  studentId: string;
  classroomsId: string;
  substage: string;
  target: string;
}

/** What a miss records: the question missed and the answer given. */
export interface ReviewMiss {
  question: Prisma.InputJsonValue;
  lastAnswer: Prisma.InputJsonValue;
}

/** The Revisão dos erros: each subject a student missed, until enough right answers clear it. */
@Injectable()
export class ReviewItemsRepository {
  constructor(private readonly db: TransactionHost) {}

  /** The student's items still on the list, most missed first (any content version). */
  open(studentId: string, classroomsId: string): Promise<ReviewItem[]> {
    return this.db.client.reviewItem.findMany({
      where: { studentId, classroomsId, resolvedAt: null, deletedAt: null },
      orderBy: [{ misses: 'desc' }, { updatedAt: 'desc' }],
    });
  }

  /** One more right answer in the Revisão; returns the item as it is now. */
  countHit(id: string): Promise<ReviewItem> {
    return this.db.client.reviewItem.update({ where: { id }, data: { hits: { increment: 1 } } });
  }

  /** Takes the item off the list. */
  resolve(id: string, at: Date): Promise<ReviewItem> {
    return this.db.client.reviewItem.update({ where: { id }, data: { resolvedAt: at } });
  }

  /** Missed again in the Revisão: the same item, with the new question and answer. */
  countMissAgain(id: string, miss: ReviewMiss): Promise<ReviewItem> {
    return this.db.client.reviewItem.update({ where: { id }, data: { ...miss, misses: { increment: 1 } } });
  }

  /**
   * Adds the subject to the list if the student does not have it yet. Safe when two answers
   * arrive at once: only one row is ever made (unique key), and this says whether it was this one.
   */
  async addIfAbsent(key: ReviewKey, stage: string, source: GameMode, miss: ReviewMiss): Promise<boolean> {
    const { count } = await this.db.client.reviewItem.createMany({
      data: [{ ...key, stage, source, ...miss }],
      skipDuplicates: true,
    });
    return count === 1;
  }

  findByKey(key: ReviewKey): Promise<ReviewItem | null> {
    return this.db.client.reviewItem.findUnique({ where: { studentId_classroomsId_substage_target: key } });
  }

  /**
   * Missed again outside the Revisão. A subject already cleared comes back to the list from zero;
   * one still on it keeps its hits.
   */
  countMiss(item: Pick<ReviewItem, 'id' | 'resolvedAt'>, source: GameMode, miss: ReviewMiss): Promise<ReviewItem> {
    return this.db.client.reviewItem.update({
      where: { id: item.id },
      data: { source, ...miss, misses: { increment: 1 }, ...(item.resolvedAt ? { resolvedAt: null, hits: 0 } : {}) },
    });
  }
}
