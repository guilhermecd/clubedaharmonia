/**
 * The questions of kind `pitch` (Relâmpago and Ache o erro about notes, signs, degrees and key
 * signatures) and what every family that asks one needs to put it together.
 */
import type { PitchedNote } from '@clube/theory';
import { type DrawState, placed } from '../drawing';
import type { PitchAsk, PitchOption, PitchPair, PitchQuestion, PitchVisual } from './questions';

/** A `pitch` question (Relâmpago or Ache o erro of T7). */
export function pitchQuestion(
  state: DrawState,
  ask: PitchAsk,
  visual: PitchVisual | undefined,
  options: readonly PitchOption[],
  correctIndex: number,
  more: Partial<
    Pick<PitchQuestion, 'note' | 'sign' | 'spot' | 'scale' | 'mode' | 'degree' | 'toDegree' | 'direction'>
  > = {},
): PitchQuestion {
  if (correctIndex < 0 || correctIndex >= options.length) throw new Error(`${ask}: no right option`);
  return { kind: 'pitch', index: state.index, ask, ...(visual ? { visual } : {}), options, correctIndex, ...more };
}

/** An Ache o erro of T7: four cards, the wrong one at `want`. */
export function spotQuestion(
  state: DrawState,
  ask: PitchAsk,
  want: number,
  wrong: PitchOption,
  right: readonly PitchOption[],
  more: Partial<Pick<PitchQuestion, 'scale' | 'mode' | 'direction'>> = {},
): PitchQuestion {
  if (right.length !== 3) throw new Error('an Ache o erro has three right cards and one wrong');
  return pitchQuestion(state, ask, undefined, placed(state, want, wrong, right), want, { spot: true, ...more });
}

/** Two notes shown as names, from the first to the second. */
export const pair = (a: PitchedNote, b: PitchedNote): PitchPair => [a, b];
