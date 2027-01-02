/**
 * The 42 intervals of the Laboratório, from the unison to the 15th, always going up.
 *
 * `written-interval.ts` is the one of T10: up to the octave, and never a double sharp or flat. It stays
 * as it is; here the compound intervals and the double signs come in.
 */
import type { Quality } from './intervals';
import { type TooManySigns, spelledAbove } from './spelled-above';
import type { PitchedNote } from './staff';

export interface WideInterval {
  /** Names counted, both ends included: 1 to 15. */
  readonly number: number;
  readonly quality: Quality;
  readonly semitones: number;
}

const row = (number: number, quality: Quality, semitones: number): WideInterval => ({ number, quality, semitones });

/** By number, then from the narrowest. */
export const WIDE_INTERVALS: readonly WideInterval[] = [
  row(1, 'perfect', 0),
  row(1, 'augmented', 1),
  row(2, 'diminished', 0),
  row(2, 'minor', 1),
  row(2, 'major', 2),
  row(2, 'augmented', 3),
  row(3, 'diminished', 2),
  row(3, 'minor', 3),
  row(3, 'major', 4),
  row(3, 'augmented', 5),
  row(4, 'diminished', 4),
  row(4, 'perfect', 5),
  row(4, 'augmented', 6),
  row(5, 'diminished', 6),
  row(5, 'perfect', 7),
  row(5, 'augmented', 8),
  row(6, 'diminished', 7),
  row(6, 'minor', 8),
  row(6, 'major', 9),
  row(6, 'augmented', 10),
  row(7, 'diminished', 9),
  row(7, 'minor', 10),
  row(7, 'major', 11),
  row(7, 'augmented', 12),
  row(8, 'diminished', 11),
  row(8, 'perfect', 12),
  row(8, 'augmented', 13),
  row(9, 'minor', 13),
  row(9, 'major', 14),
  row(9, 'augmented', 15),
  row(10, 'minor', 15),
  row(10, 'major', 16),
  row(11, 'perfect', 17),
  row(11, 'augmented', 18),
  row(12, 'diminished', 18),
  row(12, 'perfect', 19),
  row(12, 'augmented', 20),
  row(13, 'minor', 20),
  row(13, 'major', 21),
  row(14, 'minor', 22),
  row(14, 'major', 23),
  row(15, 'perfect', 24),
];

/** The note of arrival, or undefined when its name would need three signs. */
export const wideArrival = (from: PitchedNote, { number, semitones }: WideInterval): PitchedNote | undefined =>
  spelledAbove(from, { steps: number - 1, semitones });

/** Why an interval cannot be written from a note; undefined when it can. */
export const unavailableInterval = (from: PitchedNote, interval: WideInterval): TooManySigns | undefined =>
  wideArrival(from, interval) ? undefined : { code: 'tooManySigns' };
