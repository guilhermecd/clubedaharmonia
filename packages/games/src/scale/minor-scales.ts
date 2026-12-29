/**
 * The minor scales the trail plays with: their tonic, their name, their notes in each form and their
 * register on each clef. The music is in `@clube/theory` (`minor-scale.ts`).
 */
import {
  type Clef,
  midiOf,
  type MinorForm,
  type Note,
  pitchedNote,
  type PitchedNote,
  relativeMajorOf,
  sameNote,
  type ScaleMode,
  scaleOfMode,
} from '@clube/theory';
import { nameKey, nameOf } from '../pitch/names';
import type { NoteName } from '../pitch/questions';
import { MAJOR_SCALES, type ScaleId, tonicOf } from './scales';

/** The five minor scales played, by the tonic, in the order of the sheet. */
export const MINOR_SCALES = ['A', 'E', 'B', 'D', 'G'] as const;
export type MinorId = (typeof MINOR_SCALES)[number];

/** The tonic of a minor scale. */
export const minorTonic = (id: MinorId): Note => ({ letter: id, accidental: 0 });

/** The name of its tonic as shown. */
export const minorName = (id: MinorId): NoteName => nameOf({ note: minorTonic(id), octave: 4 });

/** The minor scale of a tonic shown (back from `minorName`). */
export const minorOfName = (name: NoteName): MinorId | undefined =>
  MINOR_SCALES.find((id) => nameKey(minorName(id)) === nameKey(name));

/** The relative major of a minor scale: the one with its key signature. */
export const relativeOf = (id: MinorId): ScaleId =>
  MAJOR_SCALES.find((major) => sameNote(tonicOf(major), relativeMajorOf(minorTonic(id))))!;

/** The octave of the lower tonic of each scale on each clef (sheet, `ancoras`). */
const TONIC_OCTAVE: Readonly<Record<Clef, Readonly<Record<MinorId, number>>>> = {
  treble: { A: 3, E: 4, B: 3, D: 4, G: 4 },
  bass: { A: 2, E: 3, B: 2, D: 3, G: 2 },
};

/** The lower tonic of a scale in the register of a clef (names alone: the treble one). */
export const lowMinorTonic = (id: MinorId, clef: Clef = 'treble'): PitchedNote =>
  pitchedNote(id, TONIC_OCTAVE[clef][id]);

/** The eight notes of a scale on a minor scale's tonic, in any mode, from the lower tonic up or the upper one down. */
export function runOn(
  id: MinorId,
  mode: ScaleMode,
  direction: 'up' | 'down' = 'up',
  clef: Clef = 'treble',
): PitchedNote[] {
  const low = lowMinorTonic(id, clef);
  return scaleOfMode(direction === 'up' ? low : { ...low, octave: low.octave + 1 }, mode, direction);
}

/** The degrees 5 to 8 of a form going up, or 8 to 5 going down: where the three forms differ. */
export const upperStretch = (id: MinorId, form: MinorForm, direction: 'up' | 'down' = 'up', clef: Clef = 'treble') =>
  direction === 'up' ? runOn(id, form, 'up', clef).slice(4) : runOn(id, form, 'down', clef).slice(0, 4);

/** Semitones above the lower tonic of each note of a mode, in the order of a direction. */
export const shapeOf = (mode: ScaleMode, direction: 'up' | 'down' = 'up'): number[] => {
  const run = runOn('A', mode, direction).map(midiOf);
  const low = Math.min(...run);
  return run.map((k) => k - low);
};
