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
  type Clef,
  type Letter,
  type Note,
  type PitchedNote,
  type PrintedSign,
  type WrittenNote,
  belongsToMajor,
  isBlackKey,
  keyboard,
  majorScale,
  midiOf,
  pitchedNote,
  signOfAccidental,
  simpleSpellings,
} from '@clube/theory';
import type { DrawState } from '../drawing';
import type { KeyboardView } from '../keyboard/questions';
import { pitchName } from '../listen/pitch';
import type { Sound, SoundEvent } from '../listen/questions';
import type { NoteName } from '../pitch/questions';
import { isWhiteAltered, nameKey, nameOf, viewFrom } from '../pitch/t7-common';
import { pick, shuffle } from '../random';

// ---- the scales

/** The five scales of T8, by the tonic, in the order of the sheet. */
export const T8_SCALES = ['C', 'G', 'D', 'F', 'Bb'] as const;
export type ScaleId = (typeof T8_SCALES)[number];

/** The tonic of a scale. */
export const tonicOf = (id: ScaleId): Note => ({ letter: id[0] as Letter, accidental: id === 'Bb' ? -1 : 0 });

/** The name of a scale's tonic as shown ("Si♭"). */
export const scaleName = (id: ScaleId): NoteName => nameOf({ note: tonicOf(id), octave: 4 });

/** The scale of a name shown (back from `scaleName`). */
export const scaleOfName = (name: NoteName): ScaleId | undefined =>
  T8_SCALES.find((id) => nameKey(scaleName(id)) === nameKey(name));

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
  pitchedNote(w.letter, w.octave, w.sign === 'sharp' ? 1 : w.sign === 'flat' ? -1 : 0);

/** The key of a sign for the screen's text ("none" is a natural). */
export const signKey = (sign: PrintedSign) => (sign === 'natural' ? 'none' : sign);

// ---- sound

/** Seconds a note sounds (400 ms, provisional). */
export const T8_NOTE_SECONDS = 0.4;
/** Seconds from the start of a note to the start of the next one (500 ms, provisional). */
export const T8_ATTACK_SECONDS = 0.5;
/** Seconds of silence between two sounds heard one after the other (600 ms, provisional). */
export const T8_BETWEEN_SECONDS = 0.6;

const pianoNote = (midi: number, at: number): SoundEvent => ({
  at,
  duration: T8_NOTE_SECONDS,
  pitch: pitchName(midi),
  instrument: 'piano',
  levelDb: 0,
  gain: 1,
});

/** Piano notes one after the other, a note every 500 ms, all the same length and level. */
export const runSound = (keys: readonly number[]): Sound => ({
  events: keys.map((k, i) => pianoNote(k, i * T8_ATTACK_SECONDS)),
});

/** The sound of a run of spelled notes. */
export const soundOfRun = (run: readonly PitchedNote[]): Sound => runSound(run.map(midiOf));

// ---- keyboards

/** Letters a keyboard may start on (it never cuts a group of black keys): Dó, Mi, Fá, Si. */
const STARTS: readonly Letter[] = ['C', 'E', 'F', 'B'];
/** Letters it may end on: Si, Dó, Mi, Fá. */
const ENDS: readonly Letter[] = ['B', 'C', 'E', 'F'];

/** The white key at or below a key. */
const whiteAtOrBelow = (midi: number) => (isBlackKey(midi) ? midi - 1 : midi);

/**
 * A keyboard holding every key given, with one white key or more past the lowest and the highest
 * ones (its ends never tell where a path ends), from 8 to 15 white keys, starting on Dó, Mi, Fá or
 * Si and ending on Si, Dó, Mi or Fá. The smallest that fits, its margins drawn.
 */
export function scaleWindow(state: DrawState, keys: readonly number[], maxWhites = 15): KeyboardView {
  const low = whiteAtOrBelow(Math.min(...keys));
  const high = Math.max(...keys);
  const candidates: KeyboardView[] = [];
  for (let first = low - 14; first < low; first++) {
    if (isBlackKey(first)) continue;
    const start = whiteNote(first);
    if (!STARTS.includes(start.note.letter)) continue;
    for (let whites = 8; whites <= maxWhites; whites++) {
      const all = keyboard(start, whites);
      const last = all.at(-1)!;
      if (last.color !== 'white' || !ENDS.includes(last.note!.note.letter)) continue;
      const whitesAbove = all.filter((k) => k.color === 'white' && k.midi > high).length;
      if (whitesAbove < 1 || last.midi <= high) continue;
      candidates.push(viewFrom(start, whites));
      break;
    }
  }
  if (candidates.length === 0) throw new Error(`no keyboard of ${maxWhites} holds ${keys.join(',')}`);
  const fewest = Math.min(...candidates.map((v) => v.whiteKeys));
  // among the smallest (or one key more), not the same keyboard as the last question
  const fitting = shuffle(
    state.random,
    candidates.filter((v) => v.whiteKeys <= fewest + 1),
  );
  const view = fitting.find((v) => midiOf(v.first) !== state.lastFirst) ?? fitting[0]!;
  state.lastFirst = midiOf(view.first);
  return view;
}

/** The natural note of a white key. */
function whiteNote(midi: number): PitchedNote {
  const names: Readonly<Record<number, Letter>> = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' };
  const letter = names[((midi % 12) + 12) % 12];
  if (!letter) throw new Error(`${midi} is a black key`);
  return pitchedNote(letter, Math.floor(midi / 12) - 1);
}

/** The keys of a keyboard, from the lowest. */
export const keysOf = (view: KeyboardView): number[] => keyboard(view.first, view.whiteKeys).map((k) => k.midi);

/** A random item, and the state keeps it from coming in the next question with the same key. */
export const pickOne = <T>(state: DrawState, items: readonly T[]): T => pick(state.random, items);
