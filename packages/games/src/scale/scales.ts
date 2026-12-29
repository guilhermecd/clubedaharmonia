/**
 * The major scales the trail plays with (0, 1 and 2 signs of each kind): their tonic, their name,
 * their notes by degree and their register on each clef. The music is in `@clube/theory`.
 */
import {
  belongsToMajor,
  type Clef,
  type Letter,
  MAJOR_STEPS_UP,
  majorScale,
  type Note,
  pitchedNote,
  type PitchedNote,
} from '@clube/theory';
import { nameKey, nameOf } from '../pitch/names';
import type { NoteName } from '../pitch/questions';

/** The five major scales played, by the tonic, in the order of the sheet. */
export const MAJOR_SCALES = ['C', 'G', 'D', 'F', 'Bb'] as const;

export type ScaleId = (typeof MAJOR_SCALES)[number];

/** The tonic of a scale. */
export const tonicOf = (id: ScaleId): Note => ({ letter: id[0] as Letter, accidental: id === 'Bb' ? -1 : 0 });

/** The name of a scale's tonic as shown ("Si♭"). */
export const scaleName = (id: ScaleId): NoteName => nameOf({ note: tonicOf(id), octave: 4 });

/** The scale of a name shown (back from `scaleName`). */
export const scaleOfName = (name: NoteName): ScaleId | undefined =>
  MAJOR_SCALES.find((id) => nameKey(scaleName(id)) === nameKey(name));

/** The lower tonic of each scale on each clef (sheet: "Exemplos sol … fá …"). */
const TONIC_ON: Readonly<Record<Clef, Readonly<Record<ScaleId, PitchedNote>>>> = {
  treble: {
    C: pitchedNote('C', 4),
    G: pitchedNote('G', 4),
    D: pitchedNote('D', 4),
    F: pitchedNote('F', 4),
    Bb: pitchedNote('B', 3, -1),
  },
  bass: {
    C: pitchedNote('C', 3),
    G: pitchedNote('G', 2),
    D: pitchedNote('D', 3),
    F: pitchedNote('F', 2),
    Bb: pitchedNote('B', 2, -1),
  },
};

/** The lower tonic of a scale in the register of a clef (names alone: the treble one). */
export const lowTonic = (id: ScaleId, clef: Clef = 'treble'): PitchedNote => TONIC_ON[clef][id];

/** The eight notes of a scale, going up from the lower tonic or down from the upper one. */
export function scaleRun(id: ScaleId, direction: 'up' | 'down' = 'up', clef: Clef = 'treble'): PitchedNote[] {
  const up = majorScale(lowTonic(id, clef));
  return direction === 'up' ? up : up.reverse();
}

/** The degrees with a sign in each scale (Si♭ maior: its tonic, so its 8, and the Mi♭ of degree 4). */
export const ALTERED_DEGREES: Readonly<Record<ScaleId, readonly number[]>> = {
  C: [],
  G: [7],
  D: [3, 7],
  F: [4],
  Bb: [4, 8],
};

/** True when a spelled name belongs to a scale (by its spelling, never its sound). */
export const inScale = (id: ScaleId, note: Note): boolean => belongsToMajor(tonicOf(id), note);

/** The major scale going up, in semitones from the tonic. */
export const MAJOR_SHAPE: readonly number[] = [
  0,
  ...MAJOR_STEPS_UP.map((_, i) => MAJOR_STEPS_UP.slice(0, i + 1).reduce((a, b) => a + b, 0)),
];
