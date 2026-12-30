/**
 * Triads: three notes built in thirds from a root (T12).
 *
 * The spelling decides the root and the quality (Mi–Sol–Dó is Dó major with its third in the bass); the
 * lowest note is only the bass. By the sound alone an augmented triad has no root of its own: its
 * three notes divide the octave in equal parts, so nothing here reads a root from keys.
 */

import { buildChord, identifyChord } from './chords';
import { formatAccidental, type Symbols } from './formatting';
import { type Note, sameNote } from './notes';
import { nextInRegister, type PitchedNote } from './staff';

export const TRIAD_QUALITIES = ['major', 'minor', 'dim', 'aug'] as const;
export type TriadQuality = (typeof TRIAD_QUALITIES)[number];

/** A triad by its root and quality. */
export interface Triad {
  readonly root: Note;
  readonly quality: TriadQuality;
}

/** What each note of a triad is, in the order root, third, fifth. */
export const TRIAD_PARTS = ['root', 'third', 'fifth'] as const;
export type TriadPart = (typeof TRIAD_PARTS)[number];

/** 0: the root in the bass; 1: the third; 2: the fifth. */
export type Inversion = 0 | 1 | 2;
export const INVERSIONS: readonly Inversion[] = [0, 1, 2];

/** Semitones of the two thirds, from the root up: major is 4 + 3. */
export const STACKED_THIRDS: Readonly<Record<TriadQuality, readonly [number, number]>> = {
  major: [4, 3],
  minor: [3, 4],
  dim: [3, 3],
  aug: [4, 4],
};

/** Semitones of the third and of the fifth above the root. */
export function triadSemitones(quality: TriadQuality): readonly [third: number, fifth: number] {
  const [low, high] = STACKED_THIRDS[quality];
  return [low, low + high];
}

/** The names of a triad: root, third and fifth, spelled in thirds. */
export function triadNotes({ root, quality }: Triad): readonly [Note, Note, Note] {
  const [first, third, fifth] = buildChord(root, quality).tones.map((tone) => tone.note);
  return [first!, third!, fifth!];
}

export const sameTriad = (a: Triad, b: Triad): boolean => a.quality === b.quality && sameNote(a.root, b.root);

const natural = (letter: Note['letter']): Note => ({ letter, accidental: 0 });
const flat = (letter: Note['letter']): Note => ({ letter, accidental: -1 });

