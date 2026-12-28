/**
 * Rounds of revision 2.0: a level is a recipe, an exact count of questions per family
 * ("AG 4 · AA 4 · AR 2"), not an even share of types (`planTypes`, version 1.0).
 * Rules of the approved sheets and of the games' pedagogical contract
 * (`docs/metodologia/CONTRATO-PEDAGOGICO-DOS-JOGOS-v1.3.md`):
 * - exactly 10 questions, the counts of the recipe;
 * - the same family at most 3 times in a row, unless the objective has an approved exception;
 * - at most 2 yes-or-no questions (none in T5 and T6);
 * - for simple choices with k options, each position of the right answer is used floor(n/k) or
 *   ceil(n/k) times among the n questions with k options;
 * - each question keeps the objective it comes from (reviews recover earlier objectives).
 * A recipe that cannot meet a rule is an error, never a silent relaxation: the caller draws
 * again or records the impossibility.
 */
import { TRAIL_RULES } from './trail/types';
import { type Random, pick, shuffle } from './random';

export const MAX_FAMILY_RUN = 3;
export const MAX_YES_NO_V2 = 2;

/** One line of a recipe: a family of questions, how many, and the objective it recovers. */
export interface RecipeLine<F> {
  readonly family: F;
  /** The family's code in the sheet ("AG", "PAR-N"). */
  readonly id: string;
  readonly count: number;
  /** Objective the questions come from (`T4-O07`); the level's own objective when absent. */
  readonly origin?: string;
  /** Answered with yes or no. */
  readonly yesNo?: boolean;
}

/** One planned question: its family, code and objective of origin. */
export interface PlannedSlot<F> {
  readonly family: F;
  readonly id: string;
  readonly origin?: string;
}

/** Why a recipe cannot make a round. */
export class RecipeError extends Error {
  constructor(
    readonly reason: 'count' | 'yesNo' | 'run' | 'order',
    message: string,
  ) {
    super(message);
    this.name = 'RecipeError';
  }
}

export interface RecipeOptions {
  /** Questions in a round (10). */
  readonly questions?: number;
  /** Most of the same family in a row (3). */
  readonly maxRun?: number;
  /** Most yes-or-no questions in a round (2; 0 in T5 and T6). */
  readonly maxYesNo?: number;
  /**
   * The objective's approved exception to the 3-in-a-row rule (one family for the whole level,
   * as T1-O09 or T1-O20). Without it, a recipe that needs longer runs is an error.
   */
  readonly allowLongRuns?: boolean;
}

/** Checks a recipe against the rules that do not depend on the draw. */
export function checkRecipe<F>(lines: readonly RecipeLine<F>[], options: RecipeOptions = {}): void {
  const questions = options.questions ?? TRAIL_RULES.questionsPerRound;
  const maxRun = options.maxRun ?? MAX_FAMILY_RUN;
  const total = lines.reduce((sum, l) => sum + l.count, 0);
  if (total !== questions) throw new RecipeError('count', `the recipe has ${total} questions, not ${questions}`);
  const yesNo = lines.filter((l) => l.yesNo).reduce((sum, l) => sum + l.count, 0);
  if (yesNo > (options.maxYesNo ?? MAX_YES_NO_V2)) {
    throw new RecipeError('yesNo', `the recipe has ${yesNo} yes-or-no questions`);
  }
  if (options.allowLongRuns) return;
  const counts = familyCounts(lines);
  for (const [id, count] of counts) {
    // c questions of a family need c / maxRun - 1 questions of other families between them
    if (count > maxRun * (questions - count + 1)) {
      throw new RecipeError('run', `${id}: ${count} questions cannot avoid ${maxRun + 1} in a row`);
    }
  }
}

/** Questions per family code (two lines of a review may share a family with different origins). */
function familyCounts<F>(lines: readonly RecipeLine<F>[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const l of lines) counts.set(l.id, (counts.get(l.id) ?? 0) + l.count);
  return counts;
}

