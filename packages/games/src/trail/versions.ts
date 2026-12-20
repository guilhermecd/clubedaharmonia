/** The stages whose pedagogical revision 2.0 replaced version 1.0 (T1 to T4). */
export const REVISED_STAGES = ['T1', 'T2', 'T3', 'T4'] as const;
export type RevisedStageId = (typeof REVISED_STAGES)[number];

/**
 * Levels of each part in version 1.0, which the app no longer plays. Kept only to read the
 * progress recorded in 1.0 and to go back to it (`migration.ts`, `levelV2toV1`): the 1.0 code
 * itself stays in the Git history (tag `v1.0-final`).
 */
export const LEVELS_V1: Readonly<Record<string, number>> = {
  'T1.1': 1,
  'T1.2': 6,
  'T1.3': 4,
  'T1.4': 4,
  'T1.5': 3,
  'T1.6': 4,
  'T1.7': 2,
  'T2.1': 1,
  'T2.2': 1,
  'T2.3': 3,
  'T2.4': 3,
  'T2.5': 3,
  'T2.6': 2,
  'T2.7': 3,
  'T2.8': 2,
  'T3.1': 2,
  'T3.2': 2,
  'T3.3': 1,
  'T3.4': 2,
  'T3.5': 2,
  'T3.6': 3,
  'T3.7': 2,
  'T3.8': 2,
  'T4.1': 1,
  'T4.2': 2,
  'T4.3': 1,
  'T4.4': 1,
  'T4.5': 2,
  'T4.6': 2,
  'T4.7': 2,
  'T4.8': 1,
  'T4.9': 2,
};
