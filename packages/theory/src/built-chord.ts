/**
 * Chords built by parts, for the Laboratório: a base, one sixth or seventh, and tensions
 * (`docs/laboratorio/ESPECIFICACAO.md`, "Entrega 1"). `CHORD_TYPES` stays as the closed list of the games.
 *
 * Each kind of tension has one place, so 11 and ♯11 never go together; ♭9 and ♯9 may, and that pair is
 * a value of its own. `BuiltChord` only holds what the tables allow.
 */
import { degree } from './intervals';
import type { Note } from './notes';
import { type TooManySigns, spelledAbove } from './spelled-above';
import type { PitchedNote } from './staff';

/** What each base is made of. */
export const BASE_DEGREES = {
  major: ['1', '3', '5'],
  minor: ['1', 'b3', '5'],
  diminished: ['1', 'b3', 'b5'],
  augmented: ['1', '3', '#5'],
  sus4: ['1', '4', '5'],
  sus2: ['1', '2', '5'],
} as const;
export type ChordBase = keyof typeof BASE_DEGREES;
type BaseDegree = (typeof BASE_DEGREES)[ChordBase][number];

/** The sixth and the sevenths, by degree: `b7` is the 7 of a symbol, `7` the 7M, `bb7` the one of C°. */
export const CHORD_SEVENTHS = ['6', 'bb7', 'b7', '7'] as const;
export type ChordSeventh = (typeof CHORD_SEVENTHS)[number];

export const CHORD_TENSIONS = ['b9', '9', '#9', '11', '#11', 'b13', '13'] as const;
export type ChordTension = (typeof CHORD_TENSIONS)[number];

/** What can be added to a base. */
export type ChordOption = ChordSeventh | ChordTension;
/** What a note of a built chord is. */
export type ChordDegree = BaseDegree | ChordOption;

type Ninth = 'b9' | '9' | '#9' | 'b9#9';
type Eleventh = '11' | '#11';
type Thirteenth = 'b13' | '13';

/** Why an option is out. Always a code: the words live in the translation files. */
export type Unavailable =
  | TooManySigns
  /** The chord already has this very note, as `tone`. */
  | { readonly code: 'sameNote'; readonly tone: ChordDegree }
  /** Another name for a sound the chord already has, as `tone`. */
  | { readonly code: 'sameSound'; readonly tone: ChordDegree }
  /** The bb7 belongs to the diminished chord alone. */
  | { readonly code: 'diminishedOnly' };

/**
 * What stays out of each base. These are choices of the first version of the Laboratório, NOT rules of
 * theory: they avoid a repeated note, or two names for one sound, for who is starting. Some are found in
 * real symbols: Cm6(♭5) sounds as C°. Never tell the student that one of them is "wrong".
 */
const CLASHES = {
  major: {},
  minor: { '#9': { code: 'sameSound', tone: 'b3' } },
  diminished: {
    '6': { code: 'sameSound', tone: 'bb7' },
    '#9': { code: 'sameSound', tone: 'b3' },
    '#11': { code: 'sameSound', tone: 'b5' },
  },
  augmented: { b13: { code: 'sameSound', tone: '#5' } },
  sus4: { '11': { code: 'sameNote', tone: '4' } },
  sus2: { '9': { code: 'sameNote', tone: '2' } },
} as const satisfies Record<ChordBase, Partial<Record<ChordOption, Unavailable>>>;

/** The same kind of choice, for the 13 with what takes the place of the seventh. */
const CLASHES_OF_13 = {
  '6': { code: 'sameNote', tone: '6' },
  bb7: { code: 'sameSound', tone: 'bb7' },
} as const satisfies Partial<Record<ChordSeventh, Unavailable>>;

type Clash<B extends ChordBase> = keyof (typeof CLASHES)[B];
type NinthOn<B extends ChordBase> = Exclude<Ninth, Clash<B> | ('#9' extends Clash<B> ? 'b9#9' : never)>;
type SeventhWithout13<B extends ChordBase> = Exclude<'6', Clash<B>> | (B extends 'diminished' ? 'bb7' : never);

type ChordOn<B extends ChordBase> = B extends ChordBase
  ? {
      readonly base: B;
      readonly ninth: NinthOn<B> | null;
      readonly eleventh: Exclude<Eleventh, Clash<B>> | null;
    } & (
      | { readonly seventh: SeventhWithout13<B>; readonly thirteenth: Exclude<'b13', Clash<B>> | null }
      | { readonly seventh: 'b7' | '7' | null; readonly thirteenth: Exclude<Thirteenth, Clash<B>> | null }
    )
  : never;

/** A chord with only what goes together. Get one from `tidyChord` or `toggleOption`, or write it down. */
export type BuiltChord = ChordOn<ChordBase>;

/** Any choice of parts, before `tidyChord`. */
export interface ChordSelection {
  readonly base: ChordBase;
  readonly seventh: ChordSeventh | null;
  readonly ninth: Ninth | null;
  readonly eleventh: Eleventh | null;
  readonly thirteenth: Thirteenth | null;
}

