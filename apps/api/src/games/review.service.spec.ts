import { AUTHORIZED_STAGES, type TrailQuestion } from '@clube/games';
import { describe, expect, it } from 'vitest';
import type { ReviewItem } from '../generated/prisma/client.js';
import type { ReviewItemsRepository, ReviewKey } from '../repositories/review-items.repository.js';
import type { StageCatalog } from '../trail/stage-catalog.js';
import { REVIEW_HITS_TO_CLEAR, ReviewService } from './review.service.js';

/** The Revisão in memory: the service's rules without a database. */
class FakeReviewItems {
  items: ReviewItem[] = [];
  private nextId = 1;

  open = async () => this.items.filter((i) => !i.resolvedAt);
  countHit = async (id: string) => this.change(id, (i) => ({ hits: i.hits + 1 }));
  resolve = async (id: string, at: Date) => this.change(id, () => ({ resolvedAt: at }));
  countMissAgain = async (id: string, miss: object) => this.change(id, (i) => ({ ...miss, misses: i.misses + 1 }));
  findByKey = async (key: ReviewKey) => this.items.find((i) => sameKey(i, key)) ?? null;
  addIfAbsent = async (key: ReviewKey, stage: string, source: ReviewItem['source'], miss: object) => {
    if (this.items.some((i) => sameKey(i, key))) return false;
    this.items.push({
      id: String(this.nextId++),
      ...key,
      stage,
      source,
      ...miss,
      misses: 1,
      hits: 0,
      resolvedAt: null,
    } as ReviewItem);
    return true;
  };
  countMiss = async (item: Pick<ReviewItem, 'id' | 'resolvedAt'>, source: ReviewItem['source'], miss: object) =>
    this.change(item.id, (i) => ({
      source,
      ...miss,
      misses: i.misses + 1,
      ...(item.resolvedAt ? { resolvedAt: null, hits: 0 } : {}),
    }));

  private change(id: string, update: (item: ReviewItem) => Partial<ReviewItem>): ReviewItem {
    const item = this.items.find((i) => i.id === id)!;
    Object.assign(item, update(item));
    return { ...item };
  }
}
const sameKey = (i: ReviewItem, k: ReviewKey) =>
  i.studentId === k.studentId &&
  i.classroomsId === k.classroomsId &&
  i.substage === k.substage &&
  i.target === k.target;

// a question of T3.5 (a note on the staff, 4 names): the subject is its note
const question = {
  kind: 'staff',
  index: 0,
  note: { note: { letter: 'A', accidental: 0 }, octave: 4 },
  options: ['C', 'E', 'G', 'A'],
  correctIndex: 3,
} as unknown as TrailQuestion;
const wrong = { substage: 'T3.5', level: 1, question, answer: { optionIndex: 0 }, isCorrect: false };
const right = { ...wrong, answer: { optionIndex: 3 }, isCorrect: true };

function setup() {
  const items = new FakeReviewItems();
  return {
    items,
    review: new ReviewService(
      items as unknown as ReviewItemsRepository,
      {
        available: () => [...AUTHORIZED_STAGES],
      } as unknown as StageCatalog,
    ),
  };
}
const trail = { studentId: 's1', classroomsId: 'c1', mode: 'trail' as const };
const inReview = { ...trail, mode: 'review' as const };

describe('ReviewService (no database)', () => {
  it('a wrong answer puts its subject on the list once; missed again, it counts', async () => {
    const { items, review } = setup();
    await review.recordAnswer(trail, wrong, undefined);
    await review.recordAnswer({ ...trail, mode: 'free_practice' }, wrong, undefined);
    expect(items.items).toHaveLength(1);
    expect(items.items[0]).toMatchObject({ stage: 'T3', misses: 2, source: 'free_practice' });
  });

  it('a right answer outside the Revisão changes nothing', async () => {
    const { items, review } = setup();
    await review.recordAnswer(trail, wrong, undefined);
    await review.recordAnswer(trail, right, items.items[0]!.id);
    expect(items.items[0]).toMatchObject({ hits: 0, resolvedAt: null });
  });

  it(`${REVIEW_HITS_TO_CLEAR} right answers in the Revisão take it off; missed there, it keeps where it came from`, async () => {
    const { items, review } = setup();
    await review.recordAnswer(trail, wrong, undefined);
    const id = items.items[0]!.id;
    await review.recordAnswer(inReview, wrong, id);
    expect(items.items[0]).toMatchObject({ misses: 2, source: 'trail' });
    await review.recordAnswer(inReview, right, id);
    expect(items.items[0]!.resolvedAt).toBeNull();
    await review.recordAnswer(inReview, right, id, new Date('2026-12-21T12:00:00Z'));
    expect(items.items[0]!.resolvedAt).toEqual(new Date('2026-12-21T12:00:00Z'));
  });

  it('a subject already cleared comes back from zero when missed again', async () => {
    const { items, review } = setup();
    await review.recordAnswer(trail, wrong, undefined);
    Object.assign(items.items[0]!, { hits: 2, resolvedAt: new Date() });
    await review.recordAnswer(trail, wrong, undefined);
    expect(items.items[0]).toMatchObject({ hits: 0, resolvedAt: null, misses: 2 });
  });
});
