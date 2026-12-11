/**
 * Scales and modes, built from degrees (the spelling comes out right by itself).
 */

import { degree, transpose } from './intervals';
import type { Note } from './notes';

export type ScaleType =
  | 'major'
  | 'naturalMinor'
  | 'harmonicMinor'
  | 'melodicMinor'
  | 'ionian'
  | 'dorian'
  | 'phrygian'
  | 'lydian'
  | 'mixolydian'
  | 'aeolian'
  | 'locrian';

export const SCALES: Readonly<Record<ScaleType, readonly string[]>> = {
  major: ['1', '2', '3', '4', '5', '6', '7'],
  naturalMinor: ['1', '2', 'b3', '4', '5', 'b6', 'b7'],
  harmonicMinor: ['1', '2', 'b3', '4', '5', 'b6', '7'],
  melodicMinor: ['1', '2', 'b3', '4', '5', '6', '7'],
  ionian: ['1', '2', '3', '4', '5', '6', '7'],
  dorian: ['1', '2', 'b3', '4', '5', '6', 'b7'],
  phrygian: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'],
  lydian: ['1', '2', '3', '#4', '5', '6', '7'],
  mixolydian: ['1', '2', '3', '4', '5', '6', 'b7'],
  aeolian: ['1', '2', 'b3', '4', '5', 'b6', 'b7'],
  locrian: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'],
};

export interface ScaleNote {
  readonly note: Note;
  readonly degree: string;
}

/** Builds the scale: buildScale(Eb, 'major') = Eb F G Ab Bb C D. */
export function buildScale(tonic: Note, type: ScaleType): readonly ScaleNote[] {
  return SCALES[type].map((d) => ({ note: transpose(tonic, degree(d)), degree: d }));
}
