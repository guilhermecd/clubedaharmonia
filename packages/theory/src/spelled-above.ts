/**
 * A note above another, by its name and its octave, up to a double sharp or a double flat.
 *
 * Shared by the chords, the intervals and the scales of the Laboratório. `transpose` has no octave
 * and throws when a note would need three signs; here that is an answer, not a mistake: the option
 * is unavailable.
 */
import type { Interval } from './intervals';
import type { Accidental } from './notes';
import { type PitchedNote, diatonicShift, midiOf } from './staff';

/** Why something cannot be written: a note of it would need three sharps or three flats. */
export interface TooManySigns {
  readonly code: 'tooManySigns';
}

const isAccidental = (value: number): value is Accidental => Number.isInteger(value) && Math.abs(value) <= 2;

/** The note an interval above, or undefined when its name would need three signs. */
export function spelledAbove(from: PitchedNote, { steps, semitones }: Interval): PitchedNote | undefined {
  const natural = diatonicShift(from, steps);
  const accidental = midiOf(from) + semitones - midiOf(natural);
  return isAccidental(accidental) ? { ...natural, note: { letter: natural.note.letter, accidental } } : undefined;
}
