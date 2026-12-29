/**
 * T10 · Intervalos: what every family shares (sheet `docs/trilha/T10-intervalos/FICHA.md`, "Modelo
 * musical" and "Geração"). The written pairs are enumerated once, by clef, class and direction, from
 * `@clube/theory`; a family says which classes and notes it wants and gets a pair that did not come
 * yet in the round.
 *
 * A pair is one stimulus whatever its drawing: the same two names on the staff, in the other octave
 * or on the other clef do not come again in a round while the family has another
 * (`noDuplicateSemanticStimulus`).
 */
import {
  type Clef,
  type IntervalClass,
  type IntervalDirection,
  type PitchedNote,
  SIMPLE_CLASSES,
  classSemitones,
  diatonicDistance,
  intervalOf,
  isBlackKey,
  midiOf,
  noteAtStep,
  playableInT9,
  staffPosition,
  writtenDirection,
} from '@clube/theory';
import { type DrawState, evenly, pickNew } from '../drawing';
import type { KeyboardView } from '../keyboard/questions';
import { clefFor, one, placedAt } from '../keysig/t9-common';
import { shuffle } from '../random';
import { eachPlaceOnce } from '../recipe';
import { scaleWindow } from '../scale/t8-common';
import type { Family, FamilyDraw } from '../v2/rounds';
import {
  type IntervalAsk,
  type IntervalClaim,
  type IntervalOption,
  type IntervalQuestion,
  type IntervalVisual,
  classKey,
} from './questions';

export { one, placedAt };

/** A class written short, as the sheet does: `cls('3m')`, `cls('5J')`. */
export function cls(text: string): IntervalClass {
  const quality = { J: 'perfect', M: 'major', m: 'minor', A: 'augmented', d: 'diminished' } as const;
  const found = SIMPLE_CLASSES.find((c) => c.number === Number(text[0]) && c.quality === quality[text[1] as 'J']);
  if (!found) throw new Error(`${text} is not a class of T10`);
  return found;
}
export const classes = (...texts: string[]): IntervalClass[] => texts.map(cls);

/** 1J, 4J, 5J, 8J. */
export const PERFECT_CLASSES = classes('1J', '4J', '5J', '8J');
/** Every perfect, major and minor class. */
export const NATURAL_QUALITIES = SIMPLE_CLASSES.filter((c) => ['perfect', 'major', 'minor'].includes(c.quality));
/** Every augmented and diminished class. */
export const ALTERED_QUALITIES = SIMPLE_CLASSES.filter((c) => ['augmented', 'diminished'].includes(c.quality));

/** The classes written in other ways with the same distance (sheet, T10.6.N2). */
export const ENHARMONIC_GROUPS: readonly (readonly [IntervalClass, IntervalClass])[] = [
  [cls('1A'), cls('2m')],
  [cls('4A'), cls('5d')],
  [cls('2d'), cls('1J')],
  [cls('2A'), cls('3m')],
  [cls('7d'), cls('6M')],
];

// ---- the written pairs

/** Two written notes in the order they are played, on a clef. */
export interface Pair {
  readonly from: PitchedNote;
  readonly to: PitchedNote;
  readonly clef: Clef;
}

const DIRECTIONS = ['up', 'down'] as const;
const PAIRS = new Map<string, Pair[]>();
const pairsKey = (clef: Clef, c: IntervalClass, direction: IntervalDirection) => `${clef}|${classKey(c)}|${direction}`;

/** Fills the table of pairs once: every pair both clefs can write, by class and direction. */
function enumerate(): void {
  for (const clef of ['treble', 'bass'] as const) {
    const notes: PitchedNote[] = [];
    for (let step = -4; step <= 13; step++) {
      for (const accidental of [-1, 0, 1] as const) {
        const place = noteAtStep(step, clef);
        const note = { ...place, note: { ...place.note, accidental } };
        if (playableInT9(note, clef)) notes.push(note);
      }
    }
    for (const from of notes) {
      for (const to of notes) {
        const c = intervalOf(from, to);
        if (!c) continue;
        // a repeated note has no direction: kept once, as going up
        const key = pairsKey(clef, c, writtenDirection(from, to) ?? 'up');
        PAIRS.set(key, [...(PAIRS.get(key) ?? []), { from, to, clef }]);
      }
    }
  }
}

