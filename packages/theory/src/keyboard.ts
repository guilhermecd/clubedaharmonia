/**
 * The seven note names in a circle (Dó … Si, then Dó again) and the piano keyboard as a map
 * of keys. A key is a place on the instrument: white keys carry a natural note; black keys
 * have no name until sharps and flats arrive (stage T9), only their group (of 2 or of 3).
 */

import { LETTERS, type Letter, letterIndex, letterSemitones, mod } from './notes';
import { type PitchedNote, midiOf, pitchedNote } from './staff';

/** The letter `steps` names later in the circle: nextLetter('B') = 'C', nextLetter('C', -1) = 'B'. */
export function nextLetter(letter: Letter, steps = 1): Letter {
  return LETTERS[mod(letterIndex(letter) + steps, 7)] as Letter;
}

/** The letter just before in the circle: previousLetter('C') = 'B'. */
export function previousLetter(letter: Letter): Letter {
  return nextLetter(letter, -1);
}

export type KeyColor = 'white' | 'black';

/** One key of a keyboard on screen. */
export interface KeyboardKey {
  /** MIDI number of the key (C4 = 60): its place on the instrument and its sound. */
  readonly midi: number;
  readonly color: KeyColor;
  /** White keys only: the natural note of the key. */
  readonly note?: PitchedNote;
  /** Black keys only: the group of 2 (C♯ D♯) or of 3 (F♯ G♯ A♯) and its octave. */
  readonly group?: BlackGroup;
  /** Place among the white keys, from 0; a black key gets the white key on its left. */
  readonly whiteIndex: number;
}

/** A group of black keys: 2 or 3 keys, in an octave. */
export interface BlackGroup {
  readonly size: 2 | 3;
  readonly octave: number;
}

/** Semitones above C of the black keys and the group each belongs to. */
const BLACK_KEYS: Readonly<Record<number, 2 | 3>> = { 1: 2, 3: 2, 6: 3, 8: 3, 10: 3 };

/** True when the key with this MIDI number is black. */
export function isBlackKey(midi: number): boolean {
  return mod(midi, 12) in BLACK_KEYS;
}

/** The natural note of a white key, or undefined for a black one. */
export function whiteKeyNote(midi: number): PitchedNote | undefined {
  if (isBlackKey(midi)) return undefined;
  const octave = Math.floor(midi / 12) - 1;
  const letter = LETTERS.find((l) => letterSemitones(l) === mod(midi, 12)) as Letter;
  return pitchedNote(letter, octave);
}

/** The group of a black key, or undefined for a white one. */
export function blackKeyGroup(midi: number): BlackGroup | undefined {
  const size = BLACK_KEYS[mod(midi, 12)];
  return size ? { size, octave: Math.floor(midi / 12) - 1 } : undefined;
}

/** The black keys of a group (2 or 3 MIDI numbers). */
export function groupKeys(group: BlackGroup): number[] {
  const c = (group.octave + 1) * 12;
  return group.size === 2 ? [c + 1, c + 3] : [c + 6, c + 8, c + 10];
}

/**
 * A keyboard from one white key, with `whiteKeys` white keys and the black keys between them.
 * keyboard(C4, 7) is one octave, Dó to Si; keyboard(F3, 7) starts on Fá.
 */
export function keyboard(first: PitchedNote, whiteKeys: number): KeyboardKey[] {
  if (first.note.accidental !== 0) throw new Error('A keyboard starts on a white key');
  const keys: KeyboardKey[] = [];
  let whiteIndex = -1;
  const start = midiOf(first);
  for (let midi = start; whiteIndex < whiteKeys - 1 || isBlackKey(midi); midi++) {
    if (isBlackKey(midi)) {
      // a black key after the last white one would hang off the edge
      if (whiteIndex === whiteKeys - 1) break;
      keys.push({ midi, color: 'black', group: blackKeyGroup(midi)!, whiteIndex });
    } else {
      whiteIndex++;
      keys.push({ midi, color: 'white', note: whiteKeyNote(midi)!, whiteIndex });
    }
  }
  return keys;
}
