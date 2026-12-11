/**
 * Chords: triads and four-note chords, built from degrees, with the right spelling.
 */

import { degree, degreeBetween, transpose } from './intervals';
import { type Note, noteToText, sameNote } from './notes';

export type ChordType =
  'major' | 'minor' | 'dim' | 'aug' | '7M' | '7' | 'm7' | 'm7b5' | '6' | 'm6' | 'dim7' | 'm7M' | '7M#5' | '7sus4';

export interface ChordTypeDefinition {
  readonly id: ChordType;
  /** Degrees of the chord above its root, in the order 1, 3, 5, 7 (or 6). */
  readonly degrees: readonly string[];
}

export const CHORD_TYPES: Readonly<Record<ChordType, ChordTypeDefinition>> = {
  major: { id: 'major', degrees: ['1', '3', '5'] },
  minor: { id: 'minor', degrees: ['1', 'b3', '5'] },
  dim: { id: 'dim', degrees: ['1', 'b3', 'b5'] },
  aug: { id: 'aug', degrees: ['1', '3', '#5'] },
  '7M': { id: '7M', degrees: ['1', '3', '5', '7'] },
  '7': { id: '7', degrees: ['1', '3', '5', 'b7'] },
  m7: { id: 'm7', degrees: ['1', 'b3', '5', 'b7'] },
  m7b5: { id: 'm7b5', degrees: ['1', 'b3', 'b5', 'b7'] },
  '6': { id: '6', degrees: ['1', '3', '5', '6'] },
  m6: { id: 'm6', degrees: ['1', 'b3', '5', '6'] },
  dim7: { id: 'dim7', degrees: ['1', 'b3', 'b5', 'bb7'] },
  m7M: { id: 'm7M', degrees: ['1', 'b3', '5', '7'] },
  '7M#5': { id: '7M#5', degrees: ['1', '3', '#5', '7'] },
  '7sus4': { id: '7sus4', degrees: ['1', '4', '5', 'b7'] },
};

export const TRIADS: readonly ChordType[] = ['major', 'minor', 'dim', 'aug'];
export const FOUR_NOTE_CHORDS: readonly ChordType[] = [
  '7M',
  '7',
  'm7',
  'm7b5',
  '6',
  'm6',
  'dim7',
  'm7M',
  '7M#5',
  '7sus4',
];

export interface ChordTone {
  readonly note: Note;
  readonly degree: string;
}

export interface Chord {
  readonly root: Note;
  readonly type: ChordType;
  readonly tones: readonly ChordTone[];
}

/** Builds a chord from its root and type: buildChord(F#, '7') = F# A# C# E. */
export function buildChord(root: Note, type: ChordType): Chord {
  const tones = CHORD_TYPES[type].degrees.map((d) => ({ note: transpose(root, degree(d)), degree: d }));
  return { root, type, tones };
}

/** Finds the type from the degrees (e.g. ['1','b3','5','b7'] → 'm7'). Returns null for unknown types. */
export function chordTypeFromDegrees(degrees: readonly string[]): ChordType | null {
  for (const definition of Object.values(CHORD_TYPES)) {
    if (definition.degrees.length === degrees.length && definition.degrees.every((d, i) => d === degrees[i])) {
      return definition.id;
    }
  }
  return null;
}

/** Identifies the chord formed by a root and notes stacked in thirds. */
export function identifyChord(root: Note, others: readonly Note[]): ChordType | null {
  return chordTypeFromDegrees(['1', ...others.map((n) => degreeBetween(root, n))]);
}

/** The chord tone with exactly this spelling, if the chord has it. */
export function findChordTone(chord: Chord, n: Note): ChordTone | undefined {
  return chord.tones.find((tone) => sameNote(tone.note, n));
}

/**
 * Usual spelling: how the chord appears in songbooks and in class.
 * - no double sharps or double flats, except the diminished seventh (𝄫7) of °7;
 * - F♭ and C♭ only as ♭5 or ♭7 (D♭7 has C♭; D♭m does not, because it would need F♭ as its third);
 * - E♯ and B♯ only as major seventh (F♯7M has E♯).
 */
export function hasUsualSpelling(chord: Chord): boolean {
  return chord.tones.every(({ note: n, degree: d }) => {
    const text = noteToText(n);
    if (d === 'bb7') return n.accidental >= -2 && !/^(C|F)bb$/.test(text) && n.accidental <= 0;
    if (Math.abs(n.accidental) > 1) return false;
    if (text === 'Fb' || text === 'Cb') return d === 'b5' || d === 'b7';
    if (text === 'E#' || text === 'B#') return d === '7';
    return true;
  });
}

/** Roots used to draw random chords, with their most common spellings. */
export const COMMON_ROOTS: readonly string[] = [
  'C',
  'C#',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'Gb',
  'G',
  'G#',
  'Ab',
  'A',
  'Bb',
  'B',
];
