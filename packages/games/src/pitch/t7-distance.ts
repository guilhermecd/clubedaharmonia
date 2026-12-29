/**
 * T7 · distances on the keyboard and between names: D3 (T7.1), T1–T6 (T7.2), M1–M6 (T7.7) and
 * C1–C3 (T7.8). Sheet `docs/trilha/T7-tom-e-semitom/FICHA.md`.
 *
 * A distance is counted in steps from key to key, white and black (`semitonesBetween`); a name is
 * read before it is measured (Dó♯–Ré♭ is no distance at all). The colors of the keys are never the
 * answer: tones and semitones come with every mix of white and black keys.
 */
import {
  distanceClass,
  type DistanceClass,
  isBlackKey,
  type Letter,
  letterAfter,
  midiOf,
  pitchedNote,
  type PitchedNote,
  semitoneKind,
  semitonesBetween,
  simpleSpellings,
  spellWithLetter,
  whiteKeyNote,
} from '@clube/theory';
import { type DrawState, evenly, pickNew, placed } from '../drawing';
import type { FindQuestion, KeyboardView } from '../keyboard/questions';
import { keysOfView, lighting } from '../keyboard/windows';
import { pick, shuffle } from '../random';
import type { Family } from '../v2/rounds';
import { isWhiteAltered } from './names';
import { pair, pitchQuestion, spotQuestion } from './pitch-question';
import { pairNotes, type PitchOption, type PitchPair, type PitchQuestion, type PitchWord } from './questions';
import { findOne, pairKey, spell, window8, word, wordsInOrder, written } from './t7-common';

const LETTER_OCTAVE = 4;

/** The natural notes next to each other on a keyboard: each white key and the white key after it. */
function naturalPairs(view: KeyboardView): [number, number][] {
  const whites = keysOfView(view).filter((k) => !isBlackKey(k));
  return whites.slice(0, -1).map((k, i) => [k, whites[i + 1]!]);
}

/** Keys of a keyboard card: two lit keys. */
const keysCard = (view: KeyboardView, a: number, b: number, names?: PitchPair): PitchOption => ({
  kind: 'keys',
  keyboard: lighting(view, [a, b]),
  ...(names ? { names } : {}),
});

/** A way on the keyboard: the start and the arrival lit, with the arrow from the start (T6). */
const wayCard = (view: KeyboardView, from: number, to: number): PitchOption => ({
  kind: 'keys',
  keyboard: lighting(view, [from, to]),
  from,
});

// ---- T7.1 · D3: which pair of keys is further apart (by eye)

/** Small (1–2 semitones) and large (5–7) distances, the contrast of the part (sheet D1–D3). */
export const SMALL = [1, 2] as const;
export const LARGE = [5, 6, 7] as const;

export const D3: Family = {
  id: 'D3',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const larger = evenly(state, 'D3', [true, false]);
    for (let tries = 0; tries < 100; tries++) {
      const view = window8(state);
      const keys = keysOfView(view);
      const small = pick(state.random, SMALL);
      const large = pick(state.random, LARGE);
      // the two pairs on the same keyboard, from any key (white or black), going up
      const startSmall = pick(
        state.random,
        keys.filter((k) => keys.includes(k + small)),
      );
      const startLarge = pick(
        state.random,
        keys.filter((k) => keys.includes(k + large)),
      );
      if (startSmall === undefined || startLarge === undefined) continue;
      const smallCard = keysCard(view, startSmall, startSmall + small);
      const largeCard = keysCard(view, startLarge, startLarge + large);
      const [right, other] = larger ? [largeCard, smallCard] : [smallCard, largeCard];
      return pitchQuestion(
        state,
        larger ? 'largerKeys' : 'smallerKeys',
        undefined,
        placed(state, want, right, [other]),
        want,
      );
    }
    throw new Error('D3: no keyboard fits');
  },
};

// ---- T7.2 · tone and semitone between natural notes (T1–T3) and from any key (T4–T6)

const SIZES: readonly [PitchWord, PitchWord] = ['semitone', 'tone'];
/** The size at a place of the options "Semitom · Tom". */
const sizeAt = (want: number): 1 | 2 => (want === 0 ? 1 : 2);

