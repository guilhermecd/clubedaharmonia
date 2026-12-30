/**
 * Keyboards made for the keys a question needs: how many white keys, where they start and end.
 */
import { isBlackKey, keyboard, type Letter, midiOf, pitchedNote, type PitchedNote } from '@clube/theory';
import type { DrawState } from '../drawing';
import { shuffle } from '../random';
import type { KeyboardView } from './questions';

export const viewFrom = (first: PitchedNote, whiteKeys: number, lit: readonly number[] = []): KeyboardView => ({
  first,
  whiteKeys,
  labels: false,
  lit,
});

/** The keys (MIDI) of a keyboard, from the lowest. */
export const keysOfView = (view: KeyboardView): number[] => keyboard(view.first, view.whiteKeys).map((k) => k.midi);

/** The same keyboard with these keys lit. */
export const lighting = (view: KeyboardView, lit: readonly number[]): KeyboardView => ({ ...view, lit });

/** Letters a keyboard may start on (it never cuts a group of black keys): Dó, Mi, Fá, Si. */
const STARTS: readonly Letter[] = ['C', 'E', 'F', 'B'];

/** Letters it may end on: Si, Dó, Mi, Fá. */
const ENDS: readonly Letter[] = ['B', 'C', 'E', 'F'];

/** The white key at or below a key. */
const whiteAtOrBelow = (midi: number) => (isBlackKey(midi) ? midi - 1 : midi);

/**
 * A keyboard holding every key given, with one white key or more past the lowest and the highest
 * ones (its ends never tell where a path ends), from 8 to 15 white keys, starting on Dó, Mi, Fá or
 * Si and ending on Si, Dó, Mi or Fá. The smallest that fits, its margins drawn.
 */
export function windowAround(state: DrawState, keys: readonly number[], maxWhites = 15): KeyboardView {
  const low = whiteAtOrBelow(Math.min(...keys));
  const high = Math.max(...keys);
  const candidates: KeyboardView[] = [];
  for (let first = low - 14; first < low; first++) {
    if (isBlackKey(first)) continue;
    const start = whiteNote(first);
    if (!STARTS.includes(start.note.letter)) continue;
    for (let whites = 8; whites <= maxWhites; whites++) {
      const all = keyboard(start, whites);
      const last = all.at(-1)!;
      if (last.color !== 'white' || !ENDS.includes(last.note!.note.letter)) continue;
      const whitesAbove = all.filter((k) => k.color === 'white' && k.midi > high).length;
      if (whitesAbove < 1 || last.midi <= high) continue;
      candidates.push(viewFrom(start, whites));
      break;
    }
  }
  if (candidates.length === 0) throw new Error(`no keyboard of ${maxWhites} holds ${keys.join(',')}`);
  const fewest = Math.min(...candidates.map((v) => v.whiteKeys));
  // among the smallest (or one key more), not the same keyboard as the last question
  const fitting = shuffle(
    state.random,
    candidates.filter((v) => v.whiteKeys <= fewest + 1),
  );
  const view = fitting.find((v) => midiOf(v.first) !== state.lastFirst) ?? fitting[0]!;
  state.lastFirst = midiOf(view.first);
  return view;
}

/** A keyboard with these keys, never showing the answer by its edges; the first one lit when told. */
export function keysView(state: DrawState, keys: readonly number[], lit: readonly number[] = []): KeyboardView {
  const view = windowAround(state, keys);
  const first = midiOf(view.first);
  const holdsC4 = first <= 60 && first + Math.round((view.whiteKeys * 12) / 7) > 60;
  return { ...view, lit, ...(holdsC4 ? { reference: 60 } : { minimap: true }) };
}

/** The natural note of a white key. */
function whiteNote(midi: number): PitchedNote {
  const names: Readonly<Record<number, Letter>> = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' };
  const letter = names[((midi % 12) + 12) % 12];
  if (!letter) throw new Error(`${midi} is a black key`);
  return pitchedNote(letter, Math.floor(midi / 12) - 1);
}
