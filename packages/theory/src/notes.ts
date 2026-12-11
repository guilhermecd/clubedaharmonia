/**
 * Spelled notes.
 *
 * A note is a letter plus an accidental. Two enharmonic notes (A♯ and B♭)
 * sound the same but are different notes: the app always compares by name.
 */

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
export type Letter = (typeof LETTERS)[number];

/** Semitones of each natural letter above C. */
const NATURAL: Record<Letter, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Accidental in semitones: -2 = double flat, -1 = flat, 0 = natural, 1 = sharp, 2 = double sharp. */
export type Accidental = -2 | -1 | 0 | 1 | 2;

export interface Note {
  readonly letter: Letter;
  readonly accidental: Accidental;
}

export function note(letter: Letter, accidental: Accidental = 0): Note {
  return { letter, accidental };
}

const ACCIDENTAL_FROM_TEXT: Record<string, Accidental> = { '': 0, '#': 1, '##': 2, b: -1, bb: -2 };

/** Parses text such as "C", "F#", "Bb", "Ebb", "G##", "F♯" or "B♭" into a note. */
export function parseNote(text: string): Note {
  const clean = normalizeAccidentals(text.trim());
  const match = /^([A-G])(##|#|bb|b)?$/.exec(clean);
  if (!match) throw new Error(`Invalid note: "${text}"`);
  const letter = match[1] as Letter;
  const accidental = ACCIDENTAL_FROM_TEXT[match[2] ?? ''];
  if (accidental === undefined) throw new Error(`Invalid note: "${text}"`);
  return { letter, accidental };
}

/** Replaces unicode accidental symbols with their plain-text equivalents. */
export function normalizeAccidentals(text: string): string {
  return text
    .replace(/𝄪/g, '##')
    .replace(/𝄫/g, 'bb')
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .replace(/♮/g, '');
}

/** Pitch class, from 0 (C) to 11 (B). Use it only for sound: for rules, compare the spelling. */
export function pitchClassOf(n: Note): number {
  return mod(NATURAL[n.letter] + n.accidental, 12);
}

/** Same spelling: same letter and same accidental. A♯ and B♭ are not the same. */
export function sameNote(a: Note, b: Note): boolean {
  return a.letter === b.letter && a.accidental === b.accidental;
}

/** Different notes that sound the same, such as A♯ and B♭. */
export function areEnharmonic(a: Note, b: Note): boolean {
  return !sameNote(a, b) && pitchClassOf(a) === pitchClassOf(b);
}

/** Index of the letter in the sequence C D E F G A B. */
export function letterIndex(letter: Letter): number {
  return LETTERS.indexOf(letter);
}

/** Semitones of the natural letter above C. */
export function letterSemitones(letter: Letter): number {
  return NATURAL[letter];
}

/** Plain text of the note: "F#", "Bb", "Bbb". */
export function noteToText(n: Note): string {
  return n.letter + accidentalToText(n.accidental);
}

export function accidentalToText(accidental: number): string {
  return accidental > 0 ? '#'.repeat(accidental) : 'b'.repeat(-accidental);
}

/** Modulo that is always positive: mod(-1, 12) = 11. */
export function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}
