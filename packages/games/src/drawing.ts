/**
 * How a round is put together: first the order of the question types, then each question.
 * Rules of the stage sheets ("Variedade na rodada"):
 * - a round mixes the types of its level, as evenly as it can;
 * - the same type at most 3 times in a row;
 * - at most 2 yes-or-no questions in a round (guessing gets half of them right).
 */
import { type Random, pick, shuffle } from './random';
import type { TrailQuestion } from './keyboard/questions';

export const MAX_TYPE_RUN = 3;
export const MAX_YES_NO = 2;

/** State kept while a round is drawn, so questions do not repeat too much. */
export interface DrawState {
  readonly random: Random;
  /** Position of the question being drawn, from 0. */
  index: number;
  /** What the last questions asked (a note, a group...), most recent last. */
  readonly recent: string[];
  /** First key of the last keyboard that moved. */
  lastFirst?: number;
  /** Even splits still to use, by name (see `half`). */
  readonly halves: Map<string, boolean[]>;
}

export const newDrawState = (random: Random): DrawState => ({ random, index: 0, recent: [], halves: new Map() });

/** One type of question of a level. */
export interface QuestionType {
  readonly draw: (state: DrawState) => TrailQuestion;
  /** Answered with yes or no. */
  readonly yesNo?: boolean;
  /** First position (from 0) where it may come. */
  readonly from?: number;
}

/** Picks an item whose key was not drawn in each of the last 2 questions. */
export function pickVaried<T>(state: DrawState, items: readonly T[], key: (item: T) => string): T {
  const [a, b] = state.recent.slice(-2);
  const allowed = a !== undefined && a === b ? items.filter((item) => key(item) !== a) : items;
  const item = pick(state.random, allowed.length > 0 ? allowed : items);
  state.recent.push(key(item));
  return item;
}

/** An even split: of every two questions that use it, one is true. Never 3 equal in a row. */
export function half(state: DrawState, key: string): boolean {
  const left = state.halves.get(key) ?? [];
  if (left.length === 0) left.push(...shuffle(state.random, [true, false]));
  state.halves.set(key, left);
  return left.pop()!;
}

/**
 * The type of each question of a round. Each group gets the same share of the round, and each
 * type the same share of its group: a level is one group per type; a round of several parts
 * (review, Treino livre) is one group per part.
 */
export function planTypes<T extends QuestionType>(
  random: Random,
  groups: readonly (readonly T[])[],
  count: number,
): T[] {
  for (let tries = 0; tries < 5000; tries++) {
    const plan = shuffle(random, shares(random, groups, count));
    if (plan.every((type, i) => i >= (type.from ?? 0) && !endsRun(plan, i))) return plan;
  }
  throw new Error('No order of question types fits the rules of a round');
}

function shares<T extends QuestionType>(random: Random, groups: readonly (readonly T[])[], count: number): T[] {
  const queues = shuffle(random, groups).map((types) => shuffle(random, types));
  const plan: T[] = [];
  let yesNo = 0;
  while (plan.length < count) {
    const before = plan.length;
    for (const queue of queues) {
      if (plan.length === count) break;
      const at = queue.findIndex((type) => !type.yesNo || yesNo < MAX_YES_NO);
      if (at < 0) continue;
      const [type] = queue.splice(at, 1);
      // back to the end of its group's queue
      queue.push(type!);
      plan.push(type!);
      if (type!.yesNo) yesNo++;
    }
    if (plan.length === before) throw new Error('A round needs a type that is not yes or no');
  }
  return plan;
}

/** True when the same type has come more than 3 times in a row up to here. */
function endsRun(plan: readonly unknown[], i: number): boolean {
  return i >= MAX_TYPE_RUN && plan.slice(i - MAX_TYPE_RUN, i).every((type) => type === plan[i]);
}
