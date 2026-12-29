/**
 * Notes written under a key signature: the staff that shows them, the pitch each sounds, the places a
 * clef has for them and the keyboard to play them. What any stage that writes under a key signature
 * needs; the music is in `@clube/theory` (`key-signature.ts`).
 */
import {
  type Clef,
  type KeySignSymbol,
  midiOf,
  type Note,
  noteAtStep,
  type PitchedNote,
  type PrintedSign,
  resolveBars,
  writableAndPlayable,
  type WrittenNote,
} from '@clube/theory';
import type { DrawState } from '../drawing';
import type { KeyboardView } from '../keyboard/questions';
import { windowAround } from '../keyboard/windows';
import type { ScaleId } from '../scale/scales';
import type { KeyStaff } from './questions';
import { signsOf } from './signatures';

/** The written note of a place on a clef (a step above the bottom line), with a sign. */
export const writtenAt = (step: number, clef: Clef, sign: PrintedSign = 'none'): WrittenNote => {
  const place = noteAtStep(step, clef);
  return { letter: place.note.letter, octave: place.octave, sign };
};

/**
 * The pitch each isolated note sounds under a key signature: each is an attack of its own, read with
 * its printed sign or else the key signature (no bar holds a sign from one to the next).
 */
export const soundsOfIsolated = (notes: readonly WrittenNote[], key: readonly Note[]): PitchedNote[] =>
  notes.map((n) => resolveBars([[n]], key)[0]!);

/** The pitch one isolated note sounds under a key signature. */
export const soundOfNote = (note: WrittenNote, key: readonly Note[]): PitchedNote => soundsOfIsolated([note], key)[0]!;

/** True when every note can be written on the clef and played (sheet: Dó♭2 and Dó♯6 refused). */
export const allPlayable = (notes: readonly PitchedNote[], clef: Clef): boolean =>
  notes.every((n) => writableAndPlayable(n, clef));

/** A staff: the clef, the key signature drawn by the convention, and isolated notes. */
export const keyStaff = (
  clef: Clef,
  key: ScaleId | readonly KeySignSymbol[],
  notes: readonly WrittenNote[] = [],
  more: Partial<Omit<KeyStaff, 'clef' | 'signs' | 'notes'>> = {},
): KeyStaff => ({ clef, signs: typeof key === 'string' ? signsOf(key, clef) : key, notes, ...more });

/** The written places a note may take on a clef (inside the staff and one ledger line). */
export const placesOn = (clef: Clef): number[] => {
  const out: number[] = [];
  for (let step = -2; step <= 10; step++) {
    if (writableAndPlayable(noteAtStep(step, clef), clef)) out.push(step);
  }
  return out;
};

/**
 * A keyboard holding the keys asked for and the same pitch classes one octave away (so a key in
 * another octave can be tapped and graded ~), with the Dó central marked when it is on it, or the
 * map of the whole keyboard when it is not.
 */
export function keyboardFor(state: DrawState, keys: readonly number[]): KeyboardView {
  const around = keys.flatMap((k) => [k, k + 12 <= 84 ? k + 12 : k - 12]).filter((k) => k >= 36 && k <= 84);
  for (const set of [around, keys]) {
    try {
      const view = windowAround(state, set);
      const last = midiOf(view.first) + 30;
      const holdsC4 = midiOf(view.first) <= 60 && last >= 60;
      return holdsC4 ? { ...view, reference: 60 } : { ...view, minimap: true };
    } catch {
      // too wide for one keyboard: the keys alone
    }
  }
  throw new Error(`no keyboard holds ${keys.join(',')}`);
}
