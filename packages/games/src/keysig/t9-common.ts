/**
 * T9 · Armaduras de clave: what the families of every part share (sheet
 * `docs/trilha/T9-armaduras-de-clave/FICHA.md`, version 1.1). The music is in `@clube/theory`
 * (`key-signature.ts`): the key signature of each scale, where its signs are drawn on each clef, and
 * the pitch a written note sounds under it.
 *
 * - The five key signatures assessed: Dó (none), Sol (Fá♯), Ré (Fá♯ Dó♯), Fá (Si♭), Si♭ (Si♭ Mi♭).
 *   Lá and Mi♭ are references of the Laboratório, never drawn here.
 * - Places of the sheet: treble clef Lá3 to Dó6, bass clef Dó2 to Mi4; sounds from Dó2 to Dó6
 *   (`playableInT9`).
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
  type Note,
  type PitchedNote,
  type PrintedSign,
  type WrittenEvent,
  type WrittenNote,
  QUARTER_BEAT,
  keySignatureOf,
  keySymbols,
  unitsOf,
  midiOf,
  noteAtStep,
  pitchedNote,
  playableInT9,
  resolveBars,
  signOfAccidental,
  staffPosition,
} from '@clube/theory';
import type { DrawState } from '../drawing';
import type { KeyboardView } from '../keyboard/questions';
import { pitchName } from '../listen/pitch';
import type { Sound, SoundEvent } from '../listen/questions';
import type { NoteName } from '../pitch/questions';
import { nameKey, nameOf } from '../pitch/t7-common';
import { pick, shuffle } from '../random';
import type { MeterScore } from '../rhythm/meter-questions';
import { BEAT_SECONDS, NOTE_GAP } from '../rhythm/sounds';
import { type ScaleId, T8_SCALES, T8_ATTACK_SECONDS, T8_NOTE_SECONDS, scaleWindow, tonicOf } from '../scale/t8-common';
import type { KeyStaff } from './questions';

export { type ScaleId, scaleName, tonicOf } from '../scale/t8-common';

/** The five key signatures of T9, by the tonic of their major scale, in the order of the sheet. */
export const T9_KEYS: readonly ScaleId[] = T8_SCALES;
/** With sharps (Sol, Ré) and with flats (Fá, Si♭). */
export const SHARP_KEYS: readonly ScaleId[] = ['G', 'D'];
export const FLAT_KEYS: readonly ScaleId[] = ['F', 'Bb'];
/** The key signatures of one sign (T9.1, CC01): Fá♯ or Si♭. */
export const ONE_SIGN_KEYS: readonly ScaleId[] = ['G', 'F'];

/** The altered names of a key signature, in the order written (Ré: Fá♯, Dó♯). */
export const keyNames = (id: ScaleId): Note[] => keySignatureOf(tonicOf(id));

/** The signs of a key signature drawn on a clef. */
export const signsOf = (id: ScaleId, clef: Clef): KeySignSymbol[] => keySymbols(keyNames(id), clef);

/** The key signature of drawn conventional signs (back from `signsOf`). */
export const keyIdOf = (signs: readonly KeySignSymbol[], clef: Clef): ScaleId | undefined =>
  T9_KEYS.find((id) => {
    const want = signsOf(id, clef);
    return want.length === signs.length && want.every((s, i) => s.sign === signs[i]!.sign && s.step === signs[i]!.step);
  });

/** A written note: its letter, octave and the sign printed before it (none by default). */
export const written = (letter: Letter, octave: number, sign: PrintedSign = 'none'): WrittenNote => ({
  letter,
  octave,
  sign,
});

/** The written note of a place on a clef (a step above the bottom line), with a sign. */
export const writtenAt = (step: number, clef: Clef, sign: PrintedSign = 'none'): WrittenNote => {
  const place = noteAtStep(step, clef);
  return written(place.note.letter, place.octave, sign);
};

/** The step of a written note on a clef. */
export const stepOf = (w: Pick<WrittenNote, 'letter' | 'octave'>, clef: Clef): number =>
  staffPosition(pitchedNote(w.letter, w.octave), clef).step;

/**
 * The pitch each isolated note sounds under a key signature: each is an attack of its own, read with
 * its printed sign or else the key signature (no bar holds a sign from one to the next).
 */
export const soundsOfIsolated = (notes: readonly WrittenNote[], key: readonly Note[]): PitchedNote[] =>
  notes.map((n) => resolveBars([[n]], key)[0]!);

/** The pitch one isolated note sounds under a key signature. */
export const soundOfNote = (note: WrittenNote, key: readonly Note[]): PitchedNote => soundsOfIsolated([note], key)[0]!;

/** True when every note can be written on the clef and played (sheet: Dó♭2 and Dó♯6 refused). */
export const allPlayable = (notes: readonly PitchedNote[], clef: Clef): boolean =>
  notes.every((n) => playableInT9(n, clef));

/** A staff of T9: the clef, the key signature drawn by the convention, and isolated notes. */
export const keyStaff = (
  clef: Clef,
  key: ScaleId | readonly KeySignSymbol[],
  notes: readonly WrittenNote[] = [],
  more: Partial<Omit<KeyStaff, 'clef' | 'signs' | 'notes'>> = {},
): KeyStaff => ({ clef, signs: typeof key === 'string' ? signsOf(key, clef) : key, notes, ...more });