function clashOf(option: ChordOption, { base, seventh }: ChordSelection): Unavailable | undefined {
  if (option === 'bb7' && base !== 'diminished') return { code: 'diminishedOnly' };
  const onBase: Partial<Record<ChordOption, Unavailable>> = CLASHES[base];
  if (onBase[option]) return onBase[option];
  return option === '13' && (seventh === '6' || seventh === 'bb7') ? CLASHES_OF_13[seventh] : undefined;
}

const ninthsOf = (ninth: Ninth | null): ChordTension[] =>
  ninth === 'b9#9' ? ['b9', '#9'] : ninth === null ? [] : [ninth];

/** What was added to the base, from the lowest up. */
export const chordOptions = ({ seventh, ninth, eleventh, thirteenth }: ChordSelection): ChordOption[] =>
  [seventh, ...ninthsOf(ninth), eleventh, thirteenth].filter((option) => option !== null);

/** True when every part of a selection goes with the others. */
export const isBuiltChord = (selection: ChordSelection): selection is BuiltChord =>
  chordOptions(selection).every((option) => !clashOf(option, selection));

/**
 * The chord without what does not go together. The base decides first, then the sixth or seventh, so
 * choosing the 6 takes the 13 out.
 */
export function tidyChord(selection: ChordSelection): BuiltChord {
  const keep = <T extends ChordOption>(option: T | null, chord: ChordSelection): T | null =>
    option !== null && clashOf(option, chord) ? null : option;
  const seventh = keep(selection.seventh, selection);
  const chord = { ...selection, seventh };
  const { ninth } = chord;
  const tidy = {
    ...chord,
    ninth: ninth === 'b9#9' ? (clashOf('#9', chord) ? 'b9' : ninth) : keep(ninth, chord),
    eleventh: keep(chord.eleventh, chord),
    thirteenth: keep(chord.thirteenth, chord),
  } as const;
  if (!isBuiltChord(tidy)) throw new Error(`Chord not tidied: ${JSON.stringify(tidy)}`);
  return tidy;
}

/** The ♭9 and the ♯9 may be together; the natural 9 takes the place of both. */
function toggleNinth(now: Ninth | null, tapped: 'b9' | '9' | '#9'): Ninth | null {
  if (now === tapped) return null;
  if (now === 'b9#9') return tapped === '9' ? '9' : tapped === 'b9' ? '#9' : 'b9';
  return now === null || now === '9' || tapped === '9' ? tapped : 'b9#9';
}

/** The chord after an option is tapped: taken out if it was there; if not, in place of its own kind. */
export function toggleOption(chord: BuiltChord, option: ChordOption): BuiltChord {
  const now: ChordSelection = chord;
  switch (option) {
    case '6':
    case 'bb7':
    case 'b7':
    case '7':
      return tidyChord({ ...now, seventh: now.seventh === option ? null : option });
    case 'b9':
    case '9':
    case '#9':
      return tidyChord({ ...now, ninth: toggleNinth(now.ninth, option) });
    case '11':
    case '#11':
      return tidyChord({ ...now, eleventh: now.eleventh === option ? null : option });
    case 'b13':
    case '13':
      return tidyChord({ ...now, thirteenth: now.thirteenth === option ? null : option });
  }
}

/** What each note of the chord is, from the root up. */
export const builtChordDegrees = (chord: BuiltChord): ChordDegree[] => [
  ...BASE_DEGREES[chord.base],
  ...chordOptions(chord),
];

/** A note of a built chord: its pitch and what it is. */
export interface BuiltChordTone {
  readonly pitch: PitchedNote;
  readonly degree: ChordDegree;
}

const MIDDLE_OCTAVE = 4;

/** The notes over a root of the middle octave, or undefined when one would need three signs. */
export function builtChordTones(root: Note, chord: BuiltChord): BuiltChordTone[] | undefined {
  const tones: BuiltChordTone[] = [];
  for (const label of builtChordDegrees(chord)) {
    const pitch = spelledAbove({ note: root, octave: MIDDLE_OCTAVE }, degree(label));
    if (!pitch) return undefined;
    tones.push({ pitch, degree: label });
  }
  return tones;
}

/** Why a whole chord cannot be written on a root (to choose a base, a root or a ready chord). */
export const unavailableChord = (root: Note, chord: BuiltChord): TooManySigns | undefined =>
  builtChordTones(root, chord) ? undefined : { code: 'tooManySigns' };

/** Why an option cannot be added to a chord on this root; undefined when it can. */
export function unavailableOption(root: Note, chord: BuiltChord, option: ChordOption): Unavailable | undefined {
  const clash = clashOf(option, chord);
  if (clash) return clash;
  return spelledAbove({ note: root, octave: MIDDLE_OCTAVE }, degree(option)) ? undefined : { code: 'tooManySigns' };
}