/** The longest run of the same family code. */
export function longestFamilyRun(slots: readonly { readonly id: string }[]): number {
  let longest = 0;
  let run = 0;
  slots.forEach((slot, i) => {
    run = i > 0 && slots[i - 1]!.id === slot.id ? run + 1 : 1;
    longest = Math.max(longest, run);
  });
  return longest;
}

/**
 * The order of the questions of a round from its recipe: the exact counts, shuffled until no
 * family comes more than 3 times in a row (unless the objective allows it). Throws a
 * `RecipeError` when the recipe breaks a rule or no order is found.
 */
export function planRecipe<F>(
  random: Random,
  lines: readonly RecipeLine<F>[],
  options: RecipeOptions = {},
): PlannedSlot<F>[] {
  checkRecipe(lines, options);
  const maxRun = options.maxRun ?? MAX_FAMILY_RUN;
  const slots = lines.flatMap((l) =>
    Array.from({ length: l.count }, (): PlannedSlot<F> => ({
      family: l.family,
      id: l.id,
      ...(l.origin ? { origin: l.origin } : {}),
    })),
  );
  if (options.allowLongRuns) return shuffle(random, slots);
  for (let tries = 0; tries < 2000; tries++) {
    const plan = buildOrder(random, slots, maxRun);
    if (plan) return plan;
  }
  throw new RecipeError('order', 'no order of the recipe keeps every family under the limit in a row');
}

/**
 * One random order, picking each next question among the families allowed there, the fuller
 * ones more often, so that the last questions are not all of one family.
 */
function buildOrder<F>(random: Random, slots: readonly PlannedSlot<F>[], maxRun: number): PlannedSlot<F>[] | null {
  const left = shuffle(random, slots);
  const plan: PlannedSlot<F>[] = [];
  while (left.length > 0) {
    const run = plan.length >= maxRun && plan.slice(-maxRun).every((s) => s.id === plan.at(-1)!.id);
    const allowed = left.filter((s) => !run || s.id !== plan.at(-1)!.id);
    if (allowed.length === 0) return null;
    const chosen = pick(random, allowed);
    left.splice(left.indexOf(chosen), 1);
    plan.push(chosen);
  }
  return plan;
}

/**
 * Positions of the right answer for `n` simple-choice questions with `k` options each: every
 * position comes floor(n/k) or ceil(n/k) times, in random order.
 *
 * Which positions take the extra questions (when k does not divide n) alternates from round to
 * round: give `round`, the count of rounds the student already played at this level (0 for the
 * first), and over k rounds in a row every position takes the extra the same number of times.
 * Without it (Treino livre, Desafio do dia), the extras are drawn.
 *
 * These are the positions wanted. Where the options have a fixed order (Sim/Não; grave, igual,
 * agudo; notes from low to high), the generator reaches a position by choosing which content
 * is right, never by reordering the options; when no valid content gives it, the generator
 * takes another valid one and the test of that generator says so.
 */
export function balancedPositions(random: Random, n: number, k: number, round?: number): number[] {
  if (k < 1) throw new RangeError('a choice needs at least one option');
  const base = Math.floor(n / k);
  const extras = n - base * k;
  const order =
    round === undefined
      ? shuffle(
          random,
          Array.from({ length: k }, (_, i) => i),
        )
      : Array.from({ length: k }, (_, i) => (round * extras + i) % k);
  const extra = new Set(order.slice(0, extras));
  const positions = Array.from({ length: k }, (_, i) => i).flatMap((p) =>
    Array.from({ length: base + (extra.has(p) ? 1 : 0) }, () => p),
  );
  return shuffle(random, positions);
}

/**
 * The places of a family whose options come in a fixed order, so that the place of the right
 * answer decides what is asked (FV: the figure; EM02: the direction). Each place once before any
 * comes twice in the round, the extras turning by round (`balancedPositions`): without it, the
 * places balanced with the other families of as many options could ask the same figure twice
 * while another was left out (Fase 11.1).
 */
export const eachPlaceOnce =
  (k: number) =>
  (random: Random, n: number, round: number): number[] | undefined =>
    // one question has nothing to repeat: it takes its place in the round's balance
    n < 2 ? undefined : balancedPositions(random, n, k, round);
