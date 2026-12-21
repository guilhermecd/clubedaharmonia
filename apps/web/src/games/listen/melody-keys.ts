import type { KeyboardView } from '@clube/games';
import { type PitchedNote, midiOf, parsePitchedNote, pitchedNote, whiteKeyNote } from '@clube/theory';

const LOW_COMMON = midiOf(parsePitchedNote('A3'));
const HIGH_COMMON = midiOf(parsePitchedNote('E4'));

/** Lá3–Mi4: the notes the two clefs both show near their staff. */
export const inBothClefs = (note: PitchedNote) => midiOf(note) >= LOW_COMMON && midiOf(note) <= HIGH_COMMON;

/**
 * T2 v2.0 (T2.7): the keys of a melody after the answer, with their names: from the Dó of its
 * lowest octave, at least 8 white keys, up to its highest key.
 */
export function melodyView(keys: readonly number[]): KeyboardView {
  const octave = Math.floor(Math.min(...keys) / 12) - 1;
  const first = pitchedNote('C', octave);
  const whites = (k: number) => (Math.floor(k / 12) - 1 - octave) * 7 + 'CDEFGAB'.indexOf(whiteKeyNote(k)!.note.letter);
  return { first, whiteKeys: Math.max(8, whites(Math.max(...keys)) + 1), labels: true, lit: [] };
}
