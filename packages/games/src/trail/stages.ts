import { T1 } from './t1';
import { T2 } from './t2';
import { T3 } from './t3';
import { T4 } from './t4';
import { T5 } from './t5';
import { T6 } from './t6';
import { T7 } from './t7';
import { T8 } from './t8';
import { T10 } from './t10';
import { T11 } from './t11';
import { T12 } from './t12';
import { T9 } from './t9';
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

/** The 12 stages of phase 1, in order, as built in the code (a stage with no part yet is "em breve"). */
export const STAGES: readonly Stage[] = [T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12];

/**
 * The stages authorized for production by the owner: none until an express decision (30/12/2026;
 * there is no production published yet). Authorizing one is adding it here, in a PR of its own.
 * Built, approved on paper and validated with teachers are other things (`docs/arquitetura.md`).
 */
export const AUTHORIZED_STAGES: readonly StageId[] = [];

/**
 * Which stages an environment opens, chosen by the API's configuration (`STAGE_AVAILABILITY`):
 * `authorized`, for production: only `AUTHORIZED_STAGES`; `implemented`, homologação and
 * development: every stage with a part built, working like the others in every flow (trail,
 * release, tasks, Treino livre, Desafio do dia, reports). Open in homologação is not approved.
 */
export const STAGE_AVAILABILITIES = ['authorized', 'implemented'] as const;
export type StageAvailability = (typeof STAGE_AVAILABILITIES)[number];

/** The stages open under a policy, in trail order; may be none. `authorized`: another list, for the tests. */
export function availableStages(
  policy: StageAvailability,
  authorized: readonly StageId[] = AUTHORIZED_STAGES,
): StageId[] {
  return STAGES.filter((stage) =>
    policy === 'implemented' ? stage.substages.length > 0 : authorized.includes(stage.id),
  ).map((stage) => stage.id);
}

/**
 * The trail with only these stages open: every other one shows as "em breve", with no part, so
 * nothing about it can be released, assigned, played or reported. The one trail every flow of an
 * environment reads (the API's `StageCatalog`; the app asks the API which stages are open).
 */
export function trailFor(open: Iterable<StageId>): readonly Stage[] {
  const ids = new Set(open);
  return STAGES.map((stage) => (ids.has(stage.id) ? stage : comingSoon(stage.id, stage.block)));
}

/** The stage with this code in a trail, or undefined. */
export function findStage(id: string, trail: readonly Stage[]): Stage | undefined {
  return trail.find((stage) => stage.id === id);
}

/**
 * The part with this code ("T2.3") and its stage in a trail, or undefined. Without a trail, any
 * built part: only for its content (title, game, levels), never to decide whether it is open.
 */
export function findSubstage(
  id: string,
  trail: readonly Stage[] = STAGES,
): { stage: Stage; substage: Substage; index: number } | undefined {
  for (const stage of trail) {
    const index = stage.substages.findIndex((s) => s.id === id);
    if (index >= 0) return { stage, substage: stage.substages[index]!, index };
  }
  return undefined;
}

/** The stage after this one in a trail, or undefined after T12. */
export function nextStage(id: string, trail: readonly Stage[]): Stage | undefined {
  const index = trail.findIndex((stage) => stage.id === id);
  return index >= 0 ? trail[index + 1] : undefined;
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

/** Where every student starts: the first ready part of the first open stage. Undefined when no stage is open. */
export function firstOpenPart(trail: readonly Stage[]): { stage: Stage; substage: Substage } | undefined {
  for (const stage of trail) {
    const substage = readySubstages(stage)[0];
    if (substage) return { stage, substage };
  }
  return undefined;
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
export function nextClosedPart(
  trail: readonly Stage[],
  openIds: ReadonlySet<string>,
  currentId?: string | null,
): Substage | undefined {
  const ready = trail.flatMap(readySubstages);
  const after = ready.findIndex((s) => s.id === currentId) + 1;
  return [...ready.slice(after), ...ready.slice(0, after)].find((s) => !openIds.has(s.id));
}
