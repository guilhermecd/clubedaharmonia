/**
 * Rounds of content version 2.0: each level is a recipe of families of questions (see
 * `recipe.ts`), and each question keeps the objective it is evidence of, its family and, in
 * reviews, the objective it recovers. Families are written per stage (`staff/t4-v2.ts`).
 */
import { type DrawState, type DrawStateCopy, copyDrawState, newDrawState, restoreDrawState } from '../drawing';
import { type OptionQuestion, type TrailQuestion, hasOptions } from '../keyboard/questions';
import { longestRun, noteAsked, rightAnswerKey } from '../keyboard/rounds';
import { type Random, seededRandom, shuffle } from '../random';
import { type PlannedSlot, type RecipeLine, planRecipe } from '../recipe';
import type { TrailGame } from '../trail/types';
import { type QuestionSignatures, questionSignatures } from './signature';

/** What a family draws with: the round so far, and what the round planned for this question. */
export interface FamilyDraw {
  readonly state: DrawState;
  /** Where the right answer goes among the options, balanced over the round. */
  readonly want: number;
  /** Rounds the student already played at this level (0 for the first). */
  readonly round: number;
  /** What the level prepared for this question (`LevelSpec.prepare`), such as a side of the staff. */
  readonly extra: unknown;
}

/** One family of questions of a sheet ("NOM", "SUP"). */
export interface Family {
  /** The family's code in the sheet. */
  readonly id: string;
  readonly game: TrailGame;
  /** How many options its questions have, when the right one has a place to balance. */
  readonly options?: number;
  /** Answered with yes or no. */
  readonly yesNo?: boolean;
  /**
   * The places of the right answer of its `n` questions in a round, when the sheet has its own
   * rule (SUP: 2 lines and 1 space, or 1 line and 2 spaces, alternating). Otherwise balanced, as
   * when it gives undefined for that `n` (a rule for 3 questions says nothing of a review's 1).
   */
  readonly positions?: (random: Random, n: number, round: number) => number[] | undefined;
  readonly draw: (input: FamilyDraw) => TrailQuestion;
  /**
   * Competencies a question of this family evidences besides the ones of every question of the
   * level (`LevelSpec.evidencedByAll`): the sheet's "conforme item", by the table the owner
   * approved (`docs/diferencas-T4-v2.md`). Without it, none.
   */
  readonly evidence?: (question: TrailQuestion) => readonly string[];
  /**
   * Competencies the sheet allows for the family ("competências possíveis", T3 v2.0 §5): an upper
   * bound, not evidence. What a question records (`V2Question.competencies`) stays inside it.
   */
  readonly possibleCompetencies?: readonly string[];
  /**
   * How the question is answered: by eye (`visual`) or by ear (`auditory`). The same competency
   * (C02) is a different evidence in each, so the answer keeps it. Visual unless said.
   */
  readonly modality?: Modality;
  /**
   * The objective of origin of a review question decided by what was drawn, when the review allows
   * a choice (T8 C: "EM25 Sol ou Ré", recorded as T8.4.N1 or T8.4.N2 by the scale drawn). Without
   * it, the origin of the recipe line.
   */
  readonly originOf?: (question: TrailQuestion) => string;
  /**
   * The objective a question is evidence of, when the sheet gives each family its own (T9: 25
   * objectives in 22 levels, AC53 by the variant drawn). Without it, the level's objective.
   */
  readonly objectiveOf?: (question: TrailQuestion) => string;
}

/**
 * How a question is answered: by eye, by ear, by knowing a concept (T1 v2.0, CC: two sentences
 * about sounds, no sound played) or by building the answer (T5 v2.0, Complete os tempos: the
 * student puts the pieces together, nothing to pick). Only `auditory` is evidence of listening.
 */
export const MODALITIES = ['visual', 'auditory', 'conceptual', 'constructive'] as const;
export type Modality = (typeof MODALITIES)[number];

/** The family with the competencies its questions evidence besides the level's. */
export function withEvidence(
  family: Family,
  evidence: readonly string[] | ((question: TrailQuestion) => readonly string[]),
): Family {
  return { ...family, evidence: typeof evidence === 'function' ? evidence : () => evidence };
}

