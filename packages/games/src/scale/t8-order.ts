/**
 * T8 · the order of the names of a major scale (sheet `docs/trilha/T8-escala-maior/FICHA.md`;
 * catalog `ITENS-DE-REFERENCIA.md`):
 *
 * - T8.1 (Dó maior): EM01 the ordered scale among three, EM02 the direction, EM03 the card that
 *   breaks the order (Ache o erro), EM04 the scale built from its names (Monte a sequência), EM05 a
 *   segment completed, EM06 the missing name;
 * - T8.6.N1 (the five scales going down): EM29 the descending order among three, EM31 the scale
 *   built down from its upper tonic, EM32 the degree of a name going down (it does not change);
 * - T8.6.N2: EM35 a descending segment completed.
 *
 * The scale and its direction are always told; the names keep the octave for the sound after the
 * answer, never shown.
 */
import { type PitchedNote, majorDegreeOf, midiOf } from '@clube/theory';
import { type DrawState, evenly } from '../drawing';
import type { PitchOption } from '../pitch/questions';
import { placed, pitchQuestion, spotQuestion } from '../pitch/t7-common';
import { pick, shuffle } from '../random';
import type { Family, FamilyDraw } from '../v2/rounds';
import { eachPlaceOnce } from '../recipe';
import type { ScaleItem, ScaleSequenceQuestion } from './questions';
import { type ScaleId, SIMPLE_NAMES, scaleName, scaleRun, tonicOf, withOctaveOf } from './t8-common';

/** How a family of T8 gets its scale: fixed by its level, prepared for its place, or drawn. */
export type ScaleChoice = (input: FamilyDraw) => ScaleId;

/** What a level of T8 prepares for a question (`LevelSpec.prepare`). */
export interface T8Extra {
  readonly scale?: ScaleId;
  readonly degree?: number;
  readonly clef?: 'treble' | 'bass';
}

export const extraOf = (input: FamilyDraw): T8Extra => (input.extra ?? {}) as T8Extra;

/** The scale of the level. */
export const fixed =
  (id: ScaleId): ScaleChoice =>
  (input) =>
    extraOf(input).scale ?? id;

/** One of the five, each once before any comes again in the round (or the one prepared). */
export const anyScale: ScaleChoice = (input) =>
  extraOf(input).scale ?? evenly(input.state, 'T8:scale', ['C', 'G', 'D', 'F', 'Bb'] as const);

const name = (note: PitchedNote): ScaleItem => ({ kind: 'name', note });

/** A Monte a sequência of T8: the right bank item of each empty place, in order. */
export function scaleSequence(
  state: DrawState,
  q: Omit<ScaleSequenceQuestion, 'kind' | 'index' | 'answer'>,
  rights: readonly ScaleItem[],
): ScaleSequenceQuestion {
  const empty = q.slots.filter((s) => s === null).length;
  if (rights.length !== empty) throw new Error(`${q.ask}: ${rights.length} answers for ${empty} places`);
  const answer = rights.map((item) => q.bank.indexOf(item));
  if (answer.some((i) => i < 0)) throw new Error(`${q.ask}: an answer is not in the bank`);
  return { kind: 'scaleSequence', index: state.index, ...q, answer };
}

/**
 * The same letter with another sign: an altered note loses its sign; a natural gets the one that
 * never makes Mi♯, Fá♭, Si♯ or Dó♭ (Mi and Si a ♭, Fá and Dó a ♯, the others either).
 */
export function alteredOf(n: PitchedNote, random?: () => number): PitchedNote {
  const letter = n.note.letter;
  const accidental =
    n.note.accidental !== 0
      ? 0
      : letter === 'E' || letter === 'B'
        ? -1
        : letter === 'F' || letter === 'C'
          ? 1
          : random && random() < 0.5
            ? -1
            : 1;
  return { ...n, note: { letter, accidental } };
}

/**
 * The same letter with another sign whose sound is no note of the scale (Lá♭, never Lá♯, in Si♭
 * maior: Lá♯ would sound as its Si♭), never Mi♯, Fá♭, Si♯ or Dó♭: a note that breaks the scale
 * by its pitch, not only by its spelling.
 */
export function outsideOf(scale: ScaleId, n: PitchedNote, random: () => number): PitchedNote {
  const sounds = new Set(scaleRun(scale).map((p) => ((midiOf(p) % 12) + 12) % 12));
  const choices = shuffle(random, [0, 1, -1] as const)
    .map((accidental) => ({ ...n, note: { letter: n.note.letter, accidental } }))
    .filter(
      (p) =>
        p.note.accidental !== n.note.accidental && !isWhiteAlteredNote(p) && !sounds.has(((midiOf(p) % 12) + 12) % 12),
    );
  if (choices.length === 0) throw new Error(`no note outside ${scale} on ${n.note.letter}`);
  return choices[0]!;
}

