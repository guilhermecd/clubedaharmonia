/**
 * Circle of fifths, key signatures and keys.
 */

import { degree, transpose } from './intervals';
import { type Note, parseNote } from './notes';

export interface MajorKey {
  readonly tonic: Note;
  /** Positive = sharps, negative = flats. */
  readonly accidentals: number;
}

/** Major keys in circle order, from 7 flats to 7 sharps. */
export const MAJOR_KEYS: readonly MajorKey[] = [
  ['Cb', -7],
  ['Gb', -6],
  ['Db', -5],
  ['Ab', -4],
  ['Eb', -3],
  ['Bb', -2],
  ['F', -1],
  ['C', 0],
  ['G', 1],
  ['D', 2],
  ['A', 3],
  ['E', 4],
  ['B', 5],
  ['F#', 6],
  ['C#', 7],
].map(([tonic, accidentals]) => ({ tonic: parseNote(tonic as string), accidentals: accidentals as number }));

const SHARPS_ORDER = ['F#', 'C#', 'G#', 'D#', 'A#', 'E#', 'B#'];
const FLATS_ORDER = ['Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb', 'Fb'];

/** Altered notes of the key signature, in the order they appear on the staff. */
export function keySignature(accidentals: number): readonly Note[] {
  const order = accidentals >= 0 ? SHARPS_ORDER : FLATS_ORDER;
  return order.slice(0, Math.abs(accidentals)).map(parseNote);
}

/**
 * Major keys with up to this many accidentals in the key signature.
 * Backs the "allowed keys" setting: keysUpTo(2) = B♭ F C G D.
 */
export function keysUpTo(maxAccidentals: number): readonly MajorKey[] {
  return MAJOR_KEYS.filter((key) => Math.abs(key.accidentals) <= maxAccidentals);
}

/** Next note in the circle of fifths (up a perfect fifth): C → G → D... */
export function nextFifth(n: Note): Note {
  return transpose(n, degree('5'));
}

/** Next note in the circle of fourths (up a perfect fourth): C → F → B♭... */
export function nextFourth(n: Note): Note {
  return transpose(n, degree('4'));
}

/** Sequence of notes around the circle, starting from a note. */
export function walkCircle(start: Note, count: number, direction: 'fifths' | 'fourths' = 'fifths'): readonly Note[] {
  const step = direction === 'fifths' ? nextFifth : nextFourth;
  const notes: Note[] = [start];
  for (let i = 1; i < count; i++) notes.push(step(notes[i - 1]!));
  return notes;
}