/** The roots of the triads built: the seven natural notes, Si♭ and Mi♭. */
export const TRIAD_ROOTS: readonly Note[] = [
  ...(['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const).map(natural),
  flat('B'),
  flat('E'),
];

/**
 * The triads built on those roots without a double sharp or a double flat: 34 (Si augmented and Mi♭
 * diminished would need one). Not `hasUsualSpelling`: Mi and Lá augmented (Si♯, Mi♯) are here.
 */
export const TRIAD_CATALOG: readonly Triad[] = TRIAD_ROOTS.flatMap((root) =>
  TRIAD_QUALITIES.map((quality) => ({ root, quality })),
).filter((triad) => triadNotes(triad).every((note) => Math.abs(note.accidental) <= 1));

/** True when a triad can be written on this root with this quality in the catalog. */
export const inCatalog = (triad: Triad): boolean => TRIAD_CATALOG.some((t) => sameTriad(t, triad));

/** The names from the bass up in the closest order: the first inversion of Dó is Mi–Sol–Dó. */
export function invertedNotes(triad: Triad, inversion: Inversion): readonly [Note, Note, Note] {
  const notes = triadNotes(triad);
  return [notes[inversion]!, notes[(inversion + 1) % 3]!, notes[(inversion + 2) % 3]!];
}

/** A triad in close position: each note the nearest above the one before, from a bass in this octave. */
export function closedTriad(triad: Triad, inversion: Inversion, bassOctave: number): PitchedNote[] {
  const [bass, middle, top] = invertedNotes(triad, inversion);
  const low: PitchedNote = { note: bass, octave: bassOctave };
  const second = nextInRegister(low, middle, 'up');
  return [low, second, nextInRegister(second, top, 'up')];
}

/** An open position: the middle note of the close one goes up an octave (Dó–Sol–Mi). */
export function openTriad(triad: Triad, inversion: Inversion, bassOctave: number): PitchedNote[] {
  const [low, middle, top] = closedTriad(triad, inversion, bassOctave);
  return [low!, top!, { ...middle!, octave: middle!.octave + 1 }];
}

/**
 * The triad three names make, whatever their order, and its state by the first one, the bass;
 * undefined when they do not stack in thirds (Dó–Ré–Sol, or Dó–Mi–Lá♭ meant as Dó augmented: spelled so, it
 * is Lá♭ augmented).
 */
export function triadOf(notes: readonly Note[]): (Triad & { readonly inversion: Inversion }) | undefined {
  if (notes.length !== 3) return undefined;
  for (const inversion of INVERSIONS) {
    // the root is the bass, the note above it or the top one, whatever order the others are in
    const root = notes[inversion]!;
    const [a, b] = notes.filter((_, i) => i !== inversion) as [Note, Note];
    for (const [third, fifth] of [
      [a, b],
      [b, a],
    ] as const) {
      const quality = TRIAD_QUALITIES.find((q) => q === identifyChord(root, [third, fifth]));
      if (!quality) continue;
      const bass = [root, third, fifth].findIndex((n) => sameNote(n, notes[0]!));
      return { root, quality, inversion: bass as Inversion };
    }
  }
  return undefined;
}

// ---- symbols

/**
 * The ways a triad's quality is written after the letter. The first four are the app's own in the
 * trail (C, Cm, Cm(♭5), C(♯5)); the others are met in other materials and only read, in context: `°` and
 * `dim` may also be a chord of four notes, so without an explanation they do not tell which.
 * `formatChordSymbol` (Acordei) keeps its own styles.
 */
export const CHORD_MARKS = [
  'major',
  'minor',
  'flatFifth',
  'sharpFifth',
  'maj',
  'capitalM',
  'min',
  'minus',
  'degree',
  'dim',
  'plus',
  'aug',
  'aum',
] as const;
export type ChordMark = (typeof CHORD_MARKS)[number];

/** The mark the trail writes for each quality. */
export const CANONICAL_MARK = {
  major: 'major',
  minor: 'minor',
  dim: 'flatFifth',
  aug: 'sharpFifth',
} as const satisfies Record<TriadQuality, ChordMark>;

/** The other ways of writing each quality. */
export const OTHER_MARKS: Readonly<Record<TriadQuality, readonly ChordMark[]>> = {
  major: ['maj', 'capitalM'],
  minor: ['min', 'minus'],
  dim: ['degree', 'dim'],
  aug: ['plus', 'aug', 'aum'],
};

/** The quality of the triad a mark stands for (`°` and `dim`: when the material says three notes). */
export const qualityOfMark = (mark: ChordMark): TriadQuality =>
  TRIAD_QUALITIES.find((q) => CANONICAL_MARK[q] === mark || OTHER_MARKS[q].includes(mark))!;

/** True for the marks that may be a chord of three or of four notes. */
export const isAmbiguousMark = (mark: ChordMark): boolean => OTHER_MARKS.dim.includes(mark);

/** A symbol as written: the letter of the root, the mark of the quality, and a bass after a slash. */
export interface TriadSymbol {
  readonly root: Note;
  readonly mark: ChordMark;
  /** The bass, only when it is not the root (C/E; never C/C). */
  readonly bass?: Note;
}

/** The symbol the trail writes for a triad with a bass of its own. */
export function triadSymbol(triad: Triad, inversion: Inversion = 0): TriadSymbol {
  const base = { root: triad.root, mark: CANONICAL_MARK[triad.quality] };
  return inversion === 0 ? base : { ...base, bass: triadNotes(triad)[inversion]! };
}

const MARK_TEXT: Readonly<Record<ChordMark, string>> = {
  major: '',
  minor: 'm',
  flatFifth: 'm(b5)',
  sharpFifth: '(#5)',
  maj: 'maj',
  capitalM: 'M',
  min: 'min',
  minus: '−',
  degree: '°',
  dim: 'dim',
  plus: '+',
  aug: 'aug',
  aum: 'aum',
};

/** A symbol as text: "Bb(#5)" with `text`, "B♭(♯5)" with the musical signs. */
export function formatTriadSymbol({ root, mark, bass }: TriadSymbol, symbols: Symbols = 'unicode'): string {
  const letter = (n: Note) => `${n.letter}${formatAccidental(n.accidental, symbols)}`;
  const suffix = symbols === 'unicode' ? MARK_TEXT[mark].replace('b5', '♭5').replace('#5', '♯5') : MARK_TEXT[mark];
  return `${letter(root)}${suffix}${bass ? `/${letter(bass)}` : ''}`;
}