const isWhiteAlteredNote = (p: PitchedNote) =>
  (p.note.accidental === 1 && (p.note.letter === 'E' || p.note.letter === 'B')) ||
  (p.note.accidental === -1 && (p.note.letter === 'F' || p.note.letter === 'C'));

/** The same run with two neighbours swapped (never the first or the last). */
const swapped = (run: readonly PitchedNote[], at: number): PitchedNote[] =>
  run.map((n, i) => (i === at ? run[at + 1]! : i === at + 1 ? run[at]! : n));

/** EM01 (T8.1.N1) and EM29 (T8.6.N1): the ordered scale among three runs of eight. */
export const scaleOrder = (id: 'EM01' | 'EM29', scaleOf: ScaleChoice): Family => ({
  id,
  game: 'lightning',
  options: 3,
  draw: (input) => {
    const { state, want } = input;
    const scale = scaleOf(input);
    // EM01: either way, told; EM29: always going down
    const direction = id === 'EM29' ? 'down' : evenly(state, `${id}:way`, ['up', 'down'] as const);
    const right = scaleRun(scale, direction);
    let wrongs: PitchedNote[][];
    if (id === 'EM01') {
      // two neighbours swapped inside, at two different places; the same ends
      const [a, b] = shuffle(state.random, [1, 2, 3, 4, 5]);
      wrongs = [swapped(right, a!), swapped(right, b!)];
    } else {
      // the other way, and the same way with one name changed in its sign (a step of the structure broken)
      const up = scaleRun(scale, 'up');
      const at = pick(state.random, [1, 2, 3, 4, 5, 6]);
      const changed = right.map((n, i) => (i === at ? alteredOf(n) : n));
      wrongs = [up, changed];
    }
    const options = placed<PitchOption>(
      state,
      want,
      { kind: 'run', notes: right },
      wrongs.map((notes) => ({ kind: 'run', notes })),
    );
    return pitchQuestion(state, 'scaleOrder', undefined, options, want, { scale: scaleName(scale), direction });
  },
});

/** EM02 (T8.1.N1): Dó maior going up or down; the words in their order, the right one at `want`. */
export const EM02: Family = {
  id: 'EM02',
  game: 'lightning',
  options: 2,
  positions: eachPlaceOnce(2),
  draw: ({ state, want }) => {
    const direction = want === 0 ? 'up' : 'down';
    const run = scaleRun('C', direction);
    return pitchQuestion(
      state,
      'whichDirection',
      { type: 'run', notes: run },
      [
        { kind: 'word', value: 'up' },
        { kind: 'word', value: 'down' },
      ],
      want,
      { scale: scaleName('C') },
    );
  },
};

/** Four notes in a row of a run, from `start`. */
const segment = (run: readonly PitchedNote[], start: number, length: number) => run.slice(start, start + length);

/** EM03 (T8.1.N1): four cards of four names in a row; one has a single name that breaks the order. */
export const EM03: Family = {
  id: 'EM03',
  game: 'spot',
  options: 4,
  draw: ({ state, want }) => {
    const direction = evenly(state, 'EM03:way', ['up', 'down'] as const);
    const run = scaleRun('C', direction);
    const starts = shuffle(state.random, [0, 1, 2, 3, 4]).slice(0, 4);
    const cards = starts.map((s) => segment(run, s, 4));
    const [wrong, ...right] = cards;
    // one inner or last name replaced by a name that is neither of its neighbours nor itself
    const at = pick(state.random, [1, 2, 3]);
    const letters = new Set(wrong!.map((n) => n.note.letter));
    const other = pick(
      state.random,
      SIMPLE_NAMES.filter((n) => n.accidental === 0 && !letters.has(n.letter)),
    );
    const broken = wrong!.map((n, i) => (i === at ? withOctaveOf(other, n) : n));
    const card = (notes: readonly PitchedNote[]): PitchOption => ({
      kind: 'card',
      visual: { type: 'run', notes },
      claim: { type: 'none' },
    });
    const q = spotQuestion(state, 'breaksOrder', want, card(broken), right.map(card));
    return { ...q, scale: scaleName('C'), direction };
  },
};

/**
 * EM04 (T8.1.N2) and EM31 (T8.6.N1): the scale from its tonic (EM04 going up from the lower one,
 * EM31 down from the upper one), the other seven names shuffled, each card once.
 */
export const buildScale = (id: 'EM04' | 'EM31', scaleOf: ScaleChoice): Family => ({
  id,
  game: 'sequence',
  draw: (input) => {
    const { state } = input;
    const scale = scaleOf(input);
    const direction = id === 'EM04' ? 'up' : 'down';
    const run = scaleRun(scale, direction).map(name);
    const rights = run.slice(1);
    return scaleSequence(
      state,
      {
        ask: 'buildScale',
        scale: scaleName(scale),
        direction,
        slots: [run[0]!, ...rights.map(() => null)],
        bank: shuffle(state.random, rights),
        reusable: false,
      },
      rights,
    );
  },
});

