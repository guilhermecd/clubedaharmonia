/**
 * T9 · Armaduras de clave: what the families of every part share (sheet
 * `docs/trilha/T9-armaduras-de-clave/FICHA.md`, version 1.1). The music is in `@clube/theory`
 * (`key-signature.ts`): the key signature of each scale, where its signs are drawn on each clef, and
 * the pitch a written note sounds under it.
 *
 * - The five key signatures assessed: Dó (none), Sol (Fá♯), Ré (Fá♯ Dó♯), Fá (Si♭), Si♭ (Si♭ Mi♭).
 *   Lá and Mi♭ are references of the Laboratório, never drawn here.
 * - Places of the sheet: treble clef Lá3 to Dó6, bass clef Dó2 to Mi4; sounds from Dó2 to Dó6
 *   (`writableAndPlayable`).
 * - Notes without a time signature are isolated attacks, each read on its own (a sign of one never
 *   holds for the next); notes in bars follow the rule of the bar (`resolveBars`).
 * - Sound: isolated attacks on the piano, 400 ms each, one every 500 ms, 600 ms between two sounds
 *   (candidate values of the sheet, to calibrate in V3); bars at the tempo of T5/T6 with each
 *   figure's length, a tie one sustained sound with no new attack.
 */
import {
  type Clef,
  type KeySignSymbol,
  type Letter,
  midiOf,
  type Note,
  noteAtStep,
  pitchedNote,
  type PitchedNote,
  type PrintedSign,
  QUARTER_BEAT,
  signOfAccidental,
  staffPosition,
  unitsOf,
  type WrittenNote,
} from '@clube/theory';
import { pianoNote, RUN_ATTACK_SECONDS, RUN_NOTE_SECONDS } from '../listen/piano';
import type { Sound, SoundEvent } from '../listen/questions';
import { nameKey, nameOf } from '../pitch/names';
import type { NoteName } from '../pitch/questions';
import type { MeterScore } from '../rhythm/meter-questions';
import { BEAT_SECONDS, NOTE_GAP } from '../rhythm/sounds';
import { MAJOR_SCALES, type ScaleId, tonicOf } from '../scale/scales';
import { scoreSounds } from './score';
import { allPlayable, keyboardFor, keyStaff, placesOn, soundOfNote, soundsOfIsolated, writtenAt } from './staff';
import { keyNames, signsOf } from './signatures';

/** The five key signatures of T9, by the tonic of their major scale, in the order of the sheet. */
export const T9_KEYS: readonly ScaleId[] = MAJOR_SCALES;
/** With sharps (Sol, Ré) and with flats (Fá, Si♭). */
export const SHARP_KEYS: readonly ScaleId[] = ['G', 'D'];
export const FLAT_KEYS: readonly ScaleId[] = ['F', 'Bb'];
/** The key signatures of one sign (T9.1, CC01): Fá♯ or Si♭. */
export const ONE_SIGN_KEYS: readonly ScaleId[] = ['G', 'F'];

/** The key signature of drawn conventional signs (back from `signsOf`). */
export const keyIdOf = (signs: readonly KeySignSymbol[], clef: Clef): ScaleId | undefined =>
  T9_KEYS.find((id) => {
    const want = signsOf(id, clef);
    return want.length === signs.length && want.every((s, i) => s.sign === signs[i]!.sign && s.step === signs[i]!.step);
  });

export { allPlayable, keyboardFor, keyStaff, placesOn, soundOfNote, soundsOfIsolated, writtenAt };

/** A written note: its letter, octave and the sign printed before it (none by default). */
export const written = (letter: Letter, octave: number, sign: PrintedSign = 'none'): WrittenNote => ({
  letter,
  octave,
  sign,
});

/** The step of a written note on a clef. */
export const stepOf = (w: Pick<WrittenNote, 'letter' | 'octave'>, clef: Clef): number =>
  staffPosition(pitchedNote(w.letter, w.octave), clef).step;

/** The name of a sounding pitch as an option shows it ("Fá♯"; a natural, with no sign). */
export const nameOfPitch = (p: PitchedNote): NoteName => nameOf(p);

/** The names of a key signature as names ("Fá♯", "Dó♯"). */
export const namesOfKey = (id: ScaleId): NoteName[] =>
  keyNames(id).map((n) => ({ letter: n.letter, sign: signOfAccidental(n.accidental) }));

/** A natural name ("Fá"), the letter alone. */
export const naturalName = (letter: Letter): NoteName => ({ letter, sign: 'none' });

/** Every written place of a letter on a clef in T9, from the lowest. */
export const placesOfLetter = (letter: Letter, clef: Clef): number[] =>
  placesOn(clef).filter((s) => noteAtStep(s, clef).note.letter === letter);

// ---- sound

/** Seconds a note of an isolated attack sounds, and from one attack to the next (the run of T8). */
export const T9_NOTE_SECONDS = RUN_NOTE_SECONDS;
export const T9_ATTACK_SECONDS = RUN_ATTACK_SECONDS;

const piano = (midi: number, at: number, duration: number): SoundEvent =>
  pianoNote(midi, Math.round(at * 1000) / 1000, Math.round(duration * 1000) / 1000);

/** Isolated attacks, one every 500 ms, each 400 ms, all at the same level. */
export const attacksSound = (notes: readonly PitchedNote[]): Sound => ({
  events: notes.map((n, i) => piano(midiOf(n), i * T9_ATTACK_SECONDS, T9_NOTE_SECONDS)),
});

/**
 * The sound of written bars under a key signature: each attack at its time, as long as its figure
 * and the notes tied to it (with the short breath of T5 before the next attack); a tied note goes on
 * sounding, never attacked again, whatever bar line it crosses. Rests are silence.
 */
export function passageSound(score: MeterScore, key: readonly Note[]): Sound {
  const pitches = scoreSounds(score, key);
  const sixteenth = BEAT_SECONDS / QUARTER_BEAT;
  const attacks: { start: number; length: number; midi: number }[] = [];
  let at = 0;
  score.notes.forEach((n, i) => {
    const length = unitsOf(n);
    const tied = i > 0 && score.notes[i - 1]!.tie === true;
    const pitch = pitches[i];
    if (tied) attacks.at(-1)!.length += length;
    else if (!n.rest && pitch) attacks.push({ start: at, length, midi: midiOf(pitch) });
    at += length;
  });
  const starts = new Set(attacks.map((a) => a.start));
  return {
    events: attacks.map((a) => {
      const seconds = a.length * sixteenth;
      const breath = starts.has(a.start + a.length) ? Math.min(NOTE_GAP, seconds * 0.25) : 0;
      return piano(a.midi, a.start * sixteenth, seconds - breath);
    }),
  };
}

// ---- options

/** The five key signatures by name in the order of the sheet, and the letter of their tonic. */
export const tonicLetter = (id: ScaleId): Letter => tonicOf(id).letter;

/** The key of a name for comparisons ("F1"). */
export const nameId = (n: NoteName) => nameKey(n);