/** The natural pairs of a size on a keyboard; Mi–Fá and Si–Dó are the semitones. */
const naturalPairsOf = (view: KeyboardView, size: 1 | 2) => naturalPairs(view).filter(([a, b]) => b - a === size);

/** T1: a pair of natural keys lit, "Semitom ou tom?". */
export const T1: Family = {
  id: 'T1',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const size = sizeAt(want);
    const view = window8(state);
    const [a, b] = pickNew(state, naturalPairsOf(view, size), ([x]) => `T1:${whiteKeyNote(x)!.note.letter}`);
    return pitchQuestion(
      state,
      'distance',
      { type: 'keys', keyboard: lighting(view, [a, b]) },
      wordsInOrder(SIZES),
      want,
    );
  },
};

/** T2: two cards of natural pairs, one tone and one semitone; "Qual par tem um tom?". */
export const T2: Family = {
  id: 'T2',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const tone = evenly(state, 'T2', [true, false]);
    const view = window8(state);
    const [s1, s2] = pick(state.random, naturalPairsOf(view, 1));
    const [t1, t2] = pick(state.random, naturalPairsOf(view, 2));
    const semitoneCard = keysCard(view, s1, s2);
    const toneCard = keysCard(view, t1, t2);
    const [right, other] = tone ? [toneCard, semitoneCard] : [semitoneCard, toneCard];
    return pitchQuestion(
      state,
      tone ? 'whichPairTone' : 'whichPairSemitone',
      undefined,
      placed(state, want, right, [other]),
      want,
    );
  },
};

/** The natural pair after a letter, going up (Si–Dó goes to the next octave). */
const naturalNext = (letter: Letter, octave = LETTER_OCTAVE): PitchPair => {
  const next = letterAfter(letter, 1);
  return pair(pitchedNote(letter, octave), pitchedNote(next, next === 'C' ? octave + 1 : octave));
};

/** T3: a natural pair in names only ("De Lá até Si"), "Semitom ou tom?". */
export const T3: Family = {
  id: 'T3',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const letters: readonly Letter[] = want === 0 ? ['E', 'B'] : ['C', 'D', 'F', 'G', 'A'];
    const letter = pickNew(state, letters, (l) => `T3:${l}`);
    return pitchQuestion(state, 'distance', { type: 'names', pair: naturalNext(letter) }, wordsInOrder(SIZES), want);
  },
};

/** The natural semitone pairs a question shows (Mi–Fá is "E", Si–Dó is "B"): every round of T7.2 N1 has both. */
export function naturalSemitonesShown(q: PitchQuestion): Letter[] {
  const pairs: PitchPair[] = [];
  const fromKeys = (view: KeyboardView) => {
    const [a, b] = view.lit;
    if (a !== undefined && b !== undefined && !isBlackKey(a) && !isBlackKey(b) && b - a === 1) {
      pairs.push(pair(whiteKeyNote(a)!, whiteKeyNote(b)!));
    }
  };
  if (q.visual?.type === 'keys') fromKeys(q.visual.keyboard);
  if (q.visual?.type === 'names') pairs.push(q.visual.pair);
  for (const o of q.options) if (o.kind === 'keys') fromKeys(o.keyboard);
  return pairs
    .map(pairNotes)
    .filter(([a, b]) => semitonesBetween(a, b) === 1 && a.note.accidental === 0)
    .map(([a]) => a.note.letter);
}

/** A move from a key: its size and its way. */
interface Move {
  readonly distance: 1 | 2;
  readonly direction: 'up' | 'down';
}
const MOVES: readonly Move[] = [
  { distance: 1, direction: 'up' },
  { distance: 2, direction: 'up' },
  { distance: 1, direction: 'down' },
  { distance: 2, direction: 'down' },
];
const moved = (start: number, move: Move) => start + (move.direction === 'up' ? move.distance : -move.distance);

/** A start on the keyboard from where the move stays on it: white or black, as the round alternates. */
function startFor(state: DrawState, view: KeyboardView, move: Move, black: boolean, family: string): number {
  const keys = keysOfView(view);
  const starts = keys.filter((k) => keys.includes(moved(k, move)) && isBlackKey(k) === black);
  return pickNew(state, starts, (k) => `${family}:${k}`);
}

