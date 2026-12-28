/**
 * T6: what the families of every part share (sheet `docs/trilha/T6-compasso-simples/FICHA.md`).
 * Options with an order of their own keep it (numbers from the smallest, durations from the
 * longest, time signatures by their numbers): the place of the right one comes from which value is
 * drawn, never from shuffling them. Cards without an order are placed at the planned position.
 */
import {
  type Figure,
  type MeterBeats,
  type MeterNote,
  type PitchedNote,
  QUARTER_BEAT,
  type RhythmSymbol,
  type TimeSignature,
  parsePitchedNote,
  timeSignature,
  unitsOf,
} from '@clube/theory';
import { type DrawState, evenly, pickVaried } from '../drawing';
import { pick, shuffle } from '../random';
import type { MeterOption, MeterQuestion, MeterScore, MeterVisual } from './meter-questions';
import type { PulseTimbre } from './meter-sounds';

export const BEAT = QUARTER_BEAT;
/** The Lá of the examples of duration (sheet: "Lá na mesma altura"). */
export const A4 = parsePitchedNote('A4');
/** Natural notes inside the treble staff, for the cards of ties (no new pitch, no ledger line). */
export const STAFF_NOTES: readonly PitchedNote[] = ['E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5'].map(
  parsePitchedNote,
);

export const n = (figure: Figure, more: Partial<MeterNote> = {}): MeterNote => ({ figure, rest: false, ...more });
export const r = (figure: Figure): MeterNote => ({ figure, rest: true });
export const dotted = (figure: Figure, more: Partial<MeterNote> = {}): MeterNote =>
  n(figure, { dotted: true, ...more });

/** The three meters of the core, by beats. */
export const METER: Readonly<Record<MeterBeats, TimeSignature>> = {
  2: timeSignature(2),
  3: timeSignature(3),
  4: timeSignature(4),
};

/**
 * A plain symbol (figure or rest) of these sixteenths, dotted when it must be: 16, 12, 8, 6, 4, 2
 * (and 3 for a dotted colcheia, never drawn in T6). Undefined when none.
 */
export function symbolOfUnits(units: number, rest = false): RhythmSymbol | undefined {
  const plain: Readonly<Record<number, Figure>> = { 16: 'whole', 8: 'half', 4: 'quarter', 2: 'eighth', 1: 'sixteenth' };
  const withDot: Readonly<Record<number, Figure>> = { 12: 'half', 6: 'quarter' };
  if (plain[units]) return { figure: plain[units]!, rest };
  if (withDot[units] && !rest) return { figure: withDot[units]!, rest, dotted: true };
  return undefined;
}

/** The key of a symbol, to compare options. */
export const symbolKey = (s: RhythmSymbol) => `${s.rest ? 'rest' : 'note'}:${s.figure}${s.dotted ? '.' : ''}`;

/** The key of a line of notes (what is written, ties and pitches included). */
export const lineKey = (notes: readonly MeterNote[]) =>
  notes
    .map((x) => `${symbolKey(x)}${x.tie ? '~' : ''}${x.pitch ? `@${x.pitch.note.letter}${x.pitch.octave}` : ''}`)
    .join(' ');

/** A `meter` question. */
export function meterQuestion(
  state: DrawState,
  ask: MeterQuestion['ask'],
  visual: MeterVisual | undefined,
  options: readonly MeterOption[],
  correctIndex: number,
  more: Partial<Omit<MeterQuestion, 'kind' | 'index' | 'ask' | 'visual' | 'options' | 'correctIndex'>> = {},
): MeterQuestion {
  return {
    kind: 'meter',
    index: state.index,
    ask,
    ...(visual ? { visual } : {}),
    options,
    correctIndex,
    ...more,
  };
}

export const scoreVisual = (score: MeterScore): MeterVisual => ({ type: 'score', score });
export const countOption = (value: number): MeterOption => ({ kind: 'count', value });
export const unitsOption = (value: number): MeterOption => ({ kind: 'units', value });
export const meterOption = (time: TimeSignature): MeterOption => ({ kind: 'meter', time });
export const symbolOption = (symbol: RhythmSymbol): MeterOption => ({ kind: 'symbol', symbol });
export const scoreOption = (score: MeterScore): MeterOption => ({ kind: 'score', score });

/** One bar of a time signature, on a rhythm line unless a clef is given, with a final bar line. */
export const oneBar = (time: TimeSignature | undefined, notes: readonly MeterNote[], more: Partial<MeterScore> = {}) =>
  ({ ...(time ? { time } : {}), notes, bars: [], end: 'final', ...more }) satisfies MeterScore;

