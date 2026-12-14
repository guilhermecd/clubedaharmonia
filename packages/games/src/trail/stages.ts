import { T1 } from './t1';
import { T2 } from './t2';
import { T3 } from './t3';
import { type Stage, type StageId, type Substage, TRAIL_RULES } from './types';

/** Stages without a sheet yet: on the map with code and title only, "em breve". */
const comingSoon = (id: StageId, block: Stage['block']): Stage => ({ id, block, games: [], substages: [] });

/** The 12 stages of phase 1, in order. */
export const TRAIL: readonly Stage[] = [
  T1,
  T2,
  T3,
  comingSoon('T4', 'A'),
  comingSoon('T5', 'B'),
  comingSoon('T6', 'B'),
  comingSoon('T7', 'C'),
  comingSoon('T8', 'C'),
  comingSoon('T9', 'C'),
  comingSoon('T10', 'C'),
  comingSoon('T11', 'C'),
  comingSoon('T12', 'C'),
];

/** The stage with this code, or undefined. */
export function findStage(id: string): Stage | undefined {
  return TRAIL.find((stage) => stage.id === id);
}

/** The part with this code ("T2.3") and its stage, or undefined. */
export function findSubstage(id: string): { stage: Stage; substage: Substage; index: number } | undefined {
  for (const stage of TRAIL) {
    const index = stage.substages.findIndex((s) => s.id === id);
    if (index >= 0) return { stage, substage: stage.substages[index]!, index };
  }
  return undefined;
}

/** The stage after this one, or undefined after T12. */
export function nextStage(id: string): Stage | undefined {
  const index = TRAIL.findIndex((stage) => stage.id === id);
  return index >= 0 ? TRAIL[index + 1] : undefined;
}

/** Good rounds needed on the last level of a part: 3 on the closing review, 2 elsewhere. */
export function roundsNeededOnLastLevel(substage: Substage): number {
  return substage.finalRoundsToPass ?? TRAIL_RULES.roundsOnLastLevel;
}

/** Fewest rounds to finish a part: one per level, plus the extra good rounds on the last one. */
export function minimumRounds(substage: Substage): number {
  return substage.levels - 1 + roundsNeededOnLastLevel(substage);
}

/** Parts that count for finishing the stage (those whose sounds are ready). */
export function readySubstages(stage: Stage): Substage[] {
  return stage.substages.filter((s) => s.assetsReady);
}
