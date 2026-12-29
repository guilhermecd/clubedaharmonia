/**
 * Escalas menores (T11): the three forms studied, their steps, their degrees and their relation to
 * the major scales (sheet `docs/trilha/T11-escalas-menores/FICHA.md`, "Regras musicais").
 *
 * - The spelling comes from the degrees (`buildScale`), seven letters in a row: Ré menor harmônica
 *   has Dó♯, never Ré♭. The raised 6 and 7 are a semitone above the natural ones: a ♯ or a ♮.
 * - The classical melodic scale raises 6 and 7 going up and is the natural one going down.
 * - The key signature of the three forms is the one of the natural (the relative major's); the
 *   raised degrees are signs of the notes, never of the key signature.
 */
import { degree, transpose } from './intervals';
import { keySignatureOf } from './key-signature';
import { majorScaleNotes, type ScaleDirection } from './major-scale';
import { type Note, letterIndex, sameNote } from './notes';
import { buildScale } from './scales';
import { type PitchedNote, pitchedNote } from './staff';

/** The three forms of a minor scale (`melodic`: the classical one). */
export const MINOR_FORMS = ['natural', 'harmonic', 'melodic'] as const;
export type MinorForm = (typeof MINOR_FORMS)[number];

/** What a scale is called: major, minor with no form told, or one of the minor forms. */
export const SCALE_MODES = ['major', 'minor', ...MINOR_FORMS] as const;
export type ScaleMode = (typeof SCALE_MODES)[number];

/** Semitones of each step going up. */
const STEPS_UP: Readonly<Record<MinorForm, readonly number[]>> = {
  natural: [2, 1, 2, 2, 1, 2, 2],
  harmonic: [2, 1, 2, 2, 1, 3, 1],
  melodic: [2, 1, 2, 2, 2, 2, 1],
};

const BUILT = { natural: 'naturalMinor', harmonic: 'harmonicMinor', melodic: 'melodicMinor' } as const;

/** The form whose notes sound in a direction: the melodic one goes down as the natural. */
export const soundingForm = (form: MinorForm, direction: ScaleDirection): MinorForm =>
  form === 'melodic' && direction === 'down' ? 'natural' : form;

/** The steps of a form in a direction (semitones, always positive). */
export function minorSteps(form: MinorForm, direction: ScaleDirection = 'up'): readonly number[] {
  const up = STEPS_UP[soundingForm(form, direction)];
  return direction === 'up' ? up : [...up].reverse();
}

/** The seven names of a mode by degree (1 to 7), as they are in a direction. `minor` is the natural. */
export function scaleNotesOf(tonic: Note, mode: ScaleMode, direction: ScaleDirection = 'up'): Note[] {
  if (mode === 'major') return majorScaleNotes(tonic);
  const form = mode === 'minor' ? 'natural' : soundingForm(mode, direction);
  return buildScale(tonic, BUILT[form]).map((n) => n.note);
}

/**
 * The eight notes of a scale of any mode: going up, from the tonic given to its octave above; going
 * down, from the tonic given (the upper one) to its octave below.
 */
export function scaleOfMode(tonic: PitchedNote, mode: ScaleMode, direction: ScaleDirection = 'up'): PitchedNote[] {
  const low = direction === 'up' ? tonic.octave : tonic.octave - 1;
  const start = letterIndex(tonic.note.letter);
  const up = [...scaleNotesOf(tonic.note, mode, direction), tonic.note].map((n, i) =>
    pitchedNote(n.letter, low + Math.floor((start + i) / 7), n.accidental),
  );
  return direction === 'up' ? up : up.reverse();
}

/** The name of a degree (1 to 7; 8 is the tonic again) of a scale of any mode, in a direction. */
export function degreeNoteOf(tonic: Note, mode: ScaleMode, number: number, direction: ScaleDirection = 'up'): Note {
  if (!Number.isInteger(number) || number < 1 || number > 8) throw new Error(`no degree ${number}`);
  return scaleNotesOf(tonic, mode, direction)[(number - 1) % 7]!;
}

/** True when a name belongs to a scale of any mode in a direction, by its spelling. */
export const belongsToMode = (tonic: Note, mode: ScaleMode, name: Note, direction: ScaleDirection = 'up'): boolean =>
  scaleNotesOf(tonic, mode, direction).some((n) => sameNote(n, name));

/** The tonic of the relative minor of a major scale: its degree 6. */
export const relativeMinorOf = (major: Note): Note => majorScaleNotes(major)[5]!;

/** The tonic of the relative major of a minor scale: the degree 3 of the natural form. */
export const relativeMajorOf = (minor: Note): Note => transpose(minor, degree('b3'));

/** The key signature of a minor scale, whatever its form: the relative major's. */
export const minorKeySignature = (tonic: Note): Note[] => keySignatureOf(relativeMajorOf(tonic));
