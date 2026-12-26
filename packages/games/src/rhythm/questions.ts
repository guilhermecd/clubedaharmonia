/**
 * T5 · Figuras e pausas: the questions about durations (sheet
 * `docs/trilha/T5-figuras-e-pausas/FICHA.md`). Their shapes, how each answer is graded and what
 * the grade shows. The durations come from `@clube/theory` (whole sixteenths, never fractions).
 *
 * - `rhythm` (Relâmpago): a figure, a rest, a note on the staff or a line, and up to 4 options;
 * - `rhythmSpot` (Ache o erro): 4 cards, one of them wrong;
 * - `rhythmPairs` (Pares): 3 figures linked to 3 groups or rests of the same length;
 * - `fill` (Complete os tempos): pieces chosen from a bank until a length is filled;
 * - `rhythmSequence` (Monte a sequência): a rhythm heard, rebuilt with reusable cards.
 * The questions by ear (pulse, lengths, lines) are Ouça e responda (`listen`).
 */
import {
  type Clef,
  type Figure,
  type PitchedNote,
  type RhythmGroup,
  type RhythmSymbol,
  type Stem,
  type TimeSignature,
  rhythmSignature,
  unitsOf,
} from '@clube/theory';
import type { Sound } from '../listen/questions';

/** Words that answer a question about durations or stems, each with its own text. */
export const RHYTHM_WORDS = [
  // the way of a stem (HD), "as duas direções" on the 3rd line
  'up',
  'down',
  'both',
  // the side of a stem (HL)
  'left',
  'right',
  // two groups compared (GC): the first lasts more, the same, the second lasts more
  'first',
  'same',
  'second',
] as const;
export type RhythmWord = (typeof RHYTHM_WORDS)[number];

/** An option: a name, a drawn symbol, a length in beats, a number or words. */
export type RhythmOption =
  /** The name of a figure or of its rest, written ("mínima", "pausa de mínima"). */
  | { readonly kind: 'name'; readonly figure: Figure; readonly rest: boolean }
  /** The figure or the rest drawn. */
  | { readonly kind: 'symbol'; readonly figure: Figure; readonly rest: boolean }
  /** A length in sixteenths, shown in beats ("1/2 tempo"). */
  | { readonly kind: 'units'; readonly value: number }
  /** A number of figures (EQ). */
  | { readonly kind: 'count'; readonly value: number }
  | { readonly kind: 'word'; readonly value: RhythmWord };
export type RhythmOptionKind = RhythmOption['kind'];

/**
 * FB: the trait asked for, which only one figure of the semibreve, mínima, semínima and colcheia
 * has: open head without a stem, open head with a stem, filled head with a stem and no flag, one flag.
 */
export const FIGURE_TRAITS = ['openNoStem', 'openStem', 'filledNoFlag', 'oneFlag'] as const;
export type FigureTrait = (typeof FIGURE_TRAITS)[number];

/** The figure each trait describes, among the four of T5-O02. */
export const TRAIT_FIGURE: Readonly<Record<FigureTrait, Figure>> = {
  openNoStem: 'whole',
  openStem: 'half',
  filledNoFlag: 'quarter',
  oneFlag: 'eighth',
};

/** What a Relâmpago about durations asks and shows. */
export type RhythmPrompt =
  /** FN, FG, RN: "Que figura é esta?" (a group: "...cada nota deste grupo?"), "Que pausa é esta?" */
  | { readonly type: 'name'; readonly shown: RhythmGroup; readonly stem: 'up' | 'down' }
  /** NF, NR: "Qual é a colcheia?", "Qual é a pausa de mínima?" (the options are drawn) */
  | { readonly type: 'symbol'; readonly figure: Figure; readonly rest: boolean }
  /** FB: "Qual tem cabeça vazia e haste?" between two figures */
  | { readonly type: 'trait'; readonly trait: FigureTrait }
  /** HD: a lone note head on the staff, "Para que lado vai a haste?" */
  | {
      readonly type: 'stemDirection';
      readonly note: PitchedNote;
      readonly clefSign: Clef;
      readonly figure: Figure;
    }
  /** HL: the way is told, "A haste vai para cima. De que lado da cabeça ela fica?" */
  | {
      readonly type: 'stemSide';
      readonly note: PitchedNote;
      readonly clefSign: Clef;
      readonly figure: Figure;
      readonly direction: 'up' | 'down';
    }
  /** FV, RV: "Quanto vale esta figura?" (or rest), the semínima being one beat */
  | { readonly type: 'value'; readonly shown: RhythmGroup; readonly stem: 'up' | 'down' }
  /** VF: "Qual figura vale 1/2 tempo?" */
  | { readonly type: 'valueSymbol'; readonly units: number; readonly rest: boolean }
  /** VC, RC: two figures (or rests) as options, "Qual dura mais?" or "menos" */
  | { readonly type: 'compare'; readonly which: 'longer' | 'shorter'; readonly rest: boolean }
  /** EQ: "Quantas colcheias cabem numa mínima?" */
  | { readonly type: 'ratio'; readonly big: Figure; readonly small: Figure }
  /** DM: "Qual figura é a metade da mínima?" (or the double) */
  | { readonly type: 'doubleHalf'; readonly relation: 'double' | 'half'; readonly figure: Figure }
  /** GC: two groups, "Qual dura mais?", the first, the same or the second */
  | { readonly type: 'compareGroups'; readonly first: RhythmGroup; readonly second: RhythmGroup }
  /** SUM: "Quantos tempos duram estas figuras?" (or figures and a rest) */
  | { readonly type: 'sum'; readonly line: readonly RhythmGroup[] }
  /**
   * GAP: "O total é 4 tempos. Qual figura completa?" A line with an empty place before
   * `line[gapAt]` (at the end when `gapAt` is the length of the line).
   */
  | {
      readonly type: 'gap';
      readonly line: readonly RhythmGroup[];
      readonly gapAt: number;
      readonly units: number;
      readonly rest: boolean;
    };
