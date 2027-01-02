import { type PitchedNote, isBlackKey, midiOf, whiteKeyNote } from '@clube/theory';

/** Never less than an octave on the screen: the keys do not change size while the choices do. */
const FEWEST_KEYS = 8;

/** The white keys from the lowest note, or the one on its left, until the highest. */
export function keysFor(notes: readonly PitchedNote[]): { first: PitchedNote; whiteKeys: number } {
  const midis = notes.map(midiOf);
  const lowest = Math.min(...midis);
  const from = isBlackKey(lowest) ? lowest - 1 : lowest;
  const highest = Math.max(...midis);
  let last = from;
  let whiteKeys = 1;
  while (whiteKeys < FEWEST_KEYS || last < highest) {
    last += isBlackKey(last + 1) ? 2 : 1;
    whiteKeys += 1;
  }
  return { first: whiteKeyNote(from)!, whiteKeys };
}
