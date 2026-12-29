/**
 * T7 · Tom e semitom: what the families of every part share (sheet
 * `docs/trilha/T7-tom-e-semitom/FICHA.md`). The music is in `@clube/theory` (`accidentals.ts`).
 *
 * - Keyboards of 8 white keys start on Mi, Fá or Si (no group of black keys cut), 15 when a staff
 *   needs the Dó central as reference; black keys are answers like any other.
 * - Options with an order of their own (semitom → tom; mais grave → mais agudo; mesma altura,
 *   semitom, tom, mais de um tom) keep it: the place of the right one comes from which content is
 *   drawn. Cards without an order (pairs, keyboards, names) are placed where the round planned.
 * - Names are spelled with one sign at most; Mi♯, Fá♭, Si♯ and Dó♭ only where the sheet asks
 *   for them (T7.4 N2 and after).
 */
import {
  type Letter,
  midiOf,
  pitchedNote,
  type PitchedNote,
  type PrintedSign,
  signOfAccidental,
  simpleSpellings,
  type WrittenNote,
} from '@clube/theory';
import type { DrawState } from '../drawing';
import type { FindPrompt, FindQuestion, KeyboardView } from '../keyboard/questions';
import { keysOfView, lighting, viewFrom } from '../keyboard/windows';
import { pianoNote } from '../listen/piano';
import type { Sound, SoundEvent } from '../listen/questions';
import { pick, shuffle } from '../random';
import { isWhiteAltered } from './names';
import { pairNotes, type PitchOption, type PitchPair, type PitchWord } from './questions';

// ---- sound

/** Seconds of each note of a pair (sheet: 550 ms, proposed, to calibrate in V3). */
export const T7_NOTE_SECONDS = 0.55;
/** Seconds of silence between the two notes of a pair (180 ms, proposed). */
export const T7_GAP_SECONDS = 0.18;
/** Seconds of silence between two pairs heard one after the other (450 ms, proposed: `betweenPairsMsProposed`). */
export const T7_BETWEEN_PAIRS_SECONDS = 0.45;

/** A piano note of T7, at the reference level (0 dB): every note the same length and level. */
const pianoTone = (midi: number, at: number): SoundEvent => pianoNote(midi, at, T7_NOTE_SECONDS);

/** Two piano notes one after the other, the same length and level: never together, never a glide. */
export const pairSound = (a: number, b: number): Sound => ({
  events: [pianoTone(a, 0), pianoTone(b, T7_NOTE_SECONDS + T7_GAP_SECONDS)],
});

/** Notes one after the other at the pace of a pair (the cards of T7.10 and the sound after a path). */
export const pathSound = (keys: readonly number[]): Sound => ({
  events: keys.map((k, i) => pianoTone(k, i * (T7_NOTE_SECONDS + T7_GAP_SECONDS))),
});

// ---- keyboards

/** First white keys of the keyboards of 8 (Mi, Fá or Si: every group of black keys whole). */
const STARTS_8: readonly PitchedNote[] = ['E3', 'F3', 'B3', 'E4', 'F4'].map((n) =>
  pitchedNote(n[0] as Letter, Number(n[1])),
);

/** A keyboard of 8 white keys, without names, in a register that varies within the round. */
export function window8(state: DrawState, fits: (keys: readonly number[]) => boolean = () => true): KeyboardView {
  const starts = shuffle(state.random, STARTS_8).filter((first) => fits(keysOfView(viewFrom(first, 8))));
  if (starts.length === 0) throw new Error('no keyboard of 8 keeps the keys asked for');
  // not the same keyboard as the last question
  const first = starts.find((s) => midiOf(s) !== state.lastFirst) ?? starts[0]!;
  state.lastFirst = midiOf(first);
  return viewFrom(first, 8);
}

/** True when some keyboard of 8 holds every key given. */
export const hasWindow = (keys: readonly number[]): boolean =>
  STARTS_8.some((first) => {
    const onIt = keysOfView(viewFrom(first, 8));
    return keys.every((k) => onIt.includes(k));
  });

/** A question of Ache no instrumento of T7: one tap, black keys are answers, the pitch counts. */
export function findOne(
  state: DrawState,
  view: KeyboardView,
  prompt: FindPrompt,
  target: number,
  lit: readonly number[] = [],
): FindQuestion {
  if (!keysOfView(view).includes(target)) throw new Error('the key asked for is not on the keyboard');
  return { kind: 'find', index: state.index, keyboard: lighting(view, lit), prompt, taps: 1, targets: [target] };
}

// ---- names

export const BLACK_SHARPS: readonly Letter[] = ['C', 'D', 'F', 'G', 'A'];
export const BLACK_FLATS: readonly Letter[] = ['D', 'E', 'G', 'A', 'B'];
/** The four simple spellings on white keys (T7.4 N2): Mi♯, Fá♭, Si♯, Dó♭. */
export const WHITE_ALTERED: readonly PitchedNote[] = [
  pitchedNote('E', 4, 1),
  pitchedNote('F', 4, -1),
  pitchedNote('B', 4, 1),
  pitchedNote('C', 5, -1),
];
export const spelledKey = (p: PitchedNote) => `${p.note.letter}${p.note.accidental}@${p.octave}`;

/**
 * A spelling of a key: one sign at most; Mi♯, Fá♭, Si♯ and Dó♭ only when allowed. With several,
 * one drawn.
 */
export function spell(state: DrawState, midi: number, whiteAltered = false): PitchedNote {
  const spellings = simpleSpellings(midi).filter((p) => whiteAltered || !isWhiteAltered(p));
  return pick(state.random, spellings);
}

/** The written note of a staff card (no time, no bar: one note alone). */
export const written = (p: PitchedNote, sign: PrintedSign = signOfAccidental(p.note.accidental)): WrittenNote => ({
  letter: p.note.letter,
  octave: p.octave,
  sign,
});

// ---- questions

export const word = (value: PitchWord): PitchOption => ({ kind: 'word', value });

/** Two words in their own order; the right one is the one at `want` (the content follows the place). */
export const wordsInOrder = (words: readonly [PitchWord, PitchWord]): PitchOption[] => words.map(word);

/** The key of a pair, to keep the pairs of a question (and of a round) different. */
export const pairKey = (p: PitchPair) => pairNotes(p).map(spelledKey).join('-');