/** Every pair of a class on a clef, in a direction. */
export function pairsOf(clef: Clef, c: IntervalClass, direction: IntervalDirection): readonly Pair[] {
  if (PAIRS.size === 0) enumerate();
  return PAIRS.get(pairsKey(clef, c, direction)) ?? [];
}

export type NoteRule = (note: PitchedNote) => boolean;
/** No sign. */
export const natural: NoteRule = (n) => n.note.accidental === 0;
/** A name of a white key without a sign or of a black key: not Mi♯, Fá♭, Si♯ nor Dó♭. */
export const usual: NoteRule = (n) => n.note.accidental === 0 || isBlackKey(midiOf(n));
/** Any name with one sign at most (T10.6 on). */
export const anyName: NoteRule = () => true;

/** What a family wants of a pair. */
export interface PairWish {
  readonly interval: IntervalClass;
  /** Both notes keep this rule (`usual` by default). */
  readonly notes?: NoteRule;
  readonly direction?: IntervalDirection;
  /** The clef; without it, in turn within the round. */
  readonly clef?: Clef;
  readonly accept?: (pair: Pair) => boolean;
  /** Where the pair is remembered, to not come again: every family of the round by default. */
  readonly memory?: string;
}

/** The two names in order, without the octave: the same stimulus in any register. */
export const pairName = ({ from, to }: Pick<Pair, 'from' | 'to'>): string =>
  `${from.note.letter}${from.note.accidental}>${to.note.letter}${to.note.accidental}:${diatonicDistance(from, to)}`;

/** A pair of the class wanted, new in the round when there is one left; undefined when none can be written. */
export function findPair(state: DrawState, wish: PairWish): Pair | undefined {
  const { interval, notes = usual, accept = () => true, memory = 'pair' } = wish;
  const direction = wish.direction ?? evenly(state, 'T10:direction', DIRECTIONS);
  const clef = wish.clef ?? clefFor(state, 'T10');
  // a repeated note goes nowhere (kept once in the table, as going up)
  const still = classSemitones(interval) === 0 && interval.number === 1;
  const ways: IntervalDirection[] = still
    ? ['up']
    : wish.direction
      ? [direction]
      : [direction, direction === 'up' ? 'down' : 'up'];
  for (const way of ways) {
    const fitting = pairsOf(clef, interval, way).filter((p) => notes(p.from) && notes(p.to) && accept(p));
    if (fitting.length > 0) return pickNew(state, fitting, (p) => `${memory}:${pairName(p)}`);
  }
  return undefined;
}

/** The same, when the family knows there is always one. */
export function drawPair(state: DrawState, wish: PairWish): Pair {
  const pair = findPair(state, wish);
  if (!pair) throw new Error(`T10: no pair for ${classKey(wish.interval)}`);
  return pair;
}

/** The class of a pair of the table. */
export function classOfPair(pair: Pick<Pair, 'from' | 'to'>): IntervalClass {
  const c = intervalOf(pair.from, pair.to);
  if (!c) throw new Error('a pair of T10 has a class');
  return c;
}

/**
 * The pair as names: the first always in octave 4. The octave is never shown, so what looks the same
 * is the same question.
 */
export function byName({ from, to }: Pick<Pair, 'from' | 'to'>): readonly [PitchedNote, PitchedNote] {
  const shift = 4 - from.octave;
  return [
    { ...from, octave: 4 },
    { ...to, octave: to.octave + shift },
  ];
}

/** The two notes shown by their names. */
export const namesVisual = (pair: Pair): IntervalVisual => ({ type: 'names', pair: byName(pair) });
/** The two notes on the staff of their clef. */
export const staffVisual = (pair: Pair, together = false): IntervalVisual => ({
  type: 'staff',
  clef: pair.clef,
  pair: [pair.from, pair.to],
  ...(together ? { together: true } : {}),
});

/** Names or staff, in turn within the round (sheet: "nomes e pauta"). */
export const namesOrStaff = (state: DrawState, pair: Pair): IntervalVisual =>
  evenly(state, 'T10:layout', ['names', 'staff'] as const) === 'staff' ? staffVisual(pair) : namesVisual(pair);

// ---- questions

