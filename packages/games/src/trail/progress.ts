import { roundsNeededOnLastLevel } from './stages';
import { type PartShape, type ProgressionModel, TRAIL_RULES } from './types';

/** Where a student is inside one part. */
export interface SubstageProgress {
  /** Level being played, from 1. */
  level: number;
  /** Good rounds (8 or more) already made on the last level. */
  goodRounds: number;
  completed: boolean;
}

/** What one finished round did to the part. */
export type RoundOutcome =
  /** Fewer than 8: same level, nothing lost. */
  | 'repeat'
  /** 8 or more on a level that is not the last: the next level opens. */
  | 'levelUp'
  /** 8 or more on the last level, but more good rounds are still needed. */
  | 'goodRound'
  /** The part is finished. */
  | 'substageDone';

/** A part nobody has played yet. */
export const NEW_PROGRESS: SubstageProgress = { level: 1, goodRounds: 0, completed: false };

/**
 * The passing rule of the trail, for one finished round of 10 questions:
 * - 8 or more passes to the next level;
 * - on the last level, the good rounds of the class's model are needed (D11: 2, or 3 on the
 *   stage's closing review; hybrid model: 1, or 2 on the closing review), and they do not need
 *   to be in a row (D17: they add up);
 * - fewer than 8 keeps the level and loses nothing.
 * Abandoned rounds never get here (only finished rounds are applied).
 * A part already finished stays finished. Changing the model keeps the good rounds made.
 */
export function applyRound(
  substage: PartShape,
  progress: SubstageProgress,
  correct: number,
  model: ProgressionModel = 'd11',
): { progress: SubstageProgress; outcome: RoundOutcome } {
  if (progress.completed) return { progress, outcome: 'substageDone' };
  if (correct < TRAIL_RULES.passScore) return { progress, outcome: 'repeat' };
  if (progress.level < substage.levels) {
    return { progress: { level: progress.level + 1, goodRounds: 0, completed: false }, outcome: 'levelUp' };
  }
  const goodRounds = progress.goodRounds + 1;
  if (goodRounds >= roundsNeededOnLastLevel(substage, model)) {
    return { progress: { level: progress.level, goodRounds, completed: true }, outcome: 'substageDone' };
  }
  return { progress: { level: progress.level, goodRounds, completed: false }, outcome: 'goodRound' };
}
