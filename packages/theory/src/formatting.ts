/**
 * How notes and degrees appear on screen.
 *
 * This layer lets the app switch note names (Dó or C) and, later, the language,
 * without touching the harmony rules.
 */

import type { Note } from './notes';

/** Accidental symbols: unicode (F♯, B♭) for the screen, text (F#, Bb) for files. */
export type Symbols = 'unicode' | 'text';

/** Note naming system. Same values as the user setting in the API. */
export type NoteNaming = 'letters' | 'solfege' | 'german';

export interface NoteFormatOptions {
  readonly naming?: NoteNaming;
  readonly symbols?: Symbols;
}

/** Solfège names as used in Brazil. */
const SOLFEGE: Readonly<Record<Note['letter'], string>> = {
  C: 'Dó',
  D: 'Ré',
  E: 'Mi',
  F: 'Fá',
  G: 'Sol',
  A: 'Lá',
  B: 'Si',
};

export function formatAccidental(accidental: number, symbols: Symbols = 'unicode'): string {
  if (symbols === 'text') return accidental > 0 ? '#'.repeat(accidental) : 'b'.repeat(-accidental);
  switch (accidental) {
    case 2:
      return '𝄪';
    case 1:
      return '♯';
    case -1:
      return '♭';
    case -2:
      return '𝄫';
    default:
      return '';
  }
}

/**
 * Note name for display.
 * - letters: F♯, B♭
 * - solfege: Fá♯, Si♭
 * - german: Fis, B (B♭), H (B natural), Es (E♭), As (A♭)
 */
export function formatNote(n: Note, options: NoteFormatOptions = {}): string {
  const naming = options.naming ?? 'letters';
  const symbols = options.symbols ?? 'unicode';
  if (naming === 'solfege') return SOLFEGE[n.letter] + formatAccidental(n.accidental, symbols);
  if (naming === 'german') return germanName(n);
  return n.letter + formatAccidental(n.accidental, symbols);
}

/** Both names together, for the early levels: "Dó (C)", "Fá♯ (F♯)". */
export function formatNoteDual(n: Note, symbols: Symbols = 'unicode'): string {
  return `${formatNote(n, { naming: 'solfege', symbols })} (${formatNote(n, { naming: 'letters', symbols })})`;
}

/** Degree for display: "b7" → "♭7", "#5" → "♯5", "bb7" → "𝄫7". */
export function formatDegree(label: string, symbols: Symbols = 'unicode'): string {
  if (symbols === 'text') return label;
  return label.replace(/^bb/, '𝄫').replace(/^##/, '𝄪').replace(/^b/, '♭').replace(/^#/, '♯');
}

function germanName(n: Note): string {
  const { letter, accidental } = n;
  if (letter === 'B') {
    if (accidental === 0) return 'H';
    if (accidental === -1) return 'B';
    if (accidental === -2) return 'Heses';
    return 'H' + 'is'.repeat(accidental);
  }
  if (accidental > 0) return letter + 'is'.repeat(accidental);
  if (accidental < 0) {
    // E and A are vowels: Es, As (not Ees, Aes); Eses, Ases when double flat.
    const vowel = letter === 'E' || letter === 'A';
    return letter + (vowel ? 's' : 'es') + 'es'.repeat(-accidental - 1);
  }
  return letter;
}
