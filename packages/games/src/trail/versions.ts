import type { ContentVersion, PartShape } from './types';

/** A part of a stage in one content version: what progression and migration need. */
export interface VersionedPart extends PartShape {
  /** The learning objective of each level, level 1 first (`T4-O12`). */
  readonly objectives: readonly string[];
}

/** The stages whose pedagogical revision 2.0 was approved (T1 to T4). */
export const REVISED_STAGES = ['T1', 'T2', 'T3', 'T4'] as const;
export type RevisedStageId = (typeof REVISED_STAGES)[number];

/**
 * The content version each stage plays. This is the switch of the pedagogical version, separate
 * from the switch that opens a stage to students (`T4_OPEN`). Every stage stays on `1.0` until
 * the owner authorizes its revision; switching back keeps the history (see `migration.ts`).
 */
export const ACTIVE_CONTENT_VERSION: Readonly<Record<RevisedStageId, ContentVersion>> = {
  T1: '1.0',
  T2: '1.0',
  T3: '1.0',
  T4: '1.0',
};

/** The content version a stage plays now; stages without a revision play `1.0`. */
export function activeVersionOf(stageId: string): ContentVersion {
  return (ACTIVE_CONTENT_VERSION as Record<string, ContentVersion>)[stageId] ?? '1.0';
}

const objectives = (stage: string, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `${stage}-O${String(from + i).padStart(2, '0')}`);

const part = (id: string, from: number, to: number, finalRoundsToPass?: number): VersionedPart => {
  const list = objectives(id.split('.')[0]!, from, to);
  return { id, levels: list.length, objectives: list, ...(finalRoundsToPass ? { finalRoundsToPass } : {}) };
};

/**
 * The parts, levels and objectives of revision 2.0 (`CONFIGURACAO.yaml` of each stage's
 * `revisao-v2.0` folder in `docs/trilha`, checked by `versions.test.ts`). Games and questions
 * come with each stage's own phase.
 */
export const STRUCTURE_V2: Readonly<Record<RevisedStageId, readonly VersionedPart[]>> = {
  T1: [
    part('T1.1', 1, 1),
    part('T1.2', 2, 6),
    part('T1.3', 7, 10),
    part('T1.4', 11, 13),
    part('T1.5', 14, 16),
    part('T1.6', 17, 19),
    part('T1.7', 20, 22, 3),
  ],
  T2: [
    part('T2.1', 1, 1),
    part('T2.2', 2, 2),
    part('T2.3', 3, 5),
    part('T2.4', 6, 8),
    part('T2.5', 9, 11),
    part('T2.6', 12, 13),
    part('T2.7', 14, 16),
    part('T2.8', 17, 18, 3),
  ],
  T3: [
    part('T3.1', 1, 2),
    part('T3.2', 3, 4),
    part('T3.3', 5, 5),
    part('T3.4', 6, 7),
    part('T3.5', 8, 9),
    part('T3.6', 10, 12),
    part('T3.7', 13, 14),
    part('T3.8', 15, 16, 3),
  ],
  T4: [
    part('T4.1', 1, 1),
    part('T4.2', 2, 3),
    part('T4.3', 4, 4),
    part('T4.4', 5, 5),
    part('T4.5', 6, 7),
    part('T4.6', 8, 9),
    part('T4.7', 10, 11),
    part('T4.8', 12, 12),
    part('T4.9', 13, 14, 3),
  ],
};

/** A part of revision 2.0 by its code, or undefined. */
export function findPartV2(substageId: string): VersionedPart | undefined {
  const stage = substageId.split('.')[0] as RevisedStageId;
  return STRUCTURE_V2[stage]?.find((p) => p.id === substageId);
}

/**
 * Levels of a part in a content version: 2.0 counts its own (`STRUCTURE_V2`: T1.2 has 5 there, 6
 * in 1.0; T1.7 has 3 there, 2 in 1.0); 1.0 the trail's (`trailLevels`).
 */
export const levelsInVersion = (substage: string, version: string, trailLevels: number): number =>
  version === '2.0' ? (findPartV2(substage)?.levels ?? trailLevels) : trailLevels;