/** One level of version 2.0: its objective and the recipe of its 10 questions. */
export interface LevelSpec {
  /** `T4-O05`. */
  readonly objective: string;
  /** Competencies the sheet lists for the objective, in its order (no order of importance). */
  readonly objectiveCompetencies: readonly string[];
  /**
   * Competencies every question of the level evidences. With "conforme item" in the sheet, only
   * the one it gives without a condition; the others come per question (`Family.evidence`).
   */
  readonly evidencedByAll: readonly string[];
  readonly recipe: readonly RecipeLine<Family>[];
  /**
   * A level played in variants, one per good round (T5-O19: A, then B, then C): the recipe of the
   * variant of the student's good rounds so far; `recipe` is the first one. A round under 8
   * plays the same variant again, with new questions. After the last, the last again.
   */
  readonly variants?: readonly (readonly RecipeLine<Family>[])[];
  /**
   * Reviews: the competencies of each objective of origin, as its sheet lists them; a question
   * of a review keeps the ones of its origin ("revisão dos objetivos de origem").
   */
  readonly originCompetencies?: Readonly<Record<string, readonly string[]>>;
  /** The sheet's approved exception to the 3-in-a-row rule. */
  readonly allowLongRuns?: boolean;
  /** Most of one game of long questions in the round, when the sheet limits it. */
  readonly fewestGames?: number;
  /** Data for each planned question, before drawing (O04/O05: 5 targets above the staff, 5 below). */
  readonly prepare?: (random: Random, slots: readonly PlannedSlot<Family>[], round: number) => unknown[];
  /** A rule of the whole round the families alone cannot keep. */
  readonly check?: (questions: readonly V2Question[]) => boolean;
  /**
   * The level's evidence is preparatory (T3-O01 to O04: places and relations on the staff, not
   * the reading of a given pitch). Its C08 never shows reading by itself (owner, 18/12/2026).
   * The mark qualifies the C08 only: the other competencies of the same item (C01, C02 read on
   * the staff in O03 and O04) stay valid visual applications, with no proof of hearing.
   */
  readonly preparatory?: boolean;
  /** Reviews: the objectives of origin whose evidence is preparatory. */
  readonly preparatoryOrigins?: readonly string[];
  /**
   * The sheet's approved exception to "the same target name at most twice in a row" for a level
   * whose every question is about one fixed name (T2-O02, the Dó: `fixedTargetNameException` in
   * the T2 YAML). Only this rule is lifted; every other rule of the round still holds.
   */
  readonly fixedTargetName?: boolean;
}

/** A question of version 2.0 and what it is evidence of. */
export interface V2Question {
  readonly question: TrailQuestion;
  readonly objective: string;
  readonly family: string;
  /** The game of its family (Treino livre picks questions by it). */
  readonly game: TrailGame;
  readonly origin?: string;
  /** Competencies of the objective, as the sheet lists them. */
  readonly objectiveCompetencies: readonly string[];
  /** Competencies this question evidences. */
  readonly competencies: readonly string[];
  /** By eye or by ear. */
  readonly modality: Modality;
  /** Preparatory evidence (`LevelSpec.preparatory`): kept apart from the reading of pitches. */
  readonly preparatory: boolean;
}

/** What a question is evidence of, kept with it in the round and recorded with its answer. */
export interface QuestionEvidence {
  readonly objective: string;
  readonly family: string;
  readonly origin?: string;
  readonly competencies: readonly string[];
  /** By eye, by ear or by a concept (absent in rounds stored before it was kept: by eye). */
  readonly modality?: Modality;
  /** Preparatory evidence (T3-O01 to O04); absent: not preparatory. */
  readonly preparatory?: boolean;
}

/** The evidence of a drawn question, as it is stored with the round. */
export const evidenceOf = ({
  objective,
  family,
  origin,
  competencies,
  modality,
  preparatory,
}: V2Question): QuestionEvidence => ({
  objective,
  family,
  ...(origin ? { origin } : {}),
  competencies,
  modality,
  ...(preparatory ? { preparatory } : {}),
});

const MAX_SAME_ANSWER_RUN = 3;
const MAX_SAME_NOTE_RUN = 2;