/**
 * EM05 (T8.1.N2) and EM35 (T8.6.N2): a segment of 3 or 4 names in a row, its first one given and
 * 1 to 3 others empty; the bank has the missing names and one more that fits no place (EM35: it may
 * be another spelling of a missing sound, the name being the target).
 */
export const completeSegment = (id: 'EM05' | 'EM35', scaleOf: ScaleChoice): Family => ({
  id,
  game: 'sequence',
  draw: (input) => {
    const { state } = input;
    const scale = scaleOf(input);
    const direction = id === 'EM35' ? 'down' : evenly(state, 'EM05:way', ['up', 'down'] as const);
    const run = scaleRun(scale, direction);
    const length = evenly(state, `${id}:length`, [3, 4]);
    const start = pick(
      state.random,
      Array.from({ length: 9 - length }, (_, i) => i),
    );
    const notes = segment(run, start, length).map(name);
    const gaps = evenly(state, `${id}:gaps:${length}`, length === 3 ? [1, 2] : [1, 2, 3]);
    const empty = new Set(
      shuffle(
        state.random,
        notes.slice(1).map((_, i) => i + 1),
      ).slice(0, gaps),
    );
    const missing = notes.filter((_, i) => empty.has(i));
    const used = new Set(notes.map((n) => (n.kind === 'name' ? n.note.note.letter : '')));
    const pitchClass = (p: PitchedNote) => ((midiOf(p) % 12) + 12) % 12;
    const missingPitches = new Set(missing.map((n) => (n.kind === 'name' ? pitchClass(n.note) : -1)));
    const ref = (missing[0] as { note: PitchedNote }).note;
    // EM35: another spelling of a missing sound; EM05 (and when there is none): a letter not in the segment
    const enharmonic =
      id === 'EM35'
        ? SIMPLE_NAMES.filter(
            (n) => !used.has(n.letter) && missingPitches.has(pitchClass(withOctaveOf(n, ref))) && n.accidental !== 0,
          )
        : [];
    const others = SIMPLE_NAMES.filter(
      (n) =>
        !used.has(n.letter) && (id === 'EM35' || n.accidental === 0) && majorDegreeOf(tonicOf(scale), n) !== undefined,
    );
    const extra = pick(
      state.random,
      enharmonic.length > 0 && evenly(state, 'EM35:enh', [true, false]) ? enharmonic : others,
    );
    const bank = shuffle(state.random, [...missing, name(withOctaveOf(extra, ref))]);
    return scaleSequence(
      state,
      {
        ask: 'completeSegment',
        scale: scaleName(scale),
        direction,
        slots: notes.map((n, i) => (empty.has(i) ? null : n)),
        bank,
        reusable: false,
      },
      missing,
    );
  },
});

/** EM06 (T8.1.N2): Dó maior with one inner name missing; four names, the right one where the round planned. */
export const EM06: Family = {
  id: 'EM06',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const direction = evenly(state, 'EM06:way', ['up', 'down'] as const);
    const run = scaleRun('C', direction);
    const gap = evenly(state, 'EM06:gap', [1, 2, 3, 4, 5, 6]);
    const right = run[gap]!;
    const others = shuffle(
      state.random,
      SIMPLE_NAMES.filter((n) => n.accidental === 0 && n.letter !== right.note.letter),
    ).slice(0, 3);
    const options = placed<PitchOption>(
      state,
      want,
      { kind: 'name', name: { letter: right.note.letter, sign: 'none' } },
      others.map((n) => ({ kind: 'name', name: { letter: n.letter, sign: 'none' } })),
    );
    return pitchQuestion(
      state,
      'missingInScale',
      { type: 'run', notes: run.map((n, i) => (i === gap ? null : n)) },
      options,
      want,
      { scale: scaleName('C'), direction },
    );
  },
};

/** EM32 (T8.6.N1): a degree read going down; the count from the top (9 − d) is among the options. */
export const EM32 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM32',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const scale = scaleOf(input);
    const run = scaleRun(scale, 'down');
    const degree = evenly(state, 'EM32:degree', [2, 3, 4, 5, 6, 7]);
    const note = run[8 - degree]!;
    // the count from the first note going down (9 − d), a neighbour degree and another
    const near = shuffle(
      state.random,
      [1, 2, 3, 4, 5, 6, 7].filter((d) => d !== degree && d !== 9 - degree),
    );
    const others = [9 - degree, near[0]!, near[1]!];
    const options = placed<PitchOption>(
      state,
      want,
      { kind: 'degree', value: degree },
      others.map((value) => ({ kind: 'degree', value })),
    );
    return pitchQuestion(state, 'degreeOfNote', { type: 'run', notes: run }, options, want, {
      scale: scaleName(scale),
      note,
      direction: 'down',
    });
  },
});
