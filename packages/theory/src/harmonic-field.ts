/**
 * Harmonic field (campo harmônico): the chord on each degree of a scale, as triads or four-note chords.
 */

import { chordSuffix, type ChordStyle } from './chord-symbols';
import { type Chord, buildChord, identifyChord } from './chords';
import { formatDegree, type Symbols } from './formatting';
import { degreeQuality } from './intervals';
import type { Note } from './notes';
import { type ScaleNote, type ScaleType, buildScale } from './scales';

export interface HarmonicFieldDegree {
  /** Position in the scale, from 1 to 7. */
  readonly position: number;
  /** Degree of the chord root relative to the tonic: "1", "b3", "5"... */
  readonly rootDegree: string;
  readonly chord: Chord;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const;

/**
 * Harmonic field of a key: stacks thirds inside the scale.
 * harmonicField(C, 'major', 4) = C7M Dm7 Em7 F7M G7 Am7 Bm7(b5).
 */
export function harmonicField(
  tonic: Note,
  scale: ScaleType = 'major',
  size: 3 | 4 = 4,
): readonly HarmonicFieldDegree[] {
  const notes: readonly ScaleNote[] = buildScale(tonic, scale);
  return notes.map((base, i) => {
    const stacked = [2, 4, 6].slice(0, size - 1).map((leap) => notes[(i + leap) % 7]!.note);
    const type = identifyChord(base.note, stacked);
    if (!type) throw new Error(`Chord of unknown type on degree ${i + 1} of ${scale}`);
    return { position: i + 1, rootDegree: base.degree, chord: buildChord(base.note, type) };
  });
}

export interface RomanNumeralOptions {
  readonly style?: ChordStyle;
  readonly symbols?: Symbols;
}

/**
 * Degree as a Roman numeral, as written in analysis: I7M, IIm7, V7, VIIm7(♭5), ♭III7M, VII°.
 * The accidental in front compares with the major scale: in A minor, C is ♭III.
 */
export function romanNumeral(d: HarmonicFieldDegree, options: RomanNumeralOptions = {}): string {
  const roman = ROMAN[d.position - 1] ?? '?';
  const quality = degreeQuality(d.rootDegree);
  const prefix =
    quality === 'minor' || quality === 'diminished'
      ? formatDegree('b', options.symbols)
      : quality === 'augmented'
        ? formatDegree('#', options.symbols)
        : '';
  return prefix + roman + chordSuffix(d.chord.type, options);
}
