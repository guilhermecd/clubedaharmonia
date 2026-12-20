import { T2_V2 } from '../keyboard/t2-v2';
import { T1_V2 } from '../listen/t1-v2';
import { T3_V2 } from '../staff/t3-v2';
import { T4_V2 } from '../staff/t4-v2';
import { type LevelSpec, type V2Question, drawLevel } from './rounds';

export * from './rounds';
export { MOVEMENTS, T4_OBJECTIVE_COMPETENCIES } from '../staff/t4-v2';
export { T3_OBJECTIVE_COMPETENCIES, T3_POSSIBLE_COMPETENCIES, stepsOfMovement } from '../staff/t3-v2';
export { T2_FAMILY_COMPETENCIES, T2_OBJECTIVE_COMPETENCIES, T2_PREPARATORY_FAMILIES } from '../keyboard/t2-v2';
export { T1_FAMILY_COMPETENCIES, T1_OBJECTIVE_COMPETENCIES, STATEMENT_PAIRS, rightStatement } from '../listen/t1-v2';

/** The levels of version 2.0 built so far, by part (T4, T3, T2, then T1). */
const LEVELS_V2: Readonly<Record<string, readonly LevelSpec[]>> = { ...T4_V2, ...T3_V2, ...T2_V2, ...T1_V2 };

/** The level of version 2.0 of a part, or undefined while it is not built. */
export const levelSpecV2 = (substage: string, level: number): LevelSpec | undefined => LEVELS_V2[substage]?.[level - 1];

/** True when a level of a part is built in version 2.0. */
export const isPlayableV2 = (substage: string, level: number): boolean => levelSpecV2(substage, level) !== undefined;

/** Levels of a part built in version 2.0 (0 while none). */
export const levelsOfV2 = (substage: string): number => LEVELS_V2[substage]?.length ?? 0;

/** The part of version 2.0 whose levels hold an objective ("T1-O04" → "T1.2"); undefined when none. */
export const partOfObjective = (objective: string): string | undefined =>
  Object.entries(LEVELS_V2).find(([, levels]) => levels.some((l) => l.objective === objective))?.[0];

/**
 * Draws the 10 questions of a trail round of version 2.0: a part, a level (from 1), a seed and
 * the rounds the student already played at that level (the right answers alternate their extra
 * places from round to round). The same four always give the same round.
 */
export function drawTrailRoundV2(substage: string, level: number, seed: number, round = 0): V2Question[] {
  const spec = levelSpecV2(substage, level);
  if (!spec) throw new Error(`No questions of version 2.0 for ${substage} level ${level}`);
  return drawLevel(spec, seed, round);
}
