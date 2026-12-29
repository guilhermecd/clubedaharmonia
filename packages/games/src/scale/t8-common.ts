/**
 * T8 · Escala maior: what the families of every part share (sheet
 * `docs/trilha/T8-escala-maior/FICHA.md`, version 1.1 candidate). The music is in `@clube/theory`
 * (`major-scale.ts`): seven letters in a row from the tonic, T–T–ST–T–T–T–ST, spelled by degree.
 *
 * - The five scales of the sheet, in its order: Dó, Sol, Ré, Fá, Si♭ (0, 1 and 2 signs of each kind).
 * - Registers of the sheet: on the treble clef from Dó4, Sol4, Ré4, Fá4, Si♭3; on the bass clef from
 *   Dó3, Sol2, Ré3, Fá2, Si♭2; each up to its octave. Names alone use the treble ones.
 * - Sound: piano, 400 ms a note, a note every 500 ms, 600 ms between two sounds, all at the same
 *   level (provisional values of the sheet, to calibrate in V3).
 * - Keyboards of up to 15 white keys that never cut a group of black keys and never end on the last
 *   key asked for (the end of the keyboard does not tell where the path ends).
 */
import {
  accidentalOfSign,
  midiOf,
  type Note,
  pitchedNote,
  type PitchedNote,
  type PrintedSign,
  signOfAccidental,
  simpleSpellings,
  type WrittenNote,
} from '@clube/theory';
import type { DrawState } from '../drawing';
import { pianoNote, RUN_ATTACK_SECONDS, RUN_NOTE_SECONDS } from '../listen/piano';
import type { Sound } from '../listen/questions';
import { isWhiteAltered } from '../pitch/names';
import { shuffle } from '../random';

// ---- names

/** Every simple name (no sign, ♯, ♭), without Mi♯, Fá♭, Si♯ and Dó♭, in an octave. */
export const SIMPLE_NAMES: readonly Note[] = (['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const).flatMap((letter) =>
  ([0, 1, -1] as const)
    .map((accidental): Note => ({ letter, accidental }))
    .filter((n) => !isWhiteAltered({ note: n, octave: 4 })),
);

/** A spelled pitch with the same letter and the octave of a reference (for the sound after the answer). */
export const withOctaveOf = (n: Note, reference: PitchedNote): PitchedNote =>
  pitchedNote(n.letter, reference.octave, n.accidental);

/**
 * Other names for a written note, never the right one, never two with the same sound: the same
 * letter with another sign, another spelling of its sound (not Mi♯, Fá♭, Si♯, Dó♭), a letter next
 * to it. Three of them, in this order of preference.
 */
export function otherNames(state: DrawState, right: PitchedNote): PitchedNote[] {
  const sounds = new Set([midiOf(right)]);
  const out: PitchedNote[] = [];
  const add = (p: PitchedNote) => {
    if (out.length >= 3 || sounds.has(midiOf(p)) || isWhiteAltered(p)) return;
    if (Math.abs(p.note.accidental) > 1) return;
    sounds.add(midiOf(p));
    out.push(p);
  };
  for (const accidental of shuffle(state.random, [0, 1, -1] as const)) {
    add(pitchedNote(right.note.letter, right.octave, accidental));
  }
  for (const p of simpleSpellings(midiOf(right))) if (p.note.letter !== right.note.letter) add(p);
  const neighbours = [-2, -1, 1, 2].flatMap((d) => simpleSpellings(midiOf(right) + d));
  for (const p of shuffle(state.random, neighbours)) add(p);
  if (out.length < 3) throw new Error(`no three other names for ${right.note.letter}`);
  return out;
}

/** The written note of a spelled pitch, with its own sign (a natural, none). */
export const writtenOf = (p: PitchedNote): WrittenNote => ({
  letter: p.note.letter,
  octave: p.octave,
  sign: signOfAccidental(p.note.accidental),
});

/** A spelled pitch back from a written note alone (no bar: its sign is its accidental). */
export const pitchOfWritten = (w: WrittenNote): PitchedNote =>
  pitchedNote(w.letter, w.octave, accidentalOfSign(w.sign) ?? 0);

/** The key of a sign for the screen's text ("none" is a natural). */
export const signKey = (sign: PrintedSign) => (sign === 'natural' ? 'none' : sign);

// ---- sound

/** Seconds a note sounds (400 ms, provisional). */
export const T8_NOTE_SECONDS = RUN_NOTE_SECONDS;
/** Seconds from the start of a note to the start of the next one (500 ms, provisional). */
export const T8_ATTACK_SECONDS = RUN_ATTACK_SECONDS;
/** Seconds of silence between two sounds heard one after the other (600 ms, provisional). */
export const T8_BETWEEN_SECONDS = 0.6;

/** Piano notes one after the other, a note every 500 ms, all the same length and level. */
export const runSound = (keys: readonly number[]): Sound => ({
  events: keys.map((k, i) => pianoNote(k, i * T8_ATTACK_SECONDS, T8_NOTE_SECONDS)),
});

/** The sound of a run of spelled notes. */
export const soundOfRun = (run: readonly PitchedNote[]): Sound => runSound(run.map(midiOf));