export type RhythmPromptType = RhythmPrompt['type'];

/** Relâmpago about durations and stems. */
export interface RhythmQuestion {
  readonly kind: 'rhythm';
  readonly index: number;
  readonly prompt: RhythmPrompt;
  readonly options: readonly RhythmOption[];
  readonly correctIndex: number;
}

/** A card of Ache o erro about durations. */
export type RhythmSpotCard =
  /** FE, RE: a figure or a rest, and the name written under it. */
  | { readonly type: 'named'; readonly figure: Figure; readonly rest: boolean; readonly name: Figure }
  /** VE: a figure and the length written under it (sixteenths, shown in beats). */
  | { readonly type: 'valued'; readonly figure: Figure; readonly units: number }
  /** HE: a note on the staff with its stem, right or not. */
  | { readonly type: 'stem'; readonly note: PitchedNote; readonly figure: Figure; readonly stem: Stem };
export type RhythmSpotCardType = RhythmSpotCard['type'];

/** Ache o erro about durations: 4 cards, one wrong (the answer). Stems on the clef `clefSign`. */
export interface RhythmSpotQuestion {
  readonly kind: 'rhythmSpot';
  readonly index: number;
  readonly clefSign?: Clef;
  readonly options: readonly RhythmSpotCard[];
  readonly correctIndex: number;
}

/**
 * Pares about durations: 3 figures (`cards`) and, in another order, 3 groups of shorter figures of
 * the same length (EP) or 3 rests (RP). All lengths differ, so only one linking is right.
 */
export interface RhythmPairsQuestion {
  readonly kind: 'rhythmPairs';
  readonly index: number;
  readonly cards: readonly RhythmGroup[];
  readonly partners: readonly RhythmGroup[];
  /** For each card, the position of its partner. Secret until the answer. */
  readonly matches: readonly number[];
}

/**
 * Complete os tempos (T5-O12 to O14): fill `units` sixteenths with exactly `pieces` pieces of the
 * bank, each piece one figure or one rest (a pair of colcheias is two pieces), and exactly
 * `rests` rests. Any order and any choice that keeps the three is right: nothing secret.
 */
export interface FillQuestion {
  readonly kind: 'fill';
  readonly index: number;
  readonly units: number;
  readonly pieces: number;
  readonly rests: number;
  /** The pieces to choose from, each usable many times. */
  readonly bank: readonly RhythmSymbol[];
  /**
   * T6 Monte o compasso: the bar's time signature. The length to fill (`units`) is what the bar
   * holds after the fixed start (`prefix`), never written on the screen.
   */
  readonly time?: TimeSignature;
  /** T6: the pieces already in the bar, fixed, at its start. */
  readonly prefix?: readonly RhythmSymbol[];
  /** T6.7 (P01–P08): exactly this many dotted figures among the new pieces. */
  readonly dotted?: number;
}

/**
 * The cards of Monte a sequência by ear (T5-O17): mínima (2 beats), semínima, two colcheias with
 * a beam (one card, two figures, two attacks) and the pausa de semínima.
 */
export const RHYTHM_CARDS = ['half', 'quarter', 'eighthPair', 'quarterRest', 'eighth', 'eighthRest'] as const;
export type RhythmCard = (typeof RHYTHM_CARDS)[number];

/** What each card writes. */
export const CARD_GROUP: Readonly<Record<RhythmCard, RhythmGroup>> = {
  half: { figure: 'half', rest: false, count: 1 },
  quarter: { figure: 'quarter', rest: false, count: 1 },
  eighthPair: { figure: 'eighth', rest: false, count: 2 },
  quarterRest: { figure: 'quarter', rest: true, count: 1 },
  // T6 (O6): a colcheia alone and its rest
  eighth: { figure: 'eighth', rest: false, count: 1 },
  eighthRest: { figure: 'eighth', rest: true, count: 1 },
};