/** Bars after each bar of the line, from the lengths of the bars (in notes). */
export function barsAfter(measures: readonly (readonly MeterNote[])[]): number[] {
  const bars: number[] = [];
  let count = 0;
  measures.slice(0, -1).forEach((m) => {
    count += m.length;
    bars.push(count);
  });
  return bars;
}

/** Bars written in a row, with their bar lines and a final one. */
export const barsScore = (
  time: TimeSignature | undefined,
  measures: readonly (readonly MeterNote[])[],
  more: Partial<MeterScore> = {},
): MeterScore => ({
  ...(time ? { time } : {}),
  notes: measures.flat(),
  bars: barsAfter(measures),
  end: 'final',
  ...more,
});

/**
 * The options in their order with the right one at `want`: `size` values out of `pool` (in the
 * order the options keep), always with `right`. The values left out are chosen so that `right`
 * falls at `want`, preferring the plausible ones (`prefer`). Undefined when no choice puts it there.
 */
export function placeInOrder<T>(
  state: DrawState,
  pool: readonly T[],
  right: T,
  size: number,
  want: number,
  same: (a: T, b: T) => boolean,
  prefer: (item: T) => boolean = () => true,
): T[] | undefined {
  const at = pool.findIndex((x) => same(x, right));
  if (at < 0) return undefined;
  const before = pool.slice(0, at);
  const after = pool.slice(at + 1);
  const needAfter = size - 1 - want;
  if (before.length < want || after.length < needAfter) return undefined;
  const choose = (items: readonly T[], k: number) => {
    const liked = shuffle(state.random, items.filter(prefer));
    const others = shuffle(
      state.random,
      items.filter((x) => !prefer(x)),
    );
    return [...liked, ...others].slice(0, k);
  };
  const left = choose(before, want);
  const right2 = choose(after, needAfter);
  const keep = new Set([...left, ...right2]);
  return pool.filter((x) => keep.has(x) || same(x, right));
}

/** Cards without an order of their own: the right one at `want`, the others shuffled around it. */
export function placeCard<T>(state: DrawState, right: T, others: readonly T[], want: number): T[] {
  const rest = shuffle(state.random, others);
  return [...rest.slice(0, want), right, ...rest.slice(want)];
}

/** Units of a line. */
export const unitsOfLine = (notes: readonly RhythmSymbol[]) => notes.reduce((s, x) => s + unitsOf(x), 0);

/**
 * A line of `count` pieces from `pieces` lasting exactly `units`, or undefined when the draws find
 * none. `rests` exactly that many rests among them when given.
 */
export function lineOf(
  state: DrawState,
  pieces: readonly RhythmSymbol[],
  count: number,
  units: number,
  rests?: number,
): MeterNote[] | undefined {
  for (let tries = 0; tries < 500; tries++) {
    const line = Array.from({ length: count }, () => ({ ...pick(state.random, pieces) }));
    if (unitsOfLine(line) !== units) continue;
    if (rests !== undefined && line.filter((x) => x.rest).length !== rests) continue;
    return line;
  }
  return undefined;
}

const TIMBRES = ['tick', 'wood'] as const;

/** The pulse timbre of a question, turning so that no timbre goes with a meter. */
export const timbreOf = (state: DrawState): PulseTimbre => evenly(state, 'timbre', TIMBRES);

/**
 * The pulse timbre of a question of a family about one meter (T6.8 O1, O2). Each meter turns its
 * own timbres, so its first two questions in the round are heard in both (the sheet: "nunca fazer
 * um timbre corresponder sempre a um compasso"); the next question of the same family and meter
 * takes the other timbre than that family's last one, so that two of them are never the same sound
 * (the sheet: "10 itens distintos").
 */
export function timbreOfMeter(state: DrawState, family: string, beats: MeterBeats): PulseTimbre {
  const key = `timbre:${family}:${beats}`;
  const [last] = (state.halves.get(key) as PulseTimbre[] | undefined) ?? [];
  const timbre = last === undefined ? evenly(state, `timbre:${beats}`, TIMBRES) : TIMBRES.find((t) => t !== last)!;
  state.halves.set(key, [timbre]);
  return timbre;
}

/** One meter out of these, not the same three times in a row. */
export const pickMeter = (state: DrawState, beats: readonly MeterBeats[], key = 'meter') =>
  pickVaried(state, beats, (b) => `${key}${b}`);

/** Every way to split `total` into `size` parts of 1 or more (in order). */
export function compositions(total: number, size: number): number[][] {
  if (size === 1) return total >= 1 ? [[total]] : [];
  const out: number[][] = [];
  for (let first = 1; first <= total - size + 1; first++) {
    for (const rest of compositions(total - first, size - 1)) out.push([first, ...rest]);
  }
  return out;
}
