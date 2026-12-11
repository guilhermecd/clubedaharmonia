/**
 * Chord symbols: how a chord is written.
 *
 * The symbol always uses letters (Cm7, F#7M), as in songbooks. What changes is
 * the style of the suffixes: in Brazil one writes 7M and m7(b5); in the United
 * States, maj7 and m7b5. The style comes from the user settings.
 */

import { type Chord, type ChordType, CHORD_TYPES, buildChord } from './chords';
import { formatAccidental, type Symbols } from './formatting';
import { type Note, normalizeAccidentals, parseNote } from './notes';

/** Chord symbol style. Same values as the user setting in the API. */
export type ChordStyle = 'brazilian' | 'american';

const SUFFIXES: Readonly<Record<ChordStyle, Record<ChordType, string>>> = {
  brazilian: {
    major: '',
    minor: 'm',
    dim: '°',
    aug: '+',
    '7M': '7M',
    '7': '7',
    m7: 'm7',
    m7b5: 'm7(b5)',
    '6': '6',
    m6: 'm6',
    dim7: '°7',
    m7M: 'm(7M)',
    '7M#5': '7M(#5)',
    '7sus4': '7(4)',
  },
  american: {
    major: '',
    minor: 'm',
    dim: 'dim',
    aug: 'aug',
    '7M': 'maj7',
    '7': '7',
    m7: 'm7',
    m7b5: 'm7b5',
    '6': '6',
    m6: 'm6',
    dim7: 'dim7',
    m7M: 'm(maj7)',
    '7M#5': 'maj7(#5)',
    '7sus4': '7sus4',
  },
};

/** Other spellings accepted when reading chord symbols. */
const ALIASES: Readonly<Record<string, ChordType>> = {
  M: 'major',
  min: 'minor',
  '-': 'minor',
  'º': 'dim',
  o: 'dim',
  '#5': 'aug',
  '(#5)': 'aug',
  Δ: '7M',
  maj7: '7M',
  M7: '7M',
  ø: 'm7b5',
  'ø7': 'm7b5',
  'm7(b5)': 'm7b5',
  m7b5: 'm7b5',
  'º7': 'dim7',
  o7: 'dim7',
  m7M: 'm7M',
  'm(7M)': 'm7M',
  'm(maj7)': 'm7M',
  '7sus4': '7sus4',
  '7(4)': '7sus4',
  '7(sus4)': '7sus4',
  '74': '7sus4',
};

export interface ChordSymbolOptions {
  readonly style?: ChordStyle;
  readonly symbols?: Symbols;
}

/** Suffix of a chord type in the requested style: chordSuffix('m7b5') = 'm7(♭5)'. */
export function chordSuffix(type: ChordType, options: ChordSymbolOptions = {}): string {
  const suffix = SUFFIXES[options.style ?? 'brazilian'][type];
  return (options.symbols ?? 'unicode') === 'unicode' ? suffix.replace(/b/g, '♭').replace(/#/g, '♯') : suffix;
}

/** Full chord symbol: formatChordSymbol(F#m7(b5)) = 'F♯m7(♭5)'. The root is always in letters. */
export function formatChordSymbol(chord: Pick<Chord, 'root' | 'type'>, options: ChordSymbolOptions = {}): string {
  const symbols = options.symbols ?? 'unicode';
  return chord.root.letter + formatAccidental(chord.root.accidental, symbols) + chordSuffix(chord.type, options);
}

/** Reads a chord symbol in any style: "F#m7(b5)", "F♯m7b5", "Gø", "Cmaj7", "Bb7M". */
export function parseChordSymbol(text: string): Chord {
  const clean = normalizeAccidentals(text.trim()).replace(/\s+/g, '');
  const match = /^([A-G](?:##|#|bb|b)?)(.*)$/.exec(clean);
  if (!match) throw new Error(`Invalid chord symbol: "${text}"`);
  const root: Note = parseNote(match[1]!);
  const type = typeFromSuffix(match[2] ?? '');
  if (!type) throw new Error(`Unknown chord type: "${text}"`);
  return buildChord(root, type);
}

function typeFromSuffix(suffix: string): ChordType | null {
  for (const style of ['brazilian', 'american'] as const) {
    for (const type of Object.keys(CHORD_TYPES) as ChordType[]) {
      if (SUFFIXES[style][type] === suffix) return type;
    }
  }
  return ALIASES[suffix] ?? null;
}