/** The four cards of T5 RS (T5-O17), in their order. */
export const T5_RHYTHM_CARDS: readonly RhythmCard[] = ['half', 'quarter', 'eighthPair', 'quarterRest'];

/**
 * Monte a sequência by ear: a rhythm of 4 beats heard (`heard`), rebuilt with 3 or 4 cards of the
 * bank, each usable many times. The cards make no sound before "Pronto".
 */
export interface RhythmSequenceQuestion {
  readonly kind: 'rhythmSequence';
  readonly index: number;
  readonly heard: Sound;
  readonly places: number;
  readonly cards: readonly RhythmCard[];
  /** The card of each place. Secret until the answer. */
  readonly answer: readonly number[];
  /** The rhythm counts only heard to its end with the app's sound on. */
  readonly mustHear?: boolean;
  readonly soundRequired?: boolean;
  /** T6 (O6): the time signature given; the sound never has to tell it. */
  readonly time?: TimeSignature;
  /**
   * T6 (O6): places with the right card for ~ ("pelo menos a metade, arredondada para cima");
   * absent: one (T5 RS).
   */
  readonly partialMinimum?: number;
}

/** A line written with cards. */
export const cardsLine = (cards: readonly RhythmCard[]): RhythmGroup[] => cards.map((c) => CARD_GROUP[c]);

/**
 * Monte a sequência by ear graded by what it sounds like, never by the sum alone: ✓ the same
 * attacks, lengths and silences; ~ at least one place with the right card; ✗ none.
 */
export function gradeRhythmSequence(
  question: Pick<RhythmSequenceQuestion, 'cards' | 'answer' | 'partialMinimum'>,
  order: readonly number[],
): { result: 'correct' | 'partial' | 'wrong'; right: number } {
  const chosen = order.map((i) => question.cards[i]!);
  const target = question.answer.map((i) => question.cards[i]!);
  const right = target.filter((card, i) => chosen[i] === card).length;
  const same =
    order.length === target.length && rhythmSignature(cardsLine(chosen)) === rhythmSignature(cardsLine(target));
  const partial = right >= (question.partialMinimum ?? 1);
  return { result: same ? 'correct' : partial ? 'partial' : 'wrong', right };
}

/** How long the pieces chosen last, and how many are rests. */
export function filled(
  question: Pick<FillQuestion, 'bank'>,
  order: readonly number[],
): { units: number; rests: number; dotted: number } {
  const pieces = order.map((i) => question.bank[i]!);
  return {
    units: pieces.reduce((sum, p) => sum + unitsOf(p), 0),
    rests: pieces.filter((p) => p.rest).length,
    dotted: pieces.filter((p) => p.dotted).length,
  };
}

/** True when the pieces chosen have the composition asked: its rests and (T6.7) its dotted figures. */
const composed = (question: FillQuestion, made: { rests: number; dotted: number }) =>
  made.rests === question.rests && made.dotted === (question.dotted ?? 0);

/** A difference up to one beat (4 sixteenths) is ~ (T5-P04). */
export const FILL_PARTIAL_UNITS = 4;

/**
 * Complete os tempos (T5-P04): ✓ the length and the composition exact; ~ up to one beat off,
 * or the length exact with the wrong composition (a rest missing or one too many); ✗ more than
 * one beat off, even with the composition right.
 */
export function gradeFill(question: FillQuestion, order: readonly number[]): 'correct' | 'partial' | 'wrong' {
  const made = filled(question, order);
  const off = Math.abs(made.units - question.units);
  if (off === 0 && composed(question, made)) return 'correct';
  return off <= FILL_PARTIAL_UNITS ? 'partial' : 'wrong';
}

/** Every way to fill the request, in order of the bank (the pieces in any order count). */
export function fillSolutions(question: Omit<FillQuestion, 'kind' | 'index'>): number[][] {
  const out: number[][] = [];
  const walk = (chosen: number[], units: number) => {
    if (chosen.length === question.pieces) {
      const rests = chosen.filter((i) => question.bank[i]!.rest).length;
      const dotted = chosen.filter((i) => question.bank[i]!.dotted).length;
      if (units === question.units && rests === question.rests && dotted === (question.dotted ?? 0)) out.push(chosen);
      return;
    }
    question.bank.forEach((piece, i) => {
      if (units + unitsOf(piece) <= question.units) walk([...chosen, i], units + unitsOf(piece));
    });
  };
  walk([], 0);
  return out;
}

/** A right answer to show after a mistake: the one with most pieces in the places the student chose. */
export function fillExample(question: FillQuestion, order: readonly number[] = []): number[] {
  const solutions = fillSolutions(question);
  const near = (s: readonly number[]) => s.filter((piece, i) => order[i] === piece).length;
  return solutions.reduce((best, s) => (near(s) > near(best) ? s : best), solutions[0] ?? []);
}
