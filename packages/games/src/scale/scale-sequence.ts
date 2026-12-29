/**
 * The questions of kind `scaleSequence` (Monte a sequência with names, degrees, steps or signs).
 */
import { LETTERS, pitchedNote } from '@clube/theory';
import type { DrawState } from '../drawing';
import type { ScaleItem, ScaleSequenceQuestion } from './questions';

/** A Monte a sequência of T8: the right bank item of each empty place, in order. */
export function scaleSequence(
  state: DrawState,
  q: Omit<ScaleSequenceQuestion, 'kind' | 'index' | 'answer'>,
  rights: readonly ScaleItem[],
): ScaleSequenceQuestion {
  const empty = q.slots.filter((s) => s === null).length;
  if (rights.length !== empty) throw new Error(`${q.ask}: ${rights.length} answers for ${empty} places`);
  const answer = rights.map((item) => q.bank.indexOf(item));
  if (answer.some((i) => i < 0)) throw new Error(`${q.ask}: an answer is not in the bank`);
  return { kind: 'scaleSequence', index: state.index, ...q, answer };
}

/** Every name with no sign, ♯ and ♭ (7 × 3), in the order of the letters: the bank of EM25. */
export const SPELLING_BANK: readonly ScaleItem[] = LETTERS.flatMap((letter) =>
  ([0, 1, -1] as const).map((accidental): ScaleItem => ({ kind: 'name', note: pitchedNote(letter, 4, accidental) })),
);