/** T4: from the lit key (no name), "Toque um semitom mais agudo" (or a tone, or lower). */
export const T4: Family = {
  id: 'T4',
  game: 'find',
  draw: ({ state }) => {
    const move = evenly(state, 'T4:move', MOVES);
    const black = evenly(state, 'T4:color', [false, true, false]);
    const view = window8(state);
    const start = startFor(state, view, move, black, 'T4');
    return findOne(state, view, { type: 'move', ...move }, moved(start, move), [start]);
  },
};

/** The kinds of pair of T5: every mix of colors, so the color never tells the size. */
const T5_KINDS: Readonly<Record<1 | 2, readonly string[]>> = {
  1: ['white-white', 'white-black'],
  2: ['white-white', 'white-black', 'black-black'],
};
const colorsOf = (a: number, b: number) =>
  [a, b]
    .map((k) => (isBlackKey(k) ? 'black' : 'white'))
    .sort((x, y) => (x === 'white' ? -1 : y === 'white' ? 1 : 0))
    .join('-');

/** T5: two lit keys of any color, no names: "Semitom ou tom?". */
export const T5: Family = {
  id: 'T5',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const size = sizeAt(want);
    const kind = evenly(state, `T5:${size}`, T5_KINDS[size]);
    const view = window8(state);
    const keys = keysOfView(view);
    const pairs = keys.flatMap((a) =>
      keys.includes(a + size) && colorsOf(a, a + size) === kind ? [[a, a + size]] : [],
    );
    const [a, b] = pickNew(state, pairs, ([x]) => `T5:${x}`);
    // read from either end: the first lit is the lower or the higher, as drawn
    const lit = evenly(state, 'T5:way', [true, false]) ? [a!, b!] : [b!, a!];
    return pitchQuestion(state, 'distance', { type: 'keys', keyboard: lighting(view, lit) }, wordsInOrder(SIZES), want);
  },
};

/** T6: from a common start, two ways (one key and two keys away), "Qual caminho tem um tom?". */
export const T6: Family = {
  id: 'T6',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const tone = evenly(state, 'T6', [true, false]);
    const direction = evenly(state, 'T6:way', ['up', 'down'] as const);
    const view = window8(state);
    const start = startFor(state, view, { distance: 2, direction }, evenly(state, 'T6:color', [false, true]), 'T6');
    const card = (distance: 1 | 2) => wayCard(view, start, moved(start, { distance, direction }));
    const [right, other] = tone ? [card(2), card(1)] : [card(1), card(2)];
    return pitchQuestion(
      state,
      tone ? 'whichMoveTone' : 'whichMoveSemitone',
      undefined,
      placed(state, want, right, [other]),
      want,
    );
  },
};

// ---- T7.7 · distances between altered notes

/** A spelled pair a distance apart, going up, at least one of them altered (M1–M3). */
function alteredPair(state: DrawState, view: KeyboardView, size: 1 | 2): [number, number, PitchPair] {
  const keys = keysOfView(view);
  for (let tries = 0; tries < 100; tries++) {
    const a = pick(
      state.random,
      keys.filter((k) => keys.includes(k + size)),
    );
    const names = pair(spell(state, a), spell(state, a + size));
    if (names.some((p) => p.note.accidental !== 0)) return [a, a + size, names];
  }
  throw new Error('M: no altered pair');
}

/** M1: lit keys with their names (Dó♯–Ré): "Semitom ou tom?". */
export const M1: Family = {
  id: 'M1',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const view = window8(state);
    const [a, b, names] = alteredPair(state, view, sizeAt(want));
    return pitchQuestion(
      state,
      'distance',
      { type: 'keys', keyboard: lighting(view, [a, b]), names },
      wordsInOrder(SIZES),
      want,
    );
  },
};

/** M2: from a lit altered key, given by its name, "Toque um tom mais agudo a partir de Fá♯". */
export const M2: Family = {
  id: 'M2',
  game: 'find',
  draw: ({ state }): FindQuestion => {
    const move = evenly(state, 'M2:move', MOVES);
    const view = window8(state);
    const start = startFor(state, view, move, true, 'M2');
    const from = spell(state, start);
    return findOne(state, view, { type: 'move', ...move, from }, moved(start, move), [start]);
  },
};

