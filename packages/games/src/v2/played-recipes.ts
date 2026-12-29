/** What the app plays, read back from the levels, for the tests that compare it with the sheets. */
import { STAGES, findStage } from '../trail';
import type { RecipeLine } from '../recipe';
import { levelSpec } from './index';
import type { Family } from './rounds';

/** The recipe of a level, or of one of its variants (0 for A). */
export function playedLines(part: string, level: number, variant = 0): readonly RecipeLine<Family>[] {
  const spec = levelSpec(part, level)!;
  return spec.variants?.[variant] ?? spec.recipe;
}

/** Questions of each family in a recipe, as the sheets write them (`{ B2: 1, M1: 2 }`). */
export function playedCounts(part: string, level: number, variant = 0): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const { id, count } of playedLines(part, level, variant)) counts[id] = (counts[id] ?? 0) + count;
  return counts;
}

/** Every line of every recipe of a stage. */
export const linesOfStage = (stage: string): readonly RecipeLine<Family>[] =>
  findStage(stage, STAGES)!.substages.flatMap(({ id, levels }) =>
    Array.from({ length: levels }, (_, i) => levelSpec(id, i + 1)!).flatMap((spec) => [
      ...spec.recipe,
      ...(spec.variants ?? []).flat(),
    ]),
  );
