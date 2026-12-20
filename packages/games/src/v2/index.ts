import type { PlannedQuestion } from '../keyboard/rounds';
import type { TrailQuestion } from '../keyboard/questions';
import { T2_V2 } from '../keyboard/t2-v2';
import { T1_V2 } from '../listen/t1-v2';
import { T3_V2 } from '../staff/t3-v2';
import { T4_V2 } from '../staff/t4-v2';
import { type LevelSpec, type V2Question, drawLevel, evidenceOf } from './rounds';

export * from './rounds';
export { MOVEMENTS, T4_OBJECTIVE_COMPETENCIES } from '../staff/t4-v2';
export { T3_OBJECTIVE_COMPETENCIES, T3_POSSIBLE_COMPETENCIES, stepsOfMovement } from '../staff/t3-v2';
export { T2_FAMILY_COMPETENCIES, T2_OBJECTIVE_COMPETENCIES, T2_PREPARATORY_FAMILIES } from '../keyboard/t2-v2';
export { T1_FAMILY_COMPETENCIES, T1_OBJECTIVE_COMPETENCIES, STATEMENT_PAIRS, rightStatement } from '../listen/t1-v2';

/**
 * The levels of every part of the trail, by part: each level is the recipe of its sheet (content
 * version 2.0, the only one the app plays).
 */
const LEVELS: Readonly<Record<string, readonly LevelSpec[]>> = { ...T1_V2, ...T2_V2, ...T3_V2, ...T4_V2 };

/** The level of a part (from 1), or undefined while it is not built. */
export const levelSpec = (substage: string, level: number): LevelSpec | undefined => LEVELS[substage]?.[level - 1];

/** True when a level of a part is built. */
export const isPlayableLevel = (substage: string, level: number): boolean => levelSpec(substage, level) !== undefined;

/** Levels of a part that are built (0 while none). */
export const levelsOf = (substage: string): number => LEVELS[substage]?.length ?? 0;

/** True when the app has the game of this part (the others show "em breve"). */
export const isPlayableSubstage = (substage: string): boolean => levelsOf(substage) > 0;

/** The part whose levels hold an objective ("T1-O04" → "T1.2"); undefined when none. */
export const partOfObjective = (objective: string): string | undefined =>
  Object.entries(LEVELS).find(([, levels]) => levels.some((l) => l.objective === objective))?.[0];

/**
 * Draws the 10 questions of a trail round with what each one is evidence of: a part, a level
 * (from 1), a seed and the rounds the student already played at that level (the right answers
 * alternate their extra places from round to round). The same four always give the same round.
 */
export function drawEvidencedRound(substage: string, level: number, seed: number, round = 0): V2Question[] {
  const spec = levelSpec(substage, level);
  if (!spec) throw new Error(`No questions for ${substage} level ${level}`);
  return drawLevel(spec, seed, round);
}

/** The 10 questions of a trail round, without their evidence. */
export const drawTrailRound = (substage: string, level: number, seed: number, round = 0): TrailQuestion[] =>
  drawEvidencedRound(substage, level, seed, round).map((q) => q.question);

/** A trail round as it is stored: each question with its part, level and evidence. */
export const plannedTrailRound = (substage: string, level: number, seed: number, round = 0): PlannedQuestion[] =>
  drawEvidencedRound(substage, level, seed, round).map((q) => ({
    substage,
    level,
    question: q.question,
    evidence: evidenceOf(q),
  }));