/** M3: two cards of keys with their names, one tone and one semitone: "Qual par tem um tom?". */
export const M3: Family = {
  id: 'M3',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const tone = evenly(state, 'M3', [true, false]);
    const view = window8(state);
    const card = (size: 1 | 2) => {
      const [a, b, names] = alteredPair(state, view, size);
      return keysCard(view, a, b, names);
    };
    const [right, other] = tone ? [card(2), card(1)] : [card(1), card(2)];
    return pitchQuestion(
      state,
      tone ? 'whichPairTone' : 'whichPairSemitone',
      undefined,
      placed(state, want, right, [other]),
      want,
    );
  },
};

/** The four classes of T7.7 N2, in the order of their options: mesma altura, semitom, tom, mais de um tom. */
export const CLASSES: readonly DistanceClass[] = ['same', 'semitone', 'tone', 'more'];
const CLASS_WORD: Readonly<Record<DistanceClass, PitchWord>> = {
  same: 'same',
  semitone: 'semitone',
  tone: 'tone',
  more: 'more',
};

/** Lowest and highest key of the pairs in names (Dó4 to Dó6: one written octave and its neighbour). */
const NAMES_LOW = 60;
const NAMES_HIGH = 76;

/**
 * A pair of names of a class, going up (or the same pitch), in the written octave of the Dó central
 * or crossing to the next one: naturals and simple signs; Mi♯, Fá♭, Si♯ and Dó♭ too (T7.4 N2 is done).
 */
export function namesOfClass(state: DrawState, cls: DistanceClass): PitchPair {
  for (let tries = 0; tries < 200; tries++) {
    const size = cls === 'same' ? 0 : cls === 'semitone' ? 1 : cls === 'tone' ? 2 : pick(state.random, [3, 4, 5]);
    const a = NAMES_LOW + Math.floor(state.random() * (NAMES_HIGH - NAMES_LOW - size));
    const first = spell(state, a, evenly(state, 'names:white', [false, false, false, true]));
    const others = simpleSpellings(a + size).filter((p) => !(cls === 'same' && p.note.letter === first.note.letter));
    if (others.length === 0) continue;
    const second = pick(state.random, others);
    // the second never written below the first: the names read from low to high
    if (
      second.octave * 7 + 'CDEFGAB'.indexOf(second.note.letter) <
      first.octave * 7 + 'CDEFGAB'.indexOf(first.note.letter)
    ) {
      continue;
    }
    if (first.octave > 4 || second.octave > 5) continue;
    return pair(first, second);
  }
  throw new Error(`no pair of names of the class ${cls}`);
}

/** M4: two names, "Qual é a distância entre as alturas?" (Mesma altura · Semitom · Tom · Mais de um tom). */
export const M4: Family = {
  id: 'M4',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const cls = CLASSES[want]!;
    const names = pickNew(
      state,
      Array.from({ length: 6 }, () => namesOfClass(state, cls)),
      pairKey,
    );
    return pitchQuestion(
      state,
      'distanceClass',
      { type: 'names', pair: names },
      CLASSES.map((c) => word(CLASS_WORD[c])),
      want,
    );
  },
};

/** M5: four pairs of names with their size written; one is wrong. "Qual cartão está classificado errado?". */
export const M5: Family = {
  id: 'M5',
  game: 'spot',
  options: 4,
  draw: ({ state, want }) => {
    const card = (cls: DistanceClass, claim: DistanceClass): PitchOption => ({
      kind: 'card',
      visual: { type: 'names', pair: namesOfClass(state, cls) },
      claim: { type: 'word', value: CLASS_WORD[claim] },
    });
    const classes = shuffle(state.random, CLASSES);
    const wrongClass = classes[0]!;
    // the wrong card says a neighbouring size (Mi–Fá♯ "semitom": it is a tone)
    const claim = pick(
      state.random,
      CLASSES.filter((c) => Math.abs(CLASSES.indexOf(c) - CLASSES.indexOf(wrongClass)) === 1),
    );
    return spotQuestion(
      state,
      'wrongClass',
      want,
      card(wrongClass, claim),
      classes.slice(1).map((c) => card(c, c)),
    );
  },
};

