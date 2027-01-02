/**
 * The scales of the Laboratório, on any of the 21 names: their notes, whether the spelling is a usual
 * one, and what a mode has of its own.
 *
 * A scale with a double sharp or flat is never "wrong": its spelling is less usual, and another tonic
 * with the same keys is the one found in music.
 */
import type { ScaleDirection } from './major-scale';
import { type Accidental, type Note, LETTERS, areEnharmonic, sameNote } from './notes';
import { type ScaleType, buildScale } from './scales';
import { type PitchedNote, diatonicShift } from './staff';

const namesOf = (tonic: Note, type: ScaleType): Note[] => buildScale(tonic, type).map(({ note }) => note);

/** The scale that sounds in a direction: the melodic minor goes down as the natural. */
const soundingType = (type: ScaleType, direction: ScaleDirection): ScaleType =>
  type === 'melodicMinor' && direction === 'down' ? 'naturalMinor' : type;

/**
 * The eight notes of a scale: going up, from the tonic given to its octave above; going down, from the
 * tonic given (the upper one) to its octave below.
 */
export function scaleRun(tonic: PitchedNote, type: ScaleType, direction: ScaleDirection = 'up'): PitchedNote[] {
  const low = direction === 'up' ? tonic : { ...tonic, octave: tonic.octave - 1 };
  // seven letters in a row: the octave turns at each Dó
  const up = [...namesOf(tonic.note, soundingType(type, direction)), tonic.note].map((note, i) => ({
    note,
    octave: diatonicShift(low, i).octave,
  }));
  return direction === 'up' ? up : up.reverse();
}

const isDoubled = ({ accidental }: Note): boolean => Math.abs(accidental) === 2;

/**
 * The harmonic and the melodic minor follow the natural minor of the same tonic. So Sol♯ menor harmônica
 * is usual, with its Fá dobrado sustenido, and Ré♭ menor melódica is not, although it only has a double
 * flat going down.
 */
function isUsual(tonic: Note, type: ScaleType): boolean {
  const judged = type === 'harmonicMinor' || type === 'melodicMinor' ? 'naturalMinor' : type;
  return !namesOf(tonic, judged).some(isDoubled);
}

/** The 21 names a scale may start on: no sign, a sharp or a flat. */
const TONICS: readonly Note[] = LETTERS.flatMap((letter) =>
  ([-1, 0, 1] satisfies Accidental[]).map((accidental) => ({ letter, accidental })),
);

export type ScaleSpelling =
  | { readonly usual: true }
  | {
      readonly usual: false;
      /** The notes with a double sign, going up and then the ones only found going down. */
      readonly doubled: readonly Note[];
      /** The tonic with the same keys and a usual spelling: Mi♭ for Ré♯ maior. */
      readonly equivalent: Note;
    };

/** Whether a scale is spelled in a usual way and, when not, why and which one is. */
export function scaleSpelling(tonic: Note, type: ScaleType): ScaleSpelling {
  if (isUsual(tonic, type)) return { usual: true };
  const equivalent = TONICS.find((other) => areEnharmonic(tonic, other) && isUsual(other, type));
  if (!equivalent) throw new Error(`No usual spelling for ${type} on ${tonic.letter}${tonic.accidental}`);
  const up = namesOf(tonic, type);
  const onlyDown = namesOf(tonic, soundingType(type, 'down')).filter(
    (note) => !up.some((other) => sameNote(other, note)),
  );
  return { usual: false, doubled: [...up, ...onlyDown].filter(isDoubled), equivalent };
}

/** The modes: the degree of the major scale each one starts on, and its characteristic degrees. */
const MODES = {
  ionian: { startsOn: 1, characteristic: [] },
  dorian: { startsOn: 2, characteristic: [6] },
  phrygian: { startsOn: 3, characteristic: [2] },
  lydian: { startsOn: 4, characteristic: [4] },
  mixolydian: { startsOn: 5, characteristic: [7] },
  aeolian: { startsOn: 6, characteristic: [] },
  locrian: { startsOn: 7, characteristic: [2, 5] },
} as const satisfies Partial<Record<ScaleType, { startsOn: number; characteristic: readonly number[] }>>;
export type ModeType = keyof typeof MODES;

export const isMode = (type: ScaleType): type is ModeType => type in MODES;

export interface ModeInfo {
  /** Degrees (1 to 7) that tell the mode apart; none for the two that are a scale already known. */
  readonly characteristic: readonly number[];
  /** The tonic of the major scale with the same notes: Dó for Ré dórico. */
  readonly relativeMajor: Note;
}

/** What a mode has of its own, and the major scale with the same notes. */
export function modeInfo(tonic: Note, mode: ModeType): ModeInfo {
  const { startsOn, characteristic } = MODES[mode];
  return { characteristic, relativeMajor: namesOf(tonic, mode)[(8 - startsOn) % 7]! };
}
