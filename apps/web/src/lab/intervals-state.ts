import {
  type Letter,
  type Note,
  type PitchedNote,
  WIDE_INTERVALS,
  type WideInterval,
  sameNote,
  wideArrival,
} from '@clube/theory';
import { withLetter } from './pick-note';

/** What tells an interval of the table: its number and its quality. */
export type IntervalKey = Pick<WideInterval, 'number' | 'quality'>;

const isAltered = ({ quality }: IntervalKey) => quality === 'augmented' || quality === 'diminished';
/** The tritone, as 4A and as 5d: the altered intervals that come up the most, so they are in two lists. */
const isTritone = ({ number, quality }: IntervalKey) =>
  (number === 4 && quality === 'augmented') || (number === 5 && quality === 'diminished');
const isCompound = ({ number }: IntervalKey) => number > 8;

/** The intervals of each list, in the order of their buttons. */
export const INTERVAL_LISTS = {
  main: WIDE_INTERVALS.filter((i) => !isCompound(i) && (!isAltered(i) || isTritone(i))),
  altered: WIDE_INTERVALS.filter((i) => !isCompound(i) && isAltered(i)),
  compound: WIDE_INTERVALS.filter(isCompound),
} as const;
export type IntervalList = keyof typeof INTERVAL_LISTS;

/** What is chosen in the tab Intervalos. The note of arrival always exists. */
export interface IntervalsState {
  readonly from: Note;
  readonly interval: WideInterval;
  /** The list on the screen; opening another one does not change the interval. */
  readonly list: IntervalList;
}

export const findInterval = ({ number, quality }: IntervalKey): WideInterval =>
  WIDE_INTERVALS.find((i) => i.number === number && i.quality === quality)!;

export const sameInterval = (a: IntervalKey, b: IntervalKey): boolean =>
  a.number === b.number && a.quality === b.quality;

export const CLEAN_INTERVALS: IntervalsState = {
  from: { letter: 'C', accidental: 0 },
  interval: findInterval({ number: 3, quality: 'major' }),
  list: 'main',
};

export const isCleanIntervals = ({ from, interval, list }: IntervalsState): boolean =>
  sameNote(from, CLEAN_INTERVALS.from) &&
  sameInterval(interval, CLEAN_INTERVALS.interval) &&
  list === CLEAN_INTERVALS.list;

/** The notes start from Dó♭4 to Si♯4. */
const pitched = (note: Note): PitchedNote => ({ note, octave: 4 });

/** The note of arrival from this note, or undefined when its name would need three signs. */
export const arrivalFrom = (from: Note, interval: WideInterval): PitchedNote | undefined =>
  wideArrival(pitched(from), interval);

/** The two notes, departure and arrival. */
export const notesOf = ({ from, interval }: IntervalsState): readonly [PitchedNote, PitchedNote] => [
  pitched(from),
  arrivalFrom(from, interval)!,
];

export const canStartFrom = (note: Note, interval: WideInterval): boolean => arrivalFrom(note, interval) !== undefined;

export const chooseFromLetter = (state: IntervalsState, letter: Letter): IntervalsState => ({
  ...state,
  from: withLetter(state.from, letter, (note) => canStartFrom(note, state.interval)),
});

/** Ledger lines its notes may need over the staff, the same for every interval up to the octave, or past it. */
export const ledgerLinesAbove = ({ interval }: IntervalsState): number => (isCompound(interval) ? 5 : 1);

/** What to say about an interval, as data: the words are in `packages/i18n`. */
export type IntervalHint =
  | { readonly kind: 'unison' }
  /** 4A and 5d: the same keys. */
  | { readonly kind: 'tritone' }
  /** The names counted are the number. */
  | { readonly kind: 'count' }
  | { readonly kind: 'compound'; readonly simple: IntervalKey }
  | {
      readonly kind: 'altered';
      /** A semitone wider or narrower than this quality of the same number. */
      readonly than: 'perfect' | 'major' | 'minor';
      readonly wider: boolean;
      /** The interval of the first list (or the 9ª menor) with the same keys. */
      readonly soundsLike: IntervalKey;
    };

const PERFECT_NUMBERS: readonly number[] = [1, 4, 5, 8];

export function hintOf(interval: WideInterval): IntervalHint {
  const { number, quality, semitones } = interval;
  if (isCompound(interval)) {
    const simple = WIDE_INTERVALS.find((i) => i.number === number - 7 && i.semitones === semitones - 12)!;
    return { kind: 'compound', simple };
  }
  if (number === 1 && quality === 'perfect') return { kind: 'unison' };
  if (isTritone(interval)) return { kind: 'tritone' };
  if (!isAltered(interval)) return { kind: 'count' };
  const wider = quality === 'augmented';
  const than = PERFECT_NUMBERS.includes(number) ? 'perfect' : wider ? 'major' : 'minor';
  const soundsLike = WIDE_INTERVALS.find((i) => !isAltered(i) && i.semitones === semitones)!;
  return { kind: 'altered', than, wider, soundsLike };
}

/** Dó6, the last key of the piano of the trail: past it, the Laboratório needs the higher recordings. */
const HIGH_C = 84;
export const needsHighPiano = (midis: readonly number[]): boolean => midis.some((midi) => midi > HIGH_C);
