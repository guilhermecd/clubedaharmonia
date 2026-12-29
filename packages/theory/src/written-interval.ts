/**
 * Intervals between two written pitches, up to the octave (T10).
 *
 * The number comes from the names (letters counted, both ends included) and
 * the quality from the semitones: Dó–Ré♯ is an augmented second, Dó–Mi♭ a minor
 * third, although they sound the same distance. The class never carries the
 * direction: Dó4 up to Sol4 and Sol4 down to Dó4 are both perfect fifths.
 */

import { type Quality } from './intervals';
import { type Accidental } from './notes';
import { type PitchedNote, diatonicDistance, diatonicShift, midiOf } from './staff';

/** A classified interval: the number (1 to 8) and the quality. */
export type IntervalClass = {
  readonly number: number;
  readonly quality: Quality;
};

export const INTERVAL_QUALITIES = ['perfect', 'major', 'minor', 'augmented', 'diminished'] as const;

/** Semitones of the perfect or major interval of each number (index 1 to 8). */
const REFERENCE = [0, 0, 2, 4, 5, 7, 9, 11, 12] as const;

/** Whether the number belongs to the perfect family (1, 4, 5, 8). */
export const isPerfectNumber = (number: number): boolean =>
  number === 1 || number === 4 || number === 5 || number === 8;

/** Whether number and quality can go together: there is no "2nd perfect" nor "5th major". */
export function isIntervalClass({ number, quality }: IntervalClass): boolean {
  if (!Number.isInteger(number) || number < 1 || number > 8) return false;
  if (quality === 'augmented') return true;
  // Below the unison there is nothing: a diminished unison does not exist.
  if (quality === 'diminished') return number > 1;
  return isPerfectNumber(number) === (quality === 'perfect');
}

/** Semitones of a class: 3rd minor = 3, 4th augmented = 6, 2nd diminished = 0. */
export function classSemitones({ number, quality }: IntervalClass): number {
  if (!isIntervalClass({ number, quality })) throw new Error(`Not an interval: ${number} ${quality}`);
  const reference = REFERENCE[number]!;
  if (quality === 'perfect' || quality === 'major') return reference;
  if (quality === 'minor') return reference - 1;
  if (quality === 'augmented') return reference + 1;
  return reference - (isPerfectNumber(number) ? 1 : 2);
}

/** The class of a number and a distance; undefined when it needs a doubly altered quality. */
export function classOf(number: number, semitones: number): IntervalClass | undefined {
  return INTERVAL_QUALITIES.map((quality) => ({ number, quality })).find(
    (candidate) => isIntervalClass(candidate) && classSemitones(candidate) === semitones,
  );
}

/**
 * The 26 classes T10 works with: 0 to 12 semitones. The augmented octave (13) is
 * wider than an octave and stays out.
 */
export const SIMPLE_CLASSES: readonly IntervalClass[] = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((number) =>
  (['diminished', 'minor', 'perfect', 'major', 'augmented'] as const)
    .map((quality) => ({ number, quality }))
    .filter((candidate) => isIntervalClass(candidate) && classSemitones(candidate) <= 12),
);

export const sameClass = (a: IntervalClass, b: IntervalClass): boolean =>
  a.number === b.number && a.quality === b.quality;

/** The number of an interval: the letters counted from one note to the other, both included. */
export const intervalNumber = (from: PitchedNote, to: PitchedNote): number => Math.abs(diatonicDistance(from, to)) + 1;

export type IntervalDirection = 'up' | 'down';

/**
 * The direction written on the staff (or by the letters), and the one of the sound
 * for the same letter altered: Dó–Dó♯ goes up. Undefined for a repeated note.
 */
export function writtenDirection(from: PitchedNote, to: PitchedNote): IntervalDirection | undefined {
  const steps = diatonicDistance(from, to) || midiOf(to) - midiOf(from);
  return steps === 0 ? undefined : steps > 0 ? 'up' : 'down';
}

/** Whether the names go one way and the sound the other: Mi♯ up to Fá♭ sounds down. */
export const crosses = (from: PitchedNote, to: PitchedNote): boolean =>
  diatonicDistance(from, to) * (midiOf(to) - midiOf(from)) < 0;

/** The class of two written pitches; undefined when they cross or go beyond the 26 classes. */
export function intervalOf(from: PitchedNote, to: PitchedNote): IntervalClass | undefined {
  if (crosses(from, to)) return undefined;
  const semitones = Math.abs(midiOf(to) - midiOf(from));
  const number = intervalNumber(from, to);
  return semitones > 12 || number > 8 ? undefined : classOf(number, semitones);
}

/**
 * The note that makes the class from the start, in the direction asked. Undefined
 * when it would need a double sharp or a double flat.
 */
export function arrivalOf(
  from: PitchedNote,
  interval: IntervalClass,
  direction: IntervalDirection,
): PitchedNote | undefined {
  const way = direction === 'up' ? 1 : -1;
  const natural = diatonicShift(
    { ...from, note: { letter: from.note.letter, accidental: 0 } },
    way * (interval.number - 1),
  );
  const accidental = midiOf(from) + way * classSemitones(interval) - midiOf(natural);
  if (Math.abs(accidental) > 1) return undefined;
  return { ...natural, note: { letter: natural.note.letter, accidental: accidental as Accidental } };
}

const INVERTED: Record<Quality, Quality> = {
  perfect: 'perfect',
  major: 'minor',
  minor: 'major',
  augmented: 'diminished',
  diminished: 'augmented',
};

/** The inversion of a class: numbers add up to 9 and semitones to 12. */
export const invertClass = ({ number, quality }: IntervalClass): IntervalClass => ({
  number: 9 - number,
  quality: INVERTED[quality],
});
