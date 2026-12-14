/**
 * Stage T2 · Notas no teclado (sheet `docs/trilha/T2-notas-no-teclado.md`): how each part and
 * level draws its questions. Ache no instrumento (T2.1, T2.2, T2.3, T2.6) and Relâmpago without
 * a staff (T2.4 a lit key, T2.5 only text). T2.7 (Ouça e responda) comes with the listen game.
 *
 * Rules from the sheet:
 * - names only Dó … Si; black keys have no name (sharps and flats wait for T9);
 * - the same note at most 2 times in a row;
 * - the 4 Relâmpago options are always neighbours of the right one, at a random place;
 * - T2.2 level 2 and T2.4 level 3: the keyboard starts somewhere else at every question.
 */

import {
  LETTERS,
  type Letter,
  groupKeys,
  midiOf,
  nextLetter,
  pitchedNote,
  diatonicIndex,
  diatonicShift,
  parsePitchedNote,
} from '@clube/theory';
import { type Random, pick, randomInt } from '../random';
import type { FindPrompt, FindQuestion, KeyboardView, NameQuestion, NameStimulus } from './questions';

/** State kept while a round is drawn, so questions do not repeat too much. */
export interface DrawState {
  readonly random: Random;
  /** Position of the question being drawn, from 0. */
  index: number;
  /** What the last questions asked (a note, a group...), most recent last. */
  readonly recent: string[];
  /** First key of the last shifted keyboard. */
  lastFirst?: number;
}

/** Draws one question of a part at a level. */
export type QuestionDrawer = ((state: DrawState) => FindQuestion | NameQuestion) & {
  /** Set when every question asks the same note (T2.2 is all about the Dó). */
  fixedNote?: Letter;
};

/** Questions 1 to 5 of T2.3 levels 1 and 2 show the names on the keys; from the 6th on they go. */
export const LABELED_QUESTIONS = 5;

const C4 = parsePitchedNote('C4');
const ONE_OCTAVE: KeyboardView = { first: C4, whiteKeys: 7, labels: false, lit: [] };

/** Picks an item whose key was not drawn in each of the last 2 questions. */
function pickVaried<T>(state: DrawState, items: readonly T[], key: (item: T) => string): T {
  const [a, b] = state.recent.slice(-2);
  const allowed = a !== undefined && a === b ? items.filter((item) => key(item) !== a) : items;
  const item = pick(state.random, allowed.length > 0 ? allowed : items);
  state.recent.push(key(item));
  return item;
}

/** A first white key between `low` and `high`, different from the last one. */
function shiftedFirst(state: DrawState, low: string, high: string) {
  const from = parsePitchedNote(low);
  const count = diatonicIndex(parsePitchedNote(high)) - diatonicIndex(from) + 1;
  const options = Array.from({ length: count }, (_, i) => diatonicShift(from, i)).filter(
    (n) => midiOf(n) !== state.lastFirst,
  );
  const first = pick(state.random, options);
  state.lastFirst = midiOf(first);
  return first;
}

/** MIDI number of a natural note in an octave. */
const keyOf = (letter: Letter, octave: number) => midiOf(pitchedNote(letter, octave));

function find(state: DrawState, keyboard: KeyboardView, prompt: FindPrompt, targets: number[]): FindQuestion {
  return {
    kind: 'find',
    index: state.index,
    keyboard,
    prompt,
    taps: prompt.type === 'allNotes' ? targets.length : 1,
    targets,
  };
}

/** 4 names in circle order with the right one at a random place: Ré · Mi · Fá · Sol. */
export function neighbourOptions(random: Random, right: Letter): { options: Letter[]; correctIndex: number } {
  const correctIndex = randomInt(random, 4);
  const options = Array.from({ length: 4 }, (_, i) => nextLetter(right, i - correctIndex));
  return { options, correctIndex };
}

function name(state: DrawState, stimulus: NameStimulus, right: Letter): NameQuestion {
  return { kind: 'name', index: state.index, stimulus, ...neighbourOptions(state.random, right) };
}

// ---- T2.1 Teclas brancas e pretas

const t21Groups: QuestionDrawer = (state) => {
  const size = pickVaried(state, [2, 3] as const, String);
  return find(state, ONE_OCTAVE, { type: 'group', size }, groupKeys({ size, octave: 4 }));
};

/** The white key next to each group: left of 2 = Dó, right of 2 = Mi, left of 3 = Fá, right of 3 = Si. */
const NEIGHBOR_KEYS: Record<string, Letter> = { left2: 'C', right2: 'E', left3: 'F', right3: 'B' };

const t21Neighbors: QuestionDrawer = (state) => {
  const id = pickVaried(state, Object.keys(NEIGHBOR_KEYS), (k) => k);
  const side = id.startsWith('left') ? 'left' : 'right';
  const size = id.endsWith('2') ? 2 : 3;
  return find(state, ONE_OCTAVE, { type: 'neighbor', side, size }, [keyOf(NEIGHBOR_KEYS[id]!, 4)]);
};

// ---- T2.2 Ache o Dó

const t22OneOctave: QuestionDrawer = (state) => {
  state.recent.push('C');
  return find(state, ONE_OCTAVE, { type: 'note', letter: 'C' }, [keyOf('C', 4)]);
};

/** The keyboard starts on another key at each question (Ré3 to Si3), so "the first key" is not the Dó. */
const t22Shifted: QuestionDrawer = (state) => {
  state.recent.push('C');
  const first = shiftedFirst(state, 'D3', 'B3');
  return find(state, { ...ONE_OCTAVE, first }, { type: 'note', letter: 'C' }, [keyOf('C', 4)]);
};