/** The name of a sounding pitch as an option shows it ("Fá♯"; a natural, with no sign). */
export const nameOfPitch = (p: PitchedNote): NoteName => nameOf(p);
export { nameKey };

/** The names of a key signature as names ("Fá♯", "Dó♯"). */
export const namesOfKey = (id: ScaleId): NoteName[] =>
  keyNames(id).map((n) => ({ letter: n.letter, sign: signOfAccidental(n.accidental) }));

/** A natural name ("Fá"), the letter alone. */
export const naturalName = (letter: Letter): NoteName => ({ letter, sign: 'none' });

/** A pitched note of a name in octave 4 (names shown without octave; kept for the contract). */
export const pitchOfName = (n: NoteName, octave = 4): PitchedNote =>
  pitchedNote(n.letter, octave, n.sign === 'sharp' ? 1 : n.sign === 'flat' ? -1 : 0);

/** Picks a clef in turn within the round (each family alone keeps its own turn). */
export const clefFor = (state: DrawState, key: string): Clef => {
  const order = (state.halves.get(`clef:${key}`) as Clef[] | undefined) ?? [];
  if (order.length === 0) order.push(...shuffle(state.random, ['treble', 'bass'] as const));
  state.halves.set(`clef:${key}`, order);
  return order.pop()!;
};

/** The written places a note may take on a clef in T9 (inside the staff and one ledger line). */
export const placesOn = (clef: Clef): number[] => {
  const out: number[] = [];
  for (let step = -2; step <= 10; step++) {
    if (playableInT9(noteAtStep(step, clef), clef)) out.push(step);
  }
  return out;
};

/** Every written place of a letter on a clef in T9, from the lowest. */
export const placesOfLetter = (letter: Letter, clef: Clef): number[] =>
  placesOn(clef).filter((s) => noteAtStep(s, clef).note.letter === letter);

// ---- sound

/** Seconds a note of an isolated attack sounds, and from one attack to the next (T8's values). */
export const T9_NOTE_SECONDS = T8_NOTE_SECONDS;
export const T9_ATTACK_SECONDS = T8_ATTACK_SECONDS;

const piano = (midi: number, at: number, duration: number): SoundEvent => ({
  at: Math.round(at * 1000) / 1000,
  duration: Math.round(duration * 1000) / 1000,
  pitch: pitchName(midi),
  instrument: 'piano',
  levelDb: 0,
  gain: 1,
});

/** Isolated attacks, one every 500 ms, each 400 ms, all at the same level. */
export const attacksSound = (notes: readonly PitchedNote[]): Sound => ({
  events: notes.map((n, i) => piano(midiOf(n), i * T9_ATTACK_SECONDS, T9_NOTE_SECONDS)),
});

/** The written events of the bars of a score, for `resolveBars` (a tie: the next note is its continuation). */
export function barsOf(score: Pick<MeterScore, 'notes' | 'bars'>): WrittenEvent[][] {
  const bars: WrittenEvent[][] = [[]];
  score.notes.forEach((n, i) => {
    if (i > 0 && score.bars.includes(i)) bars.push([]);
    const bar = bars.at(-1)!;
    if (n.rest) {
      bar.push({ rest: true });
      return;
    }
    if (!n.pitch) throw new Error('a note of T9 has its place');
    const tied = i > 0 && score.notes[i - 1]!.tie === true;
    bar.push({
      letter: n.pitch.note.letter,
      octave: n.pitch.octave,
      sign: n.sign ?? 'none',
      ...(tied ? { tiedFromPrevious: true } : {}),
    });
  });
  return bars;
}

/** The pitch each note of a score sounds under the key signature of the score (null for a rest). */
export const scoreSounds = (score: MeterScore, key: readonly Note[]): (PitchedNote | null)[] =>
  resolveBars(barsOf(score), key);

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

// ---- keyboards

/**
 * A keyboard holding the keys asked for and the same pitch classes one octave away (so a key in
 * another octave can be tapped and graded ~), with the Dó central marked when it is on it, or the
 * map of the whole keyboard when it is not.
 */
export function keyboardFor(state: DrawState, keys: readonly number[]): KeyboardView {
  const around = keys.flatMap((k) => [k, k + 12 <= 84 ? k + 12 : k - 12]).filter((k) => k >= 36 && k <= 84);
  for (const set of [around, keys]) {
    try {
      const view = scaleWindow(state, set);
      const last = midiOf(view.first) + 30;
      const holdsC4 = midiOf(view.first) <= 60 && last >= 60;
      return holdsC4 ? { ...view, reference: 60 } : { ...view, minimap: true };
    } catch {
      // too wide for one keyboard: the keys alone
    }
  }
  throw new Error(`no keyboard holds ${keys.join(',')}`);
}

// ---- options

/** Places the right item at `want` among the others, which are shuffled. */
export function placedAt<T>(state: DrawState, want: number, right: T, others: readonly T[]): T[] {
  const rest = shuffle(state.random, others);
  return [...rest.slice(0, want), right, ...rest.slice(want)];
}

/** A random item. */
export const one = <T>(state: DrawState, items: readonly T[]): T => pick(state.random, items);

/** The five key signatures by name in the order of the sheet, and the letter of their tonic. */
export const tonicLetter = (id: ScaleId): Letter => tonicOf(id).letter;

/** The key of a name for comparisons ("F1"). */
export const nameId = (n: NoteName) => nameKey(n);
