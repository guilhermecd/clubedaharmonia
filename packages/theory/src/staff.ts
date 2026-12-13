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
