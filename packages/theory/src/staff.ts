/**
 * Notes with octave and their place on the staff.
 *
 * Octaves follow scientific pitch notation: middle C is C4. A staff position is
 * counted in diatonic steps from the bottom line, so it depends only on the
 * letter and the octave, never on the accidental (C♯4 sits where C4 sits).
 */

import { type Accidental, type Letter, type Note, LETTERS, letterIndex, letterSemitones } from './notes';

/** A spelled note in a given octave. C4 is middle C. */
export interface PitchedNote {
  readonly note: Note;
  readonly octave: number;
}

export function pitchedNote(letter: Letter, octave: number, accidental: Accidental = 0): PitchedNote {
  return { note: { letter, accidental }, octave };
}

/** Parses "C4", "F#5", "Bb3" or "F♯5". */
export function parsePitchedNote(text: string): PitchedNote {
  const match = /^([A-G])(##|#|bb|b|♯|♭|𝄪|𝄫)?(-?\d)$/.exec(text.trim());
  if (!match) throw new Error(`Invalid pitched note: "${text}"`);
  const accidentals: Record<string, Accidental> = {
    '': 0,
    '#': 1,
    '♯': 1,
    '##': 2,
    '𝄪': 2,
    b: -1,
    '♭': -1,
    bb: -2,
    '𝄫': -2,
  };
  const accidental = accidentals[match[2] ?? ''] ?? 0;
  return pitchedNote(match[1] as Letter, Number(match[3]), accidental);
}

/** Same spelling and same octave. */
export function samePitchedNote(a: PitchedNote, b: PitchedNote): boolean {
  return a.octave === b.octave && a.note.letter === b.note.letter && a.note.accidental === b.note.accidental;
}

/** Number of the diatonic step counted from C0: C4 = 28, D4 = 29. Ignores the accidental. */
export function diatonicIndex(p: PitchedNote): number {
  return p.octave * 7 + letterIndex(p.note.letter);
}

/** Diatonic steps from a to b: positive when b is higher. Mi4 → Lá4 = 3. */
export function diatonicDistance(a: PitchedNote, b: PitchedNote): number {
  return diatonicIndex(b) - diatonicIndex(a);
}

/** The natural note a number of diatonic steps away: diatonicShift(E4, 1) = F4. */
export function diatonicShift(p: PitchedNote, steps: number): PitchedNote {
  const index = diatonicIndex(p) + steps;
  const octave = Math.floor(index / 7);
  return pitchedNote(LETTERS[index - octave * 7] as Letter, octave);
}

/**
 * The note with this spelling in the octave closest to the reference
 * (closest in diatonic steps; on a tie, the lower one).
 */
export function nearestPitchedNote(n: Note, reference: PitchedNote): PitchedNote {
  const base = diatonicIndex(reference);
  let best: PitchedNote | undefined;
  for (const octave of [reference.octave - 1, reference.octave, reference.octave + 1]) {
    const candidate: PitchedNote = { note: n, octave };
    const distance = Math.abs(diatonicIndex(candidate) - base);
    if (!best || distance < Math.abs(diatonicIndex(best) - base)) best = candidate;
  }
  return best as PitchedNote;
}

/** MIDI number of the sound: C4 = 60. Use only for sound. */
export function midiOf(p: PitchedNote): number {
  return (p.octave + 1) * 12 + letterSemitones(p.note.letter) + p.note.accidental;
}

/**
 * A name put in the register of a line that goes one way: the nearest note with its letter above
 * `from` (up) or below it (down), by the letters, never by the sound. The octave follows the
 * spelling: after Si4 going up, Dó is Dó5; after Dó5 going down, Si is Si4; after Si4, Si♯ is a
 * step of seven letters (Si♯5), never the same letter again. Used to sound names written without
 * a register (the bank of names and signs of T8).
 */
export function nextInRegister(from: PitchedNote, note: Note, direction: 'up' | 'down'): PitchedNote {
  const ahead = (letterIndex(note.letter) - letterIndex(from.note.letter) + 7) % 7 || 7;
  const steps = direction === 'up' ? ahead : -((7 - ahead) % 7 || 7);
  return { note, octave: diatonicShift(from, steps).octave };
}

/** Name used by audio libraries such as Tone.js: "C4", "F#5", "Bb3". */
export function toScientificPitch(p: PitchedNote): string {
  const accidental = p.note.accidental > 0 ? '#'.repeat(p.note.accidental) : 'b'.repeat(-p.note.accidental);
  return `${p.note.letter}${accidental}${p.octave}`;
}

export type Clef = 'treble' | 'bass';

/** Note on the bottom line of each clef. */
const BOTTOM_LINE: Readonly<Record<Clef, PitchedNote>> = {
  treble: pitchedNote('E', 4),
  bass: pitchedNote('G', 2),
};

/**
 * Where a note sits on a five-line staff.
 *
 * - `region: 'inside'`: `number` is the line (1 to 5) or the space (1 to 4),
 *   counted from the bottom, as taught in Brazil ("2º espaço").
 * - `region: 'below' | 'above'` and `kind: 'line'`: a ledger line; `number` is
 *   which ledger line, counted away from the staff (1 = the closest).
 * - `region: 'below' | 'above'` and `kind: 'space'`: `number` is the ledger line
 *   the note sits just beyond (0 = just beyond the staff itself, with no ledger line).
 */
export interface StaffPosition {
  /** Diatonic steps above the bottom line (bottom line = 0, first space = 1). */
  readonly step: number;
  readonly kind: 'line' | 'space';
  readonly region: 'inside' | 'below' | 'above';
  readonly number: number;
  /** Ledger lines needed to draw the note. */
  readonly ledgerLines: number;
}

/** Position of a note on the staff of a clef. Treble clef: E4 = 1st line, A4 = 2nd space, C4 = 1st ledger line below. */
export function staffPosition(p: PitchedNote, clef: Clef = 'treble'): StaffPosition {
  const step = diatonicDistance(BOTTOM_LINE[clef], p);
  const kind = step % 2 === 0 ? 'line' : 'space';
  if (step >= 0 && step <= 8) {
    return { step, kind, region: 'inside', number: kind === 'line' ? step / 2 + 1 : (step + 1) / 2, ledgerLines: 0 };
  }
  if (step < 0) {
    const ledgerLines = Math.floor(-step / 2);
    return { step, kind, region: 'below', number: ledgerLines, ledgerLines };
  }
  const ledgerLines = Math.floor((step - 8) / 2);
  return { step, kind, region: 'above', number: ledgerLines, ledgerLines };
}

/** The other of the two clefs. */
export const otherClef = (clef: Clef): Clef => (clef === 'treble' ? 'bass' : 'treble');

/** The natural note at a place of the staff, in steps above the bottom line: the opposite of `staffPosition`. */
export function noteAtStep(step: number, clef: Clef): PitchedNote {
  return diatonicShift(BOTTOM_LINE[clef], step);
}

/** The note another clef would show at the same place: the 3rd line is D3 in the bass clef and B4 in the treble clef. */
export function samePlaceInOtherClef(p: PitchedNote, clef: Clef): PitchedNote {
  return noteAtStep(staffPosition(p, clef).step, otherClef(clef));
}

/** The ledger line a note sits on, counted from the staff (1 = the closest), or undefined when it sits on none. */
export function ledgerLineOf(p: PitchedNote, clef: Clef): { side: 'above' | 'below'; number: number } | undefined {
  const { kind, region, number } = staffPosition(p, clef);
  return kind === 'line' && region !== 'inside' ? { side: region, number } : undefined;
}

/** Which way a stem goes; on the 3rd line it may go either way. */
export type StemDirection = 'up' | 'down' | 'either';

/** Below the 3rd line the stem goes up; above it, down. */
export function stemDirection(p: PitchedNote, clef: Clef): StemDirection {
  const { step } = staffPosition(p, clef);
  return step === 4 ? 'either' : step < 4 ? 'up' : 'down';
}

/** The side of the note head a stem is on: right when it goes up, left when it goes down. */
export const stemSide = (direction: 'up' | 'down'): 'right' | 'left' => (direction === 'up' ? 'right' : 'left');

/** A stem: which way it goes and the side of the note head it is on. */
export interface Stem {
  readonly direction: 'up' | 'down';
  readonly side: 'left' | 'right';
}

/** The right stem of a note. On the 3rd line, where both ways are right, it goes down (the usual way). */
export function stemOf(p: PitchedNote, clef: Clef): Stem {
  const direction = stemDirection(p, clef) === 'up' ? 'up' : 'down';
  return { direction, side: stemSide(direction) };
}