/** Two octaves: every Dó (always two of them), from a start that moves. */
const t22AllCs: QuestionDrawer = (state) => {
  state.recent.push('C');
  const first = shiftedFirst(state, 'C3', 'B3');
  const keyboard: KeyboardView = { first, whiteKeys: 14, labels: false, lit: [] };
  const lowC = first.note.letter === 'C' ? first.octave : first.octave + 1;
  return find(state, keyboard, { type: 'allNotes', letter: 'C' }, [keyOf('C', lowC), keyOf('C', lowC + 1)]);
};

// ---- T2.3 Toque a nota

function touchNote(letters: readonly Letter[], withLabels: boolean): QuestionDrawer {
  return (state) => {
    const letter = pickVaried(state, letters, (l) => l);
    const labels = withLabels && state.index < LABELED_QUESTIONS;
    return find(state, { ...ONE_OCTAVE, labels }, { type: 'note', letter }, [keyOf(letter, 4)]);
  };
}

const AROUND_2: readonly Letter[] = ['C', 'D', 'E'];
const AROUND_3: readonly Letter[] = ['F', 'G', 'A', 'B'];

// ---- T2.4 Que nota é esta? (a lit key)

function litKey(letters: readonly Letter[]): QuestionDrawer {
  return (state) => {
    const letter = pickVaried(state, letters, (l) => l);
    const keyboard: KeyboardView = { ...ONE_OCTAVE, lit: [keyOf(letter, 4)] };
    return name(state, { type: 'key', keyboard }, letter);
  };
}

/** All 7, on one octave that starts somewhere else at each question. */
const t24Shifted: QuestionDrawer = (state) => {
  const first = shiftedFirst(state, 'D3', 'G4');
  const whites = Array.from({ length: 7 }, (_, i) => diatonicShift(first, i));
  const lit = pickVaried(state, whites, (n) => n.note.letter);
  const keyboard: KeyboardView = { ...ONE_OCTAVE, first, lit: [midiOf(lit)] };
  return name(state, { type: 'key', keyboard }, lit.note.letter);
};

// ---- T2.5 Antes e depois (only text)

/** Level 1: only "depois", never past Si. */
const t25After: QuestionDrawer = (state) => {
  const letter = pickVaried(state, LETTERS.slice(0, 6), (l) => nextLetter(l));
  return name(state, { type: 'after', letter }, nextLetter(letter));
};

/** Level 2: "antes" and "depois", going round: after Si comes Dó, before Dó comes Si. */
const t25BeforeAfter: QuestionDrawer = (state) => {
  const type = pick(state.random, ['after', 'before'] as const);
  const step = type === 'after' ? 1 : -1;
  const letter = pickVaried(state, LETTERS, (l) => nextLetter(l, step));
  return name(state, { type, letter }, nextLetter(letter, step));
};

/** Level 3: 4 names going up or down with one missing inside: "Dó, Ré, __, Fá". */
const t25Gap: QuestionDrawer = (state) => {
  const step = pick(state.random, [1, -1] as const);
  const gap = 1 + randomInt(state.random, 2);
  const start = pickVaried(state, LETTERS, (l) => nextLetter(l, gap * step));
  const run = Array.from({ length: 4 }, (_, i) => nextLetter(start, i * step));
  const sequence = run.map((letter, i) => (i === gap ? null : letter));
  return name(state, { type: 'gap', sequence }, run[gap]!);
};

// ---- T2.6 Os nomes se repetem (two octaves)

function otherOctave(letters: readonly Letter[]): QuestionDrawer {
  return (state) => {
    const letter = pickVaried(state, letters, (l) => l);
    const direction = pick(state.random, ['up', 'down'] as const);
    const low = keyOf(letter, 4);
    const high = keyOf(letter, 5);
    const keyboard: KeyboardView = { first: C4, whiteKeys: 14, labels: false, lit: [direction === 'up' ? low : high] };
    return find(state, keyboard, { type: 'octave', letter, direction }, [direction === 'up' ? high : low]);
  };
}

for (const drawer of [t22OneOctave, t22Shifted, t22AllCs]) drawer.fixedNote = 'C';

/** Each part of T2 and its levels (level 1 first). */
export const T2_DRAWERS: Readonly<Record<string, readonly QuestionDrawer[]>> = {
  'T2.1': [t21Groups, t21Neighbors],
  'T2.2': [t22OneOctave, t22Shifted, t22AllCs],
  'T2.3': [touchNote(AROUND_2, true), touchNote(AROUND_3, true), touchNote(LETTERS, false)],
  'T2.4': [litKey(AROUND_2), litKey(AROUND_3), t24Shifted],
  'T2.5': [t25After, t25BeforeAfter, t25Gap],
  'T2.6': [otherOctave(['C', 'G']), otherOctave(LETTERS)],
};

/**
 * T2.8 Revisão: questions of T2.2, T2.3, T2.4 and T2.5 mixed (T2.7 joins with the listen game).
 * Level 1 draws from their levels 1 and 2; level 2 from their last levels.
 */
export const T2_REVIEW_DRAWERS: readonly (readonly QuestionDrawer[])[] = [
  ['T2.2', 'T2.3', 'T2.4', 'T2.5'].flatMap((id) => T2_DRAWERS[id]!.slice(0, 2)),
  ['T2.2', 'T2.3', 'T2.4', 'T2.5'].map((id) => T2_DRAWERS[id]!.at(-1)!),
];
