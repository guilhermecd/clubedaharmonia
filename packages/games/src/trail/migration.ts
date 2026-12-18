import { findSubstage } from './stages';
import type { ContentVersion } from './types';
import { findPartV2 } from './versions';

/**
 * Where each level of version 1.0 goes in version 2.0, part by part (level 1 first). Parts not
 * here keep their level numbers (T2, T3 and T4 kept their structure). The T1 map is the one
 * approved in `docs/trilha/T1-o-som/revisao-v2.0/REGISTRO-DE-DECISOES.md` ("Versões e
 * mapeamento de níveis"): it is never a conversion of results into mastery.
 */
export const LEVEL_MAP_V1_TO_V2: Readonly<Record<string, readonly number[]>> = {
  // N1–N5 → N1–N5; N6 (absolute classification, withdrawn) goes into N5
  'T1.2': [1, 2, 3, 4, 5, 5],
  // N1/N2 → N1; N3 → N2; N4 → N3
  'T1.4': [1, 1, 2, 3],
  // N1 → N1; N2/N3 → N2; N4 (no direct equivalent) → N3, never below what was passed
  'T1.6': [1, 2, 2, 3],
};

/** The level of version 2.0 for a level of version 1.0. */
export function levelV1toV2(substageId: string, level: number): number {
  const map = LEVEL_MAP_V1_TO_V2[substageId];
  const levels = findPartV2(substageId)?.levels ?? level;
  return Math.min(map?.[level - 1] ?? map?.at(-1) ?? level, levels);
}

/**
 * The level of version 1.0 for a level of version 2.0, when going back without a saved copy of
 * the 1.0 progress: the first 1.0 level that comes to it (a student who started on 2.0 has
 * passed nothing of 1.0 beyond it).
 */
export function levelV2toV1(substageId: string, level: number): number {
  const map = LEVEL_MAP_V1_TO_V2[substageId];
  const levels = findSubstage(substageId)?.substage.levels ?? level;
  if (!map) return Math.min(level, levels);
  const first = map.indexOf(level);
  if (first >= 0) return first + 1;
  // a level with no 1.0 level of its own: the last 1.0 level before it
  const before = map.filter((to) => to < level).length;
  return Math.max(1, Math.min(before, levels));
}

/** The progress of one student in one part, as kept per content version. */
export interface VersionedProgress {
  readonly substage: string;
  readonly contentVersion: ContentVersion;
  readonly level: number;
  readonly goodRounds: number;
  readonly completed: boolean;
}

/** What moving a part to another content version does to it. */
export type MigrationChange =
  /** Already on that version: nothing to do (running the migration again changes nothing). */
  | 'unchanged'
  /** Finished on the other version: the conquest stays, as history of the version it was made in. */
  | 'keptCompleted'
  /** In progress: moves to the matching level of the other version. */
  | 'moved';

/**
 * Moves one part to another content version. Rules approved on 2026-12-18:
 * - a finished part stays finished, recorded under the version where it was finished, and gives
 *   no evidence of the other version (no mastery is assigned);
 * - a part in progress goes to the matching level (`LEVEL_MAP_V1_TO_V2`), never below content
 *   already passed;
 * - good rounds of one version never count in the other (attempts of different versions are
 *   not mixed): they start at 0, and the caller keeps a copy of the row to restore on the way
 *   back (`saved`), which brings back the good rounds of that version.
 */
export function migrateProgress(
  row: VersionedProgress,
  to: ContentVersion,
  saved?: Pick<VersionedProgress, 'level' | 'goodRounds'>,
): { progress: VersionedProgress; change: MigrationChange } {
  if (row.contentVersion === to) return { progress: row, change: 'unchanged' };
  if (row.completed) return { progress: row, change: 'keptCompleted' };
  const level = saved
    ? saved.level
    : to === '2.0'
      ? levelV1toV2(row.substage, row.level)
      : levelV2toV1(row.substage, row.level);
  return {
    progress: { ...row, contentVersion: to, level, goodRounds: saved?.goodRounds ?? 0 },
    change: 'moved',
  };
}
