import {
  type Letter,
  type Note,
  type PitchedNote,
  type ScaleType,
  isMode,
  midiOf,
  modeInfo,
  sameNote,
  scaleRun,
  scaleSpelling,
} from '@clube/theory';
import { withLetter } from './pick-note';

/** The scales of each list, in the order of their buttons. */
export const SCALE_FAMILIES = {
  basic: ['major', 'naturalMinor', 'harmonicMinor', 'melodicMinor'],
  modes: ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian'],
} as const satisfies Record<string, readonly ScaleType[]>;
export type ScaleFamily = keyof typeof SCALE_FAMILIES;

export interface Scale {
  readonly tonic: Note;
  readonly type: ScaleType;
}

/** What the screen says besides the scale: why one is less usual, or the mode being compared. */
export type Aside =
  | {
      readonly kind: 'lessUsual';
      /** The buttons it was asked from, so the answer shows next to them. */
      readonly where: 'sign' | 'type';
      readonly scale: Scale;
      readonly doubled: readonly Note[];
      readonly equivalent: Note;
    }
  | { readonly kind: 'comparing'; readonly mode: Scale };

/** What is chosen in the tab Escalas. The scale always has a usual spelling. */
export interface ScalesState extends Scale {
  /** The list on the screen; opening the other one does not change the scale. */
  readonly family: ScaleFamily;
  readonly aside?: Aside;
}

export const CLEAN_SCALES: ScalesState = { tonic: { letter: 'C', accidental: 0 }, type: 'major', family: 'basic' };

const sameScale = (a: Scale, b: Scale) => a.type === b.type && sameNote(a.tonic, b.tonic);

export const isCleanScales = (state: ScalesState): boolean =>
  sameScale(state, CLEAN_SCALES) && state.family === CLEAN_SCALES.family && !state.aside;

export const isUsualScale = ({ tonic, type }: Scale): boolean => scaleSpelling(tonic, type).usual;

/** A scale on the screen, with its list open; whatever was being said goes away. */
const show = ({ tonic, type }: Scale): ScalesState => ({ tonic, type, family: isMode(type) ? 'modes' : 'basic' });

/** A scale asked for by its sign or its type: shown when its spelling is usual, or else explained. */
export function askScale(state: ScalesState, scale: Scale, where: 'sign' | 'type'): ScalesState {
  const { tonic, type, family } = state;
  const spelling = scaleSpelling(scale.tonic, scale.type);
  // its button was on the screen, so its list is the one open
  if (spelling.usual) return { tonic: scale.tonic, type: scale.type, family };
  const { doubled, equivalent } = spelling;
  return { tonic, type, family, aside: { kind: 'lessUsual', where, scale, doubled, equivalent } };
}

/** Another name for the tonic: some sign always gives a usual scale. */
export const chooseTonicLetter = ({ tonic, type, family }: ScalesState, letter: Letter): ScalesState => ({
  tonic: withLetter(tonic, letter, (note) => isUsualScale({ tonic: note, type })),
  type,
  family,
});

export const openFamily = ({ tonic, type }: ScalesState, family: ScaleFamily): ScalesState => ({ tonic, type, family });

/** The usual scale with the same keys as the one explained. */
export const seeEquivalent = (aside: Extract<Aside, { kind: 'lessUsual' }>): ScalesState =>
  show({ tonic: aside.equivalent, type: aside.scale.type });

/** From a mode to the major scale with the same notes, remembering the mode. */
export function compareWithMajor(state: ScalesState): ScalesState {
  const { tonic, type } = state;
  if (!isMode(type)) return state;
  const major = show({ tonic: modeInfo(tonic, type).relativeMajor, type: 'major' });
  return { ...major, aside: { kind: 'comparing', mode: { tonic, type } } };
}

export const backToMode = (aside: Extract<Aside, { kind: 'comparing' }>): ScalesState => show(aside.mode);

/** The octave the scales start in: from Dó♭4 to Si4. */
const OCTAVE = 4;
const tonicOf = ({ tonic }: Scale): PitchedNote => ({ note: tonic, octave: OCTAVE });

/**
 * The eight notes on the screen, always from the lowest. While the melodic minor goes down, they are the
 * ones of the natural.
 */
export const shownNotes = (scale: Scale, goingDown: boolean): PitchedNote[] =>
  goingDown
    ? scaleRun({ ...tonicOf(scale), octave: OCTAVE + 1 }, scale.type, 'down').reverse()
    : scaleRun(tonicOf(scale), scale.type);

export type Step = 'semitone' | 'tone' | 'toneAndHalf';
const STEPS: Readonly<Record<number, Step>> = { 1: 'semitone', 2: 'tone', 3: 'toneAndHalf' };

/** How far each note is from the next. */
export const stepsBetween = (notes: readonly PitchedNote[]): Step[] =>
  notes.slice(1).map((note, i) => STEPS[midiOf(note) - midiOf(notes[i]!)]!);

/** The degrees that tell a mode apart; none for the other scales. */
export const ownDegrees = ({ tonic, type }: Scale): readonly number[] =>
  isMode(type) ? modeInfo(tonic, type).characteristic : [];