/**
 * Draws the 10 questions of a level of version 2.0. The same level, seed, round and recent rounds
 * always give the same questions. Every round returned keeps all the rules (recipe, places of the
 * answers, runs, the level's `check`); among the valid ones, the first that repeats nothing in
 * itself, or else the one repeating least of up to `ROUNDS_TRIED` (the first on a tie). Throws
 * when no draw keeps the rules: a level that cannot is a mistake of its recipe, never relaxed in
 * silence.
 */
export function drawLevel(
  spec: LevelSpec,
  seed: number,
  round = 0,
  goodRounds = 0,
  recent: RecentRounds = [],
): V2Question[] {
  const random = seededRandom(seed);
  const recipe = recipeOf(spec, goodRounds);
  const memory = recentMemory(recent);
  // the first valid round that repeats nothing in itself is the round; one that repeats is kept
  // while other whole rounds are tried (`ROUNDS_TRIED`), and the one repeating least goes
  let best: { questions: V2Question[]; repetition: number } | undefined;
  let valid = 0;
  for (let tries = 0; tries < 300; tries++) {
    const slots = planRecipe(random, recipe, spec.allowLongRuns ? { allowLongRuns: true } : {});
    const wants = placesOfAnswers(random, slots, round);
    const extras = spec.prepare?.(random, slots, round) ?? [];
    const state = newDrawState(random);
    // the memory is a preference: if the rules of the sheet refuse rounds with it, it goes
    const seen = new SeenInRound(tries < MEMORY_TRIES ? memory : EMPTY_MEMORY);
    const questions = slots.map((slot, index): V2Question => {
      state.index = index;
      const draw = () => {
        const drawn = slot.family.draw({ state, want: wants[index] ?? 0, round, extra: extras[index] });
        return slot.family.modality === 'auditory' ? needsSound(drawn) : drawn;
      };
      const question = drawNew(state, draw, seen);
      const competencies = [...new Set([...spec.evidencedByAll, ...(slot.family.evidence?.(question) ?? [])])];
      const origin = slot.family.originOf?.(question) ?? slot.origin;
      const possible = slot.family.possibleCompetencies;
      if (possible && competencies.some((c) => !possible.includes(c))) {
        throw new Error(`${slot.id} of ${spec.objective} records a competency its sheet does not allow`);
      }
      return {
        question,
        objective: slot.family.objectiveOf?.(question) ?? spec.objective,
        family: slot.id,
        game: slot.family.game,
        ...(origin ? { origin } : {}),
        objectiveCompetencies: (origin && spec.originCompetencies?.[origin]) || spec.objectiveCompetencies,
        competencies,
        modality: slot.family.modality ?? 'visual',
        preparatory: origin ? (spec.preparatoryOrigins ?? []).includes(origin) : (spec.preparatory ?? false),
      };
    });
    const asked = questions.map((q) => q.question);
    if (
      longestRun(asked.map(rightAnswerKey)) <= MAX_SAME_ANSWER_RUN &&
      (spec.fixedTargetName || longestRun(asked.map(noteAsked)) <= MAX_SAME_NOTE_RUN) &&
      (spec.check?.(questions) ?? true)
    ) {
      if (seen.repetition === 0) return questions;
      // a tie keeps the first round found
      if (!best || seen.repetition < best.repetition) best = { questions, repetition: seen.repetition };
      if (++valid === ROUNDS_TRIED) return best.questions;
    }
  }
  if (best) return best.questions;
  throw new Error(`No round of ${spec.objective} keeps the rules of its sheet`);
}

/**
 * Draws for one place of a round tried before a question that repeats the round is kept
 * (Fase 11.1; the repetition audit measured 8 as enough for every level of T1–T9).
 */
export const CANDIDATES_PER_PLACE = 8;

/**
 * Whole rounds tried when the first valid one repeats a question in itself (the engine, every
 * stage): a repetition the candidates of a place cannot avoid may be avoided by another plan of
 * the round (another order, other places of the answers, other turns of the families' rules).
 * The memory of the recent rounds never asks for more rounds: it stays a preference.
 */
export const ROUNDS_TRIED = 4;

