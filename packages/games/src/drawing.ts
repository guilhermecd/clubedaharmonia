/**
 * How a round is put together: first the order of the question types, then each question.
 * Rules of the stage sheets ("Variedade na rodada"):
 * - a round mixes the types of its level, as evenly as it can;
 * - the same type at most 3 times in a row;
 * - some types have a limit of their own in a round (`limit`);
 * - at most 2 yes-or-no questions in a round (guessing gets half of them right).
 */
import type { Clef } from '@clube/theory';
import type { TrailQuestion } from './keyboard/questions';
import { pick, type Random, shuffle } from './random';
import type { TrailGame } from './trail/types';

export const MAX_TYPE_RUN = 3;
export const MAX_YES_NO = 2;
/** Questions "Qual é a clave?" in a round: it has only 2 answers. */
export const MAX_WHICH_CLEF = 3;

/** Questions of a long game (Ache o erro, Pares...) in a trail round; the main game of a part may have one more. */
export const MAX_LONG = 3;
export const MAX_LONG_MAIN = 4;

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
  readonly halves: Map<string, unknown[]>;
  /** What cannot come twice in the round (see `pickNew`). */
  readonly used: Set<string>;
  /** Counters of the round by name: how many questions of a kind came so far (T3: SG, PN, `inTurn`). */
  readonly turns: Map<string, number>;
}

export const newDrawState = (random: Random): DrawState => ({
  random,
  index: 0,
  recent: [],
  halves: new Map(),
  used: new Set(),
  turns: new Map(),
});

/** What a draw changed in the state, to draw again from the same point (`copyDrawState`). */
export interface DrawStateCopy {
  readonly recent: readonly string[];
  readonly lastFirst: number | undefined;
  readonly halves: readonly (readonly [string, readonly unknown[]])[];
  readonly used: readonly string[];
  readonly turns: readonly (readonly [string, number])[];
}

/** A copy of what the draws keep in the state (everything but the random numbers, which go on). */
export const copyDrawState = (state: DrawState): DrawStateCopy => ({
  recent: [...state.recent],
  lastFirst: state.lastFirst,
  halves: [...state.halves].map(([key, left]) => [key, [...left]] as const),
  used: [...state.used],
  turns: [...state.turns],
});

/** Puts the state back as it was copied: a draw that is not kept leaves no trace in the round. */
export function restoreDrawState(state: DrawState, copy: DrawStateCopy): void {
  state.recent.splice(0, state.recent.length, ...copy.recent);
  if (copy.lastFirst === undefined) delete state.lastFirst;
  else state.lastFirst = copy.lastFirst;
  state.halves.clear();
  for (const [key, left] of copy.halves) state.halves.set(key, [...left]);
  state.used.clear();
  for (const key of copy.used) state.used.add(key);
  state.turns.clear();
  for (const [key, count] of copy.turns) state.turns.set(key, count);
}

/** The count of `key` in the round so far, counting this one: 0 for the first. */
export function nextTurn(state: DrawState, key: string): number {
  const nth = state.turns.get(key) ?? 0;
  state.turns.set(key, nth + 1);
  return nth;
}

