/**
 * T5: what the families of every part share (sheet `docs/trilha/T5-figuras-e-pausas/FICHA.md`).
 * Options of durations keep the order of the durations, from the longest (figures, rests,
 * values) or from the smallest number (counts, beats): never shuffled for balance, so the place
 * of the right one comes from which value is drawn (T5-P06).
 */
import {
  FIGURES,
  FIGURE_UNITS,
  type Figure,
  QUARTER_BEAT,
  type RhythmGroup,
  figureOfUnits,
  hasStem,
} from '@clube/theory';
import { type DrawState, evenly, pickVaried } from '../drawing';
import type { ListenOption, ListenQuestion, Sound } from '../listen/questions';
import { pick, shuffle } from '../random';
import type { RhythmOption, RhythmPrompt, RhythmQuestion, RhythmSpotCard, RhythmSpotQuestion } from './questions';

export const group = (figure: Figure, count = 1, rest = false): RhythmGroup => ({ figure, rest, count });
export const restOf = (figure: Figure): RhythmGroup => group(figure, 1, true);
export const unitsOfFigure = (figure: Figure) => FIGURE_UNITS[figure];
export const figureOf = (units: number): Figure => {
  const figure = figureOfUnits(units);
  if (!figure) throw new Error(`no figure lasts ${units} sixteenths`);
  return figure;
};
export const BEAT = QUARTER_BEAT;
export const figureKey = (g: { figure: Figure; rest: boolean }) => `${g.rest ? 'rest' : 'figure'}:${g.figure}`;

/** The four figures of T5-O02, from the longest. */
export const FOUR: readonly Figure[] = ['whole', 'half', 'quarter', 'eighth'];
/** The five figures (and rests), from the longest. */
export const FIVE: readonly Figure[] = FIGURES;

/**
 * Options of durations in their order with the right one at `want`, `size` of them out of `set`
 * (the sheet's "quatro de cinco, com gabarito presente"): the right one is the item at `want`
 * when the one left out comes after it, or the one after when it comes before. Returns the
 * right item and the options, or undefined when `want` cannot hold it.
 */
export function orderedPick<T>(
  state: DrawState,
  set: readonly T[],
  size: number,
  want: number,
  key: (item: T) => string,
  allowed: (item: T) => boolean = () => true,
): { right: T; options: T[] } {
  const ways: { right: T; options: T[] }[] = [];
  if (size === set.length) {
    if (allowed(set[want]!)) ways.push({ right: set[want]!, options: [...set] });
  } else {
    // leave out `set.length - size` items (1 here): every way that puts an allowed item at `want`
    set.forEach((out, o) => {
      const options = set.filter((_, i) => i !== o);
      const right = options[want];
      if (right !== undefined && allowed(right)) ways.push({ right, options });
    });
  }
  if (ways.length === 0) throw new Error(`no option set has an allowed right answer at ${want}`);
  const rights = [...new Set(ways.map((w) => key(w.right)))];
  const chosen = pickVaried(state, rights, (k) => k);
  return pick(
    state.random,
    ways.filter((w) => key(w.right) === chosen),
  );
}

export const rhythmQuestion = (
  state: DrawState,
  prompt: RhythmPrompt,
  options: readonly RhythmOption[],
  correctIndex: number,
): RhythmQuestion => ({ kind: 'rhythm', index: state.index, prompt, options, correctIndex });

export const nameOption = (figure: Figure, rest = false): RhythmOption => ({ kind: 'name', figure, rest });
export const symbolOption = (figure: Figure, rest = false): RhythmOption => ({ kind: 'symbol', figure, rest });
export const unitsOption = (value: number): RhythmOption => ({ kind: 'units', value });

/** Up or down for a stem shown, evenly; a semibreve has none (up, not drawn). */
export const stemFor = (state: DrawState, figure: Figure, both: boolean): 'up' | 'down' =>
  both && hasStem(figure) ? evenly(state, 'stem', ['up', 'down'] as const) : 'up';

const LISTEN_BASE = { mustHear: true, soundRequired: true, evenTiming: true } as const;

export function listenQuestion(
  state: DrawState,
  prompt: ListenQuestion['prompt'],
  sounds: readonly Sound[],
  options: readonly ListenOption[],
  correctIndex: number,
  more: Partial<ListenQuestion> = {},
): ListenQuestion {
  return { kind: 'listen', index: state.index, prompt, sounds, options, correctIndex, ...LISTEN_BASE, ...more };
}

export const twoSounds: readonly ListenOption[] = [
  { kind: 'text', value: 'sound1' },
  { kind: 'text', value: 'sound2' },
];

/** Ache o erro with names: 4 different figures (or rests), one named after the fifth absent one, its neighbour. */
export function namedSpot(state: DrawState, want: number, rest: boolean): RhythmSpotQuestion {
  // the absent one and the card wrongly named after it are neighbours (T5-O03)
  const pairs = FIVE.flatMap((absent, a) =>
    [a - 1, a + 1].filter((w) => w >= 0 && w < FIVE.length).map((w) => ({ absent, wrong: FIVE[w]! })),
  );
  const { absent, wrong } = pickVaried(state, pairs, (p) => `${rest ? 'rest' : 'figure'}:${p.wrong}`);
  const others = shuffle(
    state.random,
    FIVE.filter((f) => f !== absent && f !== wrong),
  );
  const figures = [...others.slice(0, want), wrong, ...others.slice(want)];
  const options: RhythmSpotCard[] = figures.map((figure) => ({
    type: 'named',
    figure,
    rest,
    name: figure === wrong ? absent : figure,
  }));
  return { kind: 'rhythmSpot', index: state.index, options, correctIndex: want };
}

/**
 * Two figures (or rests) of different values, neighbours when they can be, the longer first:
 * "Qual dura mais?" puts the right one first, "menos" second, so the balance is kept by which of
 * the two is asked.
 */
export function comparePair(
  state: DrawState,
  set: readonly Figure[],
  want: number,
  rest: boolean,
  key: string,
): RhythmQuestion {
  const which = want === 0 ? 'longer' : 'shorter';
  const neighbours = set.slice(0, -1).map((f, i) => [f, set[i + 1]!] as const);
  const far = set.flatMap((a, i) => set.slice(i + 2).map((b) => [a, b] as const));
  // neighbours preferred: 2 of every 3
  const pool =
    evenly(state, `${key}Near`, [true, true, false]) && neighbours.length > 0
      ? neighbours
      : far.length > 0
        ? far
        : neighbours;
  const [longer, shorter] = pickVaried(state, pool, ([a, b]) => `${rest ? 'rest' : 'figure'}:${want === 0 ? a : b}`);
  return rhythmQuestion(
    state,
    { type: 'compare', which, rest },
    [longer, shorter].map((f) => symbolOption(f, rest)),
    want,
  );
}