/** M6: four pairs of names, one of each size: "Qual par tem um semitom?" (or a tone, the same pitch, more). */
export const M6: Family = {
  id: 'M6',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const asked = evenly(state, 'M6', CLASSES);
    const cards = (cls: DistanceClass): PitchOption => ({ kind: 'pair', pair: namesOfClass(state, cls) });
    const ask = {
      same: 'whichPairSame',
      semitone: 'whichPairSemitone',
      tone: 'whichPairTone',
      more: 'whichPairMore',
    } as const;
    const options = placed(state, want, cards(asked), CLASSES.filter((c) => c !== asked).map(cards));
    return pitchQuestion(state, ask[asked], undefined, options, want);
  },
};

/** The size of a pair of names (for the tests and the checks of a round). */
export const classOfPair = (p: PitchPair): DistanceClass => distanceClass(semitonesBetween(...pairNotes(p)));

// ---- T7.8 · chromatic and diatonic semitones

/** A semitone of names of a kind, read from the first to the second (up or down). */
export function semitoneOfKind(state: DrawState, kind: 'chromatic' | 'diatonic'): PitchPair {
  for (let tries = 0; tries < 200; tries++) {
    const low = NAMES_LOW + Math.floor(state.random() * 12);
    const first = spell(state, low);
    const second =
      kind === 'chromatic'
        ? simpleSpellings(low + 1).find((p) => p.note.letter === first.note.letter)
        : spellWithLetter(low + 1, letterAfter(first.note.letter, 1));
    if (!second || isWhiteAltered(second) || semitoneKind(first, second) !== kind) continue;
    return evenly(state, 'C:way', [true, true, false]) ? pair(first, second) : pair(second, first);
  }
  throw new Error(`no ${kind} semitone`);
}

/** C1: a semitone in names or on two staff cards: "Cromático ou diatônico?". */
export const C1: Family = {
  id: 'C1',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const kind = want === 0 ? 'chromatic' : 'diatonic';
    const names = pickNew(
      state,
      Array.from({ length: 6 }, () => semitoneOfKind(state, kind)),
      pairKey,
    );
    const visual =
      evenly(state, 'C1:shown', ['names', 'staff'] as const) === 'names'
        ? ({ type: 'names', pair: names } as const)
        : ({ type: 'staff', clef: 'treble', notes: names.map((p) => written(p)) } as const);
    return pitchQuestion(state, 'semitoneKind', visual, wordsInOrder(['chromatic', 'diatonic']), want);
  },
};

/** C2: four semitones, one of the kind asked for: "Qual destes semitons é cromático?". */
export const C2: Family = {
  id: 'C2',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const chromatic = evenly(state, 'C2', [true, false]);
    const [asked, other] = chromatic ? (['chromatic', 'diatonic'] as const) : (['diatonic', 'chromatic'] as const);
    const card = (kind: 'chromatic' | 'diatonic'): PitchOption => ({ kind: 'pair', pair: semitoneOfKind(state, kind) });
    const options = placed(state, want, card(asked), [card(other), card(other), card(other)]);
    return pitchQuestion(state, chromatic ? 'whichChromatic' : 'whichDiatonic', undefined, options, want);
  },
};

/** C3: four semitones with their kind written; one is wrong. */
export const C3: Family = {
  id: 'C3',
  game: 'spot',
  options: 4,
  draw: ({ state, want }) => {
    const card = (kind: 'chromatic' | 'diatonic', claim: 'chromatic' | 'diatonic'): PitchOption => ({
      kind: 'card',
      visual: { type: 'names', pair: semitoneOfKind(state, kind) },
      claim: { type: 'word', value: claim },
    });
    const kinds = shuffle(state.random, ['chromatic', 'chromatic', 'diatonic', 'diatonic'] as const);
    const wrong = kinds[0]!;
    const flip = wrong === 'chromatic' ? 'diatonic' : 'chromatic';
    return spotQuestion(
      state,
      'wrongClass',
      want,
      card(wrong, flip),
      kinds.slice(1).map((k) => card(k, k)),
    );
  },
};

/** The pitch of a note of a pair (for the tests). */
export const pitchOfName = (p: PitchedNote) => midiOf(p);
