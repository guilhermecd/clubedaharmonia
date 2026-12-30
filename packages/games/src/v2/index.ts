import type { PlannedQuestion } from '../keyboard/rounds';
import type { TrailQuestion } from '../keyboard/questions';
import { T2_V2 } from '../keyboard/t2-v2';
import { T1_V2 } from '../listen/t1-v2';
import { T3_V2 } from '../staff/t3-v2';
import { T4_V2 } from '../staff/t4-v2';
import { T5_V2 } from '../rhythm/t5-v2';
import { T6_V2 } from '../rhythm/t6-v2';
export { T7_OBJECTIVE_COMPETENCIES } from '../pitch/t7-v2';
import { T7_V2 } from '../pitch/t7-v2';
export { T8_MODALITIES, T8_OBJECTIVE_COMPETENCIES } from '../scale/t8-v2';
import { T8_V2 } from '../scale/t8-v2';
export { T9_FAMILY_OBJECTIVES, T9_MODALITIES, T9_OBJECTIVE_DIMENSIONS } from '../keysig/t9-v2';
import { T9_V2 } from '../keysig/t9-v2';
export { T10_FAMILY_OBJECTIVES, t10Modality, T10_LEVEL_OBJECTIVES, T10_OBJECTIVE_DIMENSIONS } from '../interval/t10-v2';
import { T10_V2 } from '../interval/t10-v2';
import { T11_V2 } from '../scale/t11-v2';
import { T12_V2 } from '../chord/t12-v2';
import { type LevelSpec, type RecentRounds, type V2Question, drawLevel, evidenceOf } from './rounds';

export { t12Dimension, t12Modality, T12_LEVEL_DIMENSIONS } from '../chord/t12-v2';
export { t11Dimension, t11Modality, T11_LEVEL_DIMENSIONS } from '../scale/t11-v2';

export * from './rounds';
export { type QuestionSignatures, answerValues, questionSignatures } from './signature';
export { MOVEMENTS, T4_OBJECTIVE_COMPETENCIES } from '../staff/t4-v2';
export { T5_OBJECTIVE_COMPETENCIES } from '../rhythm/t5-v2';
export { T6_OBJECTIVE_COMPETENCIES } from '../rhythm/t6-v2';
export { T3_OBJECTIVE_COMPETENCIES, T3_POSSIBLE_COMPETENCIES, stepsOfMovement } from '../staff/t3-v2';
export { T2_FAMILY_COMPETENCIES, T2_OBJECTIVE_COMPETENCIES, T2_PREPARATORY_FAMILIES } from '../keyboard/t2-v2';
export { T1_FAMILY_COMPETENCIES, T1_OBJECTIVE_COMPETENCIES, STATEMENT_PAIRS, rightStatement } from '../listen/t1-v2';

/**
 * The levels of every part of the trail, by part: each level is the recipe of its sheet (content
 * version 2.0, the only one the app plays).
 */
const LEVELS: Readonly<Record<string, readonly LevelSpec[]>> = {
  ...T1_V2,
  ...T2_V2,
  ...T3_V2,
  ...T4_V2,
  ...T5_V2,
  ...T6_V2,
  ...T7_V2,
  ...T8_V2,
  ...T9_V2,
  ...T10_V2,
  ...T11_V2,
  ...T12_V2,
};

/** The level of a part (from 1), or undefined while it is not built. */
export const levelSpec = (substage: string, level: number): LevelSpec | undefined => LEVELS[substage]?.[level - 1];

/** True when a level of a part is built. */
export const isPlayableLevel = (substage: string, level: number): boolean => levelSpec(substage, level) !== undefined;

/** Levels of a part that are built (0 while none). */
export const levelsOf = (substage: string): number => LEVELS[substage]?.length ?? 0;

/** Variants of a level (T5-O19: A, B, C), 0 for a level played always the same way. */
export const variantsOf = (substage: string, level: number): number =>
  levelSpec(substage, level)?.variants?.length ?? 0;

/** The names of the variants, in order. */
export const VARIANT_NAMES = ['A', 'B', 'C'] as const;
export type VariantName = (typeof VARIANT_NAMES)[number];

/** True when the app has the game of this part (the others show "em breve"). */
export const isPlayableSubstage = (substage: string): boolean => levelsOf(substage) > 0;

/** The part whose levels hold an objective ("T1-O04" → "T1.2"); undefined when none. */
export const partOfObjective = (objective: string): string | undefined =>
  Object.entries(LEVELS).find(([, levels]) => levels.some((l) => l.objective === objective))?.[0];

/**
 * Draws the 10 questions of a trail round with what each one is evidence of: a part, a level
 * (from 1), a seed, the rounds the student already played at that level (the right answers
 * alternate their extra places from round to round), the good ones among them (a level in
 * variants, T5-O19, plays the variant of the next good round) and, on the trail, the questions of
 * the student's last rounds at the level, which the draw avoids when it can (Fase 11.2). The same
 * inputs always give the same round.
 */
export function drawEvidencedRound(
  substage: string,
  level: number,
  seed: number,
  round = 0,
  goodRounds = 0,
  recent: RecentRounds = [],
): V2Question[] {
  const spec = levelSpec(substage, level);
  if (!spec) throw new Error(`No questions for ${substage} level ${level}`);
  return drawLevel(spec, seed, round, goodRounds, recent);
}

/** The 10 questions of a trail round, without their evidence. */
export const drawTrailRound = (substage: string, level: number, seed: number, round = 0): TrailQuestion[] =>
  drawEvidencedRound(substage, level, seed, round).map((q) => q.question);

/** A trail round as it is stored: each question with its part, level and evidence. */
export const plannedTrailRound = (
  substage: string,
  level: number,
  seed: number,
  round = 0,
  goodRounds = 0,
  recent: RecentRounds = [],
): PlannedQuestion[] =>
  drawEvidencedRound(substage, level, seed, round, goodRounds, recent).map((q) => ({
    substage,
    level,
    question: q.question,
    evidence: evidenceOf(q),
  }));
