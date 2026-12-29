/**
 * The names of notes as the screens show them (a letter and a sign), whatever the stage that asks.
 */
import { pitchedNote, isBlackKey, midiOf, type PitchedNote, signOfAccidental } from '@clube/theory';
import type { NoteName } from './questions';

/** Mi♯, Fá♭, Si♯ or Dó♭: an altered spelling of a white key. */
export const isWhiteAltered = (p: PitchedNote): boolean => p.note.accidental !== 0 && !isBlackKey(midiOf(p));

/** The name of a spelled note, with the sign written after it ("Fá♯"; a natural, none). */
export const nameOf = (p: PitchedNote): NoteName => ({
  letter: p.note.letter,
  sign: signOfAccidental(p.note.accidental),
});

/** The key of a name, to compare options. */
export const nameKey = (n: NoteName) => `${n.letter}${n.sign}`;

/** The accidental of a name: the sign it shows, none for a natural. */
export const accidentalOfName = (name: NoteName): -1 | 0 | 1 =>
  name.sign === 'sharp' ? 1 : name.sign === 'flat' ? -1 : 0;

/** A pitched note of a name, which shows no octave (4 when the question does not say). */
export const pitchOfName = (name: NoteName, octave = 4): PitchedNote =>
  pitchedNote(name.letter, octave, accidentalOfName(name));