/** A question of Relâmpago. */
export const lightning = (
  { state }: FamilyDraw,
  ask: IntervalAsk,
  options: readonly IntervalOption[],
  correctIndex: number,
  more: Partial<Pick<IntervalQuestion, 'visual' | 'number' | 'interval' | 'degree'>> = {},
): IntervalQuestion => ({ kind: 'noteInterval', index: state.index, ask, options, correctIndex, ...more });

/** A question of Ache o erro: four cards, the wrong one at `want`. */
export const spot = (
  { state, want }: FamilyDraw,
  ask: IntervalAsk,
  wrong: IntervalOption,
  right: readonly IntervalOption[],
): IntervalQuestion => ({
  kind: 'noteInterval',
  index: state.index,
  ask,
  options: placedAt(state, want, wrong, right),
  correctIndex: want,
  spot: true,
});

export const card = (claim: IntervalClaim, visual?: IntervalVisual): IntervalOption => ({
  kind: 'card',
  ...(visual ? { visual } : {}),
  claim,
});
export const classOption = (interval: IntervalClass): IntervalOption => ({ kind: 'class', interval });

/**
 * The three wrong classes nearest to the right one, among the ones of the level: another quality of
 * the same number first, then the neighbour numbers (sheet: "qualidade adjacente, número ±1,
 * enarmônico").
 */
export function nearClasses(
  state: DrawState,
  right: IntervalClass,
  pool: readonly IntervalClass[],
  count = 3,
): IntervalClass[] {
  const far = (c: IntervalClass) =>
    Math.abs(c.number - right.number) * 1.5 + Math.abs(classSemitones(c) - classSemitones(right));
  const others = shuffle(
    state.random,
    pool.filter((c) => classKey(c) !== classKey(right)),
  ).sort((a, b) => far(a) - far(b));
  if (others.length < count) throw new Error('T10: too few classes for the options');
  // one of the nearest may give its place to the next, so the same four do not always come together
  const near = others.slice(0, count + 1);
  if (near.length > count) near.splice(Math.floor(state.random() * near.length), 1);
  return near;
}

/** "Qual é este intervalo?": the class among four, at `want`. */
export const classQuestion = (
  input: FamilyDraw,
  ask: IntervalAsk,
  right: IntervalClass,
  pool: readonly IntervalClass[],
  more: Partial<Pick<IntervalQuestion, 'visual' | 'number' | 'interval' | 'degree'>>,
): IntervalQuestion =>
  lightning(
    input,
    ask,
    placedAt(input.state, input.want, right, nearClasses(input.state, right, pool)).map(classOption),
    input.want,
    more,
  );

/** A class of the pool that did not come yet from this family in the round. */
export const nextClass = (state: DrawState, key: string, pool: readonly IntervalClass[]): IntervalClass =>
  evenly(state, `T10:class:${key}`, pool);

/** Four values in a row that hold the right one at `want`, from `low` to `high`. */
export const rowAround = (right: number, want: number): number[] => [0, 1, 2, 3].map((i) => right - want + i);
/** The values that may be right at `want` in a row of `size` between two limits. */
export const valuesAt = (want: number, low: number, high: number, size = 4): number[] => {
  const out: number[] = [];
  for (let v = low + want; v <= high - (size - 1 - want); v++) out.push(v);
  return out;
};

// ---- keyboards and the staff

/** A keyboard with these keys, never showing the answer by its edges; the first one lit when told. */
export function keysView(state: DrawState, keys: readonly number[], lit: readonly number[] = []): KeyboardView {
  const view = scaleWindow(state, keys);
  const first = midiOf(view.first);
  const holdsC4 = first <= 60 && first + Math.round((view.whiteKeys * 12) / 7) > 60;
  return { ...view, lit, ...(holdsC4 ? { reference: 60 } : { minimap: true }) };
}

/** The step of a note on a clef. */
export const stepOn = (note: PitchedNote, clef: Clef): number => staffPosition(note, clef).step;

/** A family of T10; four options and the place of each right one balanced unless said. */
export const family = (
  id: string,
  game: Family['game'],
  draw: (input: FamilyDraw) => ReturnType<Family['draw']>,
  options?: number,
  fixedOrder = false,
): Family => ({
  id,
  game,
  ...(options ? { options } : {}),
  ...(options && fixedOrder ? { positions: eachPlaceOnce(options) } : {}),
  draw,
});