/**
 * How much a question costs, in tiers that never mix: the same question in the round (even
 * rearranged) above a similar one in the round, and both above one seen in a recent round
 * (Fase 11.2), which costs more the more recent it is (`MEMORY_ROUNDS + 1 - ago`: 3, 2, 1).
 */
const SAME_QUESTION = 1_000_000;
const SIMILAR_QUESTION = 1_000;

/**
 * The rounds of the level the student met before this one, the most recent first: the questions
 * presented in each (a round left halfway: the ones answered and the one on screen).
 */
export type RecentRounds = readonly (readonly TrailQuestion[])[];

/** How many recent rounds the draw avoids (Fase 11.2; the audit compared 1 and 3). */
export const MEMORY_ROUNDS = 3;

/** Attempts at a whole round with the memory; after them, the round is drawn without it. */
const MEMORY_TRIES = 100;

/** Each musical signature of the recent rounds with how many rounds ago it came (the nearest). */
type Memory = ReadonlyMap<string, number>;
const EMPTY_MEMORY: Memory = new Map();

function recentMemory(recent: RecentRounds): Memory {
  const memory = new Map<string, number>();
  recent.slice(0, MEMORY_ROUNDS).forEach((questions, i) => {
    for (const question of questions) {
      const { musical } = questionSignatures(question);
      if (!memory.has(musical)) memory.set(musical, i + 1);
    }
  });
  return memory;
}

/** The signatures of the questions already drawn in a round, with how many times each came. */
class SeenInRound {
  private readonly arranged = new Map<string, number>();
  private readonly musical = new Map<string, number>();

  /** What the questions kept repeat of the round itself (the memory left out): 0 when nothing. */
  repetition = 0;

  constructor(private readonly memory: Memory = EMPTY_MEMORY) {}

  /** What a question would add to the repetition of the round and of the recent ones: 0 when new. */
  cost({ arranged, musical }: QuestionSignatures): number {
    const ago = this.memory.get(musical);
    return (
      SAME_QUESTION * (this.arranged.get(arranged) ?? 0) +
      SIMILAR_QUESTION * (this.musical.get(musical) ?? 0) +
      (ago === undefined ? 0 : MEMORY_ROUNDS + 1 - ago)
    );
  }

  keep({ arranged, musical }: QuestionSignatures): void {
    this.repetition +=
      SAME_QUESTION * (this.arranged.get(arranged) ?? 0) + SIMILAR_QUESTION * (this.musical.get(musical) ?? 0);
    this.arranged.set(arranged, (this.arranged.get(arranged) ?? 0) + 1);
    this.musical.set(musical, (this.musical.get(musical) ?? 0) + 1);
  }
}

/**
 * The question of one place: the first draw that repeats nothing in the round, or, when none of
 * `CANDIDATES_PER_PLACE` does (a family with fewer questions than the recipe asks), the one that
 * repeats least: a repetition is allowed when it is needed, never a round left impossible.
 * Each draw starts from the same state, and the state of the kept one is the one that goes on,
 * so a family's own rules over the round (`evenly`, `pickNew`, `pickVaried`, the turns of T3) see
 * only the questions kept. The same seed still gives the same round.
 */
function drawNew(state: DrawState, draw: () => TrailQuestion, seen: SeenInRound): TrailQuestion {
  const before = copyDrawState(state);
  let best: { question: TrailQuestion; signatures: QuestionSignatures; cost: number; after: DrawStateCopy } | undefined;
  for (let tries = 0; tries < CANDIDATES_PER_PLACE; tries++) {
    if (tries > 0) restoreDrawState(state, before);
    const question = draw();
    const signatures = questionSignatures(question);
    const cost = seen.cost(signatures);
    if (cost === 0) {
      seen.keep(signatures);
      return question;
    }
    if (!best || cost < best.cost) best = { question, signatures, cost, after: copyDrawState(state) };
  }
  restoreDrawState(state, best!.after);
  seen.keep(best!.signatures);
  return best!.question;
}

/** The recipe a round plays: the variant of the good rounds so far, or the level's only one. */
export const recipeOf = (spec: LevelSpec, goodRounds = 0): readonly RecipeLine<Family>[] =>
  spec.variants?.[Math.min(goodRounds, spec.variants.length - 1)] ?? spec.recipe;

