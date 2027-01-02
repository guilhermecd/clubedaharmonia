/**
 * The symbol and the name of a built chord, as the Laboratório writes them.
 *
 * Three symbols are not the ones of `formatChordSymbol` (the games' function, which stays as it is):
 * - C° here is the chord of four notes; there it is the triad, and the chord is C°7;
 * - the diminished triad here is Cm(♭5), as in T12; there, C°;
 * - the augmented triad here is C(♯5), as in T12; there, C+.
 */
import { type BuiltChord, type ChordDegree, builtChordTones, chordOptions } from './built-chord';
import type { Accidental, Note } from './notes';

/** In the Laboratório a double sharp is "×" and a double flat "♭♭": they fit under the staff. */
const SIGN: Readonly<Record<Accidental, string>> = { '-2': '♭♭', '-1': '♭', 0: '', 1: '♯', 2: '×' };
const letterOf = ({ letter, accidental }: Note): string => letter + SIGN[accidental];

const withSigns = (text: string) => text.replace('b', '♭').replace('#', '♯');
const inBrackets = (parts: readonly string[]) => (parts.length > 0 ? `(${parts.map(withSigns).join(',')})` : '');

/** What goes after the letter: 7M, m7(♭5), °, 7(4), 7(♭9,13), (add9). */
export function builtChordSuffix(chord: BuiltChord): string {
  const { base, seventh } = chord;
  const tensions = chordOptions(chord).filter((option) => option !== seventh);
  if (seventh === 'bb7') return `°${inBrackets(tensions)}`;

  const minor = base === 'minor' || base === 'diminished';
  const inside: string[] = [];
  let suffix = minor ? 'm' : '';
  if (seventh === '7' && minor) inside.push('7M');
  else if (seventh) suffix += { '6': '6', b7: '7', '7': '7M' }[seventh];

  // the note in place of the third: C4 alone, 7(4) after a seventh
  const suspended = base === 'sus4' ? '4' : base === 'sus2' ? '2' : undefined;
  if (suspended && seventh) inside.push(suspended);
  else if (suspended) suffix += suspended;

  if (base === 'diminished') inside.push('b5');
  if (base === 'augmented') inside.push('#5');
  // "add" says there is no seventh under the first tension; once is enough
  inside.push(...tensions.map((tension, i) => (!seventh && i === 0 ? `add${withSigns(tension)}` : tension)));
  return suffix + inBrackets(inside);
}

/** The whole symbol, with the bass after a slash when it is not the root: C7M(9)/E. */
export function formatBuiltChordSymbol(root: Note, chord: BuiltChord, bass: ChordDegree = '1'): string {
  const symbol = letterOf(root) + builtChordSuffix(chord);
  if (bass === '1') return symbol;
  const low = builtChordTones(root, chord)?.find((tone) => tone.degree === bass);
  if (!low) throw new Error(`No ${bass} to put in the bass of ${symbol}`);
  return `${symbol}/${letterOf(low.pitch.note)}`;
}

/** The parts of the name; the words are in the translation files. */
export interface BuiltChordName {
  /** Undefined when what follows is enough: C7 is "Dó com 7ª". */
  readonly quality: 'major' | 'minor' | 'diminished' | 'halfDiminished' | undefined;
  /** What comes after "com", in order. */
  readonly extras: readonly ChordDegree[];
}

const OWN_EXTRA = {
  major: [],
  minor: [],
  diminished: ['b5'],
  augmented: ['#5'],
  sus4: ['4'],
  sus2: ['2'],
} as const satisfies Record<BuiltChord['base'], readonly ChordDegree[]>;

/** "Dó diminuto" is always the chord of four notes; the triad is "Dó menor com 5ª diminuta". */
export function builtChordName(chord: BuiltChord): BuiltChordName {
  const { base, seventh } = chord;
  const options = chordOptions(chord);
  const tensions = options.filter((option) => option !== seventh);
  if (seventh === 'bb7') return { quality: 'diminished', extras: tensions };
  if (base === 'diminished' && seventh === 'b7') return { quality: 'halfDiminished', extras: tensions };
  const extras = [...OWN_EXTRA[base], ...options];
  const minor = base === 'minor' || base === 'diminished';
  return { quality: minor ? 'minor' : extras.length > 0 ? undefined : 'major', extras };
}
