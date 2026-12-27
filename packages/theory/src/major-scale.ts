/**
 * Escala maior (T8): the major scale as a run of pitches, its steps, its degrees and what belongs
 * to it (sheet `docs/trilha/T8-escala-maior/FICHA.md`).
 *
 * The spelling comes from the degrees (`buildScale`): seven letters in a row, each once, so Ré
 * maior has Fá♯ and Dó♯, never Sol♭ or Ré♭. Pitch (`midiOf`) and spelling stay apart: a degree and
 * belonging are read from the name (`sameNote`), never from the sound; the steps are read from
 * the sound (semitones). The 8th note of a run is the tonic again, an octave away: a position, not
 * a new degree.
 */
import { type Note, letterIndex, sameNote } from './notes';
import { buildScale } from './scales';
import { type PitchedNote, midiOf, pitchedNote } from './staff';

/** Semitones of each step of a major scale going up: T–T–ST–T–T–T–ST. */
export const MAJOR_STEPS_UP = [2, 2, 1, 2, 2, 2, 1] as const;
/** Going down from the upper tonic, the same steps reversed: ST–T–T–T–ST–T–T. */
export const MAJOR_STEPS_DOWN = [1, 2, 2, 2, 1, 2, 2] as const;

export type ScaleDirection = 'up' | 'down';

/** The steps of a major scale in a direction (semitones, always positive). */
export const majorSteps = (direction: ScaleDirection): readonly number[] =>
  direction === 'up' ? MAJOR_STEPS_UP : MAJOR_STEPS_DOWN;

/** The seven names of the major scale of a tonic, from the tonic (degrees 1 to 7). */
export function majorScaleNotes(tonic: Note): Note[] {
  return buildScale(tonic, 'major').map((n) => n.note);
}

/**
 * The eight notes of a major scale from a tonic with its octave: going up, from the tonic to its
 * octave above; going down, from the tonic given (the upper one) to its octave below. The octave of
 * each note follows its letter, so Si3 is followed by Dó4 and Dó♯5 by Ré5.
 */
export function majorScale(tonic: PitchedNote, direction: ScaleDirection = 'up'): PitchedNote[] {
  const low = direction === 'up' ? tonic : pitchedNote(tonic.note.letter, tonic.octave - 1, tonic.note.accidental);
  const names = majorScaleNotes(low.note);
  const start = letterIndex(low.note.letter);
  // seven letters in a row from the tonic's: the octave turns at each Dó
  const up = [...names, low.note].map((n, i) =>
    pitchedNote(n.letter, low.octave + Math.floor((start + i) / 7), n.accidental),
  );
  return direction === 'up' ? up : up.reverse();
}

/** The semitones between each note and the next (positive going up). */
export const stepsOf = (run: readonly PitchedNote[]): number[] =>
  run.slice(1).map((p, i) => midiOf(p) - midiOf(run[i]!));

/** True when a run of eight pitches has the steps of a major scale, going up or down. */
export function isMajorRun(run: readonly PitchedNote[]): boolean {
  const steps = stepsOf(run);
  const up = steps.every((s, i) => s === MAJOR_STEPS_UP[i]);
  const down = steps.every((s, i) => -s === MAJOR_STEPS_DOWN[i]);
  return run.length === 8 && (up || down);
}

/**
 * The degree (1 to 7) of a name in the major scale of a tonic, by its spelling; undefined when the
 * name is not in the scale (Sol♭ is not a degree of Ré maior, even if it sounds as Fá♯). The upper
 * tonic is degree 1 again.
 */
export function majorDegreeOf(tonic: Note, name: Note): number | undefined {
  const index = majorScaleNotes(tonic).findIndex((n) => sameNote(n, name));
  return index < 0 ? undefined : index + 1;
}

/** The name of a degree (1 to 7; 8 is the tonic again) of the major scale of a tonic. */
export function majorDegreeNote(tonic: Note, degree: number): Note {
  if (!Number.isInteger(degree) || degree < 1 || degree > 8) throw new Error(`no degree ${degree}`);
  return majorScaleNotes(tonic)[(degree - 1) % 7]!;
}

/** True when a name belongs to the major scale of a tonic, by its spelling (not by its sound). */
export const belongsToMajor = (tonic: Note, name: Note): boolean => majorDegreeOf(tonic, name) !== undefined;