/**
 * The place of the right answer of each question. Questions with the same number of options
 * share the balance (each place floor or ceil of n/k): families with a rule of their own (SUP,
 * CLV) take theirs first, and the others fill the rest, the extras alternating by round.
 */
function placesOfAnswers(random: Random, slots: readonly PlannedSlot<Family>[], round: number): number[] {
  const wants: number[] = [];
  const byFamily = new Map<string, number[]>();
  // a review may take one code from two objectives with different options (T5-O18: FV of O05
  // with 3, of O06 with 4): they balance apart
  const keyOf = (slot: PlannedSlot<Family>) => `${slot.id}:${slot.family.options ?? 0}`;
  slots.forEach((slot, i) => byFamily.set(keyOf(slot), [...(byFamily.get(keyOf(slot)) ?? []), i]));
  const free = new Map<number, number[]>();
  const fixed = new Map<number, number[]>();
  for (const [, indexes] of byFamily) {
    const family = slots[indexes[0]!]!.family;
    const k = family.options;
    if (!k) continue;
    const own = family.positions?.(random, indexes.length, round);
    if (own) {
      indexes.forEach((slot, i) => (wants[slot] = own[i]!));
      fixed.set(k, [...(fixed.get(k) ?? []), ...own]);
    } else free.set(k, [...(free.get(k) ?? []), ...indexes]);
  }
  for (const [k, indexes] of free) {
    const places = fillBalanced(random, indexes.length, k, fixed.get(k) ?? [], round);
    indexes.forEach((slot, i) => (wants[slot] = places[i]!));
  }
  return wants;
}

/**
 * A question answered by ear counts only with the app's sound on (`soundRequired`): with the
 * sound off, or turned off while it plays, nothing is heard and the answers stay closed. It is
 * never a mistake of the student, and nothing is recorded as heard (decision 8 of the T1 plan,
 * extended to every stage in phase 6).
 */
function needsSound(question: TrailQuestion): TrailQuestion {
  if (question.kind === 'listen' || question.kind === 'soundSequence') return { ...question, soundRequired: true };
  if (question.kind === 'sequence' && 'heard' in question) return { ...question, soundRequired: true };
  if (question.kind === 'rhythmSequence') return { ...question, soundRequired: true };
  return question;
}

/** Places for `n` more questions so that, with the ones already placed, each place has floor or ceil. */
export function fillBalanced(random: Random, n: number, k: number, placed: readonly number[], round: number): number[] {
  const total = n + placed.length;
  const base = Math.floor(total / k);
  const used = Array.from({ length: k }, (_, p) => placed.filter((x) => x === p).length);
  // places already over the base keep their extra; the other extras alternate by round
  const extras = new Set(used.flatMap((count, p) => (count > base ? [p] : [])));
  for (const p of extraOrder(k, total % k, round)) if (extras.size < total % k) extras.add(p);
  const places = used.flatMap((count, p) =>
    Array.from({ length: Math.max(0, base + (extras.has(p) ? 1 : 0) - count) }, () => p),
  );
  return shuffle(random, places).slice(0, n);
}

/**
 * The places that get the extra questions of a round, in order of preference. Round after round
 * the extras go through every place once before any place gets a second one (exact balance over
 * the rounds), but in an order shuffled at each turn, never 0, 1, 2…: a family with one question
 * in the round (the reviews of T1) would otherwise put it in a place the student could foresee.
 * The order depends only on the number of places, the extras and the round, so the same round
 * always gives the same places.
 */
function extraOrder(k: number, extras: number, round: number): number[] {
  const per = Math.max(1, extras);
  const turnOf = (index: number) => {
    const turn = Math.floor(index / k);
    return shuffle(
      seededRandom(1 + k * 7919 + per * 104729 + turn * 15485863),
      Array.from({ length: k }, (_, p) => p),
    );
  };
  const first = round * per;
  return Array.from({ length: 2 * k }, (_, i) => turnOf(first + i)[(first + i) % k]!);
}

/** Where the right answer of a question is, for the tests of balance (undefined without options). */
export const answerPlace = (q: TrailQuestion): number | undefined =>
  hasOptions(q) ? (q as OptionQuestion).correctIndex : undefined;
