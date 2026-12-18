import { T1 } from './t1';
import { T2 } from './t2';
import { T3 } from './t3';
import { T4, T4_OPEN } from './t4';
import {
  PILOT_RULES,
  type PartShape,
  type ProgressionModel,
  type Stage,
  type StageId,
  type Substage,
  TRAIL_RULES,
} from './types';

/** Stages without a sheet yet: on the map with code and title only, "em breve". */
const comingSoon = (id: StageId, block: Stage['block']): Stage => ({ id, block, games: [], substages: [] });

/** The 12 stages of phase 1, in order. */
export const TRAIL: readonly Stage[] = [
  T1,
  T2,
  T3,
  T4_OPEN ? T4 : comingSoon('T4', 'A'),
  comingSoon('T5', 'B'),
  comingSoon('T6', 'B'),
  comingSoon('T7', 'C'),
  comingSoon('T8', 'C'),
  comingSoon('T9', 'C'),
  comingSoon('T10', 'C'),
  comingSoon('T11', 'C'),
  comingSoon('T12', 'C'),
];

/**
 * Stages being built: on the map they are still "em breve" (above), and only `findSubstage`
 * knows their parts, so a teacher can try them where the API allows it (`PREVIEW_PARTS`).
 */
export const STAGES_IN_PROGRESS: readonly Stage[] = [T4];

/** The stage with this code, or undefined. */
export function findStage(id: string): Stage | undefined {
  return TRAIL.find((stage) => stage.id === id);
}

/** The part with this code ("T2.3") and its stage, or undefined. */
export function findSubstage(id: string): { stage: Stage; substage: Substage; index: number } | undefined {
  for (const stage of [...TRAIL, ...STAGES_IN_PROGRESS]) {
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

/**
 * Good rounds needed on the last level of a part. D11: 3 on the closing review, 2 elsewhere;
 * hybrid model: 2 on the closing review, 1 elsewhere.
 */
export function roundsNeededOnLastLevel(substage: PartShape, model: ProgressionModel = 'd11'): number {
  if (model === 'pilot') {
    return substage.finalRoundsToPass ? PILOT_RULES.finalReviewRounds : PILOT_RULES.roundsOnLastLevel;
  }
  return substage.finalRoundsToPass ?? TRAIL_RULES.roundsOnLastLevel;
}

/** Fewest rounds to finish a part: one per level, plus the extra good rounds on the last one. */
export function minimumRounds(substage: PartShape, model: ProgressionModel = 'd11'): number {
  return substage.levels - 1 + roundsNeededOnLastLevel(substage, model);
}

/** Parts that count for finishing the stage (those whose sounds are ready). */
export function readySubstages(stage: Stage): Substage[] {
  return stage.substages.filter((s) => s.assetsReady);
}

/** How long a set of parts takes, for a teacher's assignment: from the sheets' levels. */
export interface PartsEstimate {
  parts: number;
  /** Fewest rounds to finish them (every round with 8 or more). */
  rounds: number;
  /** 1.5 to 2 minutes a round, rounded to 5 minutes. */
  minMinutes: number;
  maxMinutes: number;
}

const toFive = (minutes: number) => Math.max(5, Math.round(minutes / 5) * 5);

/** The estimate shown next to the assignment form ("6 partes · cerca de 22 rodadas"). */
export function estimateParts(substageIds: readonly string[]): PartsEstimate {
  const parts = substageIds.map((id) => findSubstage(id)?.substage).filter((s): s is Substage => s !== undefined);
  const rounds = parts.reduce((sum, s) => sum + minimumRounds(s), 0);
  return {
    parts: parts.length,
    rounds,
    minMinutes: rounds === 0 ? 0 : toFive(rounds * 1.5),
    maxMinutes: rounds === 0 ? 0 : toFive(rounds * 2),
  };
}

/**
 * The next part a teacher can open for a student: the first closed part after the one they
 * are on (`currentId`), else the first closed one of the trail. Undefined when all are open.
 */
export function nextClosedPart(openIds: ReadonlySet<string>, currentId?: string | null): Substage | undefined {
  const ready = TRAIL.flatMap(readySubstages);
  const after = ready.findIndex((s) => s.id === currentId) + 1;
  return [...ready.slice(after), ...ready.slice(0, after)].find((s) => !openIds.has(s.id));
}
