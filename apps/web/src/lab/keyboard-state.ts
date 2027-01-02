import { type PitchedNote, isBlackKey, simpleSpellings } from '@clube/theory';
import { type WrittenNote, writtenInOneBar } from './written-notes';

/** What is chosen in the tab Teclado: the keys marked, from the lowest, and how the black ones are written. */
export interface KeyboardState {
  readonly keys: readonly number[];
  readonly blackKeys: 'sharp' | 'flat';
}

/** How many keys can be marked; one more only sounds. */
export const MAX_KEYS = 6;

/** Where the tab starts, and where "Limpar" takes it back. */
export const CLEAN: KeyboardState = { keys: [], blackKeys: 'sharp' };

/** "Comece de um jeito": neighbours, a chord, and the same chord opened. */
export const STARTS = {
  close: [60, 62, 64],
  chord: [60, 64, 67],
  spread: [60, 67, 72],
} as const satisfies Record<string, readonly number[]>;
export type Start = keyof typeof STARTS;

export const isClean = (state: KeyboardState): boolean =>
  state.keys.length === 0 && state.blackKeys === CLEAN.blackKeys;

/** Marks a key or takes its mark off. With six marked, another one changes nothing. */
export function toggleKey(state: KeyboardState, midi: number): KeyboardState {
  if (state.keys.includes(midi)) return { ...state, keys: state.keys.filter((key) => key !== midi) };
  if (state.keys.length >= MAX_KEYS) return state;
  return { ...state, keys: [...state.keys, midi].sort((a, b) => a - b) };
}

export const startFrom = (state: KeyboardState, start: Start): KeyboardState => ({ ...state, keys: STARTS[start] });

/** The start these keys are, if any. */
export const startOf = ({ keys }: KeyboardState): Start | undefined =>
  (Object.keys(STARTS) as Start[]).find((start) => STARTS[start].join() === keys.join());

/** The note of a key: a white one has its own name, a black one is written with the sign chosen. */
export function noteOfKey(midi: number, blackKeys: KeyboardState['blackKeys']): PitchedNote {
  const accidental = !isBlackKey(midi) ? 0 : blackKeys === 'sharp' ? 1 : -1;
  return simpleSpellings(midi).find((p) => p.note.accidental === accidental)!;
}

/** The notes marked, as the staff writes them. */
export const writtenNotes = ({ keys, blackKeys }: KeyboardState): WrittenNote[] =>
  writtenInOneBar(keys.map((midi) => noteOfKey(midi, blackKeys)));