/** One type of question of a level. */
export interface QuestionType {
  readonly draw: (state: DrawState) => TrailQuestion;
  /** Answered with yes or no. */
  readonly yesNo?: boolean;
  /** A limit for a round, shared by every type with the same key. */
  readonly limit?: { readonly key: string; readonly max: number };
  /** The game, when it is not the main one of its part (`extraGames`). */
  readonly game?: TrailGame;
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
export const half = (state: DrawState, key: string): boolean => evenly(state, key, [true, false]);

/** The same with more values: each comes once before any comes again. */
export function evenly<T>(state: DrawState, key: string, values: readonly T[]): T {
  const left = (state.halves.get(key) as T[] | undefined) ?? [];
  if (left.length === 0) left.push(...shuffle(state.random, values));
  state.halves.set(key, left);
  return left.pop()!;
}

/** Picks an item that has not come in this round; with none left, any of them. */
export function pickNew<T>(state: DrawState, items: readonly T[], key: (item: T) => string): T {
  const fresh = items.filter((item) => !state.used.has(key(item)));
  const item = pick(state.random, fresh.length > 0 ? fresh : items);
  state.used.add(key(item));
  return item;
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
  // a round of one type (Treino livre of Pares) has no order to look for
  const onlyType = new Set(groups.flat()).size === 1;
  for (let tries = 0; tries < 5000; tries++) {
    const plan = shuffle(random, shares(random, groups, count));
    if (plan.every((type, i) => i >= (type.from ?? 0) && (onlyType || !endsRun(plan, i)))) return plan;
  }
  throw new Error('No order of question types fits the rules of a round');
}

function shares<T extends QuestionType>(random: Random, groups: readonly (readonly T[])[], count: number): T[] {
  const queues = shuffle(random, groups).map((types) => shuffle(random, types));
  const plan: T[] = [];
  let yesNo = 0;
  const used = new Map<string, number>();
  const full = ({ limit }: T) => limit !== undefined && (used.get(limit.key) ?? 0) >= limit.max;
  while (plan.length < count) {
    const before = plan.length;
    for (const queue of queues) {
      if (plan.length === count) break;
      const at = queue.findIndex((type) => (!type.yesNo || yesNo < MAX_YES_NO) && !full(type));
      if (at < 0) continue;
      const [type] = queue.splice(at, 1);
      // back to the end of its group's queue
      queue.push(type!);
      plan.push(type!);
      if (type!.yesNo) yesNo++;
      if (type!.limit) used.set(type!.limit.key, (used.get(type!.limit.key) ?? 0) + 1);
    }
    if (plan.length === before) throw new Error('A round needs a type without a limit');
  }
  return plan;
}

/** True when the same type has come more than 3 times in a row up to here. */
function endsRun(plan: readonly unknown[], i: number): boolean {
  return i >= MAX_TYPE_RUN && plan.slice(i - MAX_TYPE_RUN, i).every((type) => type === plan[i]);
}

/** The options with the right one at `want` and the others around it, in the order given. */
export const insertedAt = <T>(want: number, right: T, others: readonly T[]): T[] => [
  ...others.slice(0, want),
  right,
  ...others.slice(want),
];

/** Options without an order of their own: the right one at `want`, the others shuffled around it. */
export const placed = <T>(state: DrawState, want: number, right: T, others: readonly T[]): T[] =>
  insertedAt(want, right, shuffle(state.random, others));

/** A clef in turn within the round (each family alone keeps its own turn). */
export const clefInTurn = (state: DrawState, key: string): Clef =>
  evenly(state, `clef:${key}`, ['treble', 'bass'] as const);

/** A random item. */
export const one = <T>(state: DrawState, items: readonly T[]): T => pick(state.random, items);

/** How many times something came in the round, and one more. */
const timesUsed = (state: DrawState, key: string) => state.turns.get(key) ?? 0;
const useAgain = (state: DrawState, key: string) => state.turns.set(key, timesUsed(state, key) + 1);

/** One of the values used least by the family in the round and, among them, least by the round. */
export function leastUsed<T extends string | number>(
  state: DrawState,
  family: string,
  what: string,
  values: readonly T[],
): T {
  const own = (v: T) => timesUsed(state, `least:${family}:${what}:${v}`);
  const all = (v: T) => timesUsed(state, `least:${what}:${v}`);
  const cost = (v: T) => own(v) * 100 + all(v);
  const least = Math.min(...values.map(cost));
  const value = one(
    state,
    values.filter((v) => cost(v) === least),
  );
  useAgain(state, `least:${family}:${what}:${value}`);
  useAgain(state, `least:${what}:${value}`);
  return value;
}
