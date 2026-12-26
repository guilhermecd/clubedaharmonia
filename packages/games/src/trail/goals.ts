import type { StageId } from './types';

/** An official objective id from the stage sheets, such as `T3-O05`. */
export type ObjectiveId = `${StageId}-O${string}`;

/** `T1-O02` … `T1-O10`. */
function span(stage: StageId, from: number, to: number): ObjectiveId[] {
  return Array.from({ length: to - from + 1 }, (_, i) => `${stage}-O${String(from + i).padStart(2, '0')}` as const);
}
const one = (stage: StageId, ...numbers: number[]): ObjectiveId[] => numbers.flatMap((n) => span(stage, n, n));

/**
 * The goals the student sees on the trail ("Nesta etapa você vai treinar"), by translation key, with
 * the official objectives each text sums up. The texts live in `packages/i18n` (`trail.goals`); the
 * objectives are declared in each stage's `docs/trilha/<stage>/CONFIGURACAO.yaml` (and described in
 * its sheet). `goals.test.ts` checks that every built stage has 2 to 4 items, every playable part its
 * sentence, and that every id here exists in the CONFIGURACAO.yaml of its stage.
 * The ids never reach the screen.
 */
export const GOAL_SOURCES = {
  'trail.goals.stages.T1.1': one('T1', 1),
  'trail.goals.stages.T1.2': span('T1', 2, 10),
  'trail.goals.stages.T1.3': span('T1', 11, 16),
  'trail.goals.stages.T1.4': span('T1', 17, 22),
  'trail.goals.parts.T1.1': one('T1', 1),
  'trail.goals.parts.T1.2': span('T1', 2, 6),
  'trail.goals.parts.T1.3': span('T1', 7, 10),
  'trail.goals.parts.T1.4': span('T1', 11, 13),
  'trail.goals.parts.T1.5': span('T1', 14, 16),
  'trail.goals.parts.T1.6': span('T1', 17, 19),
  'trail.goals.parts.T1.7': span('T1', 20, 22),

  'trail.goals.stages.T2.1': [...span('T2', 1, 5), ...one('T2', 12, 13)],
  'trail.goals.stages.T2.2': span('T2', 6, 8),
  'trail.goals.stages.T2.3': span('T2', 9, 11),
  'trail.goals.stages.T2.4': span('T2', 14, 16),
  'trail.goals.parts.T2.1': one('T2', 1),
  'trail.goals.parts.T2.2': one('T2', 2),
  'trail.goals.parts.T2.3': span('T2', 3, 5),
  'trail.goals.parts.T2.4': span('T2', 6, 8),
  'trail.goals.parts.T2.5': span('T2', 9, 11),
  'trail.goals.parts.T2.6': one('T2', 12, 13),
  'trail.goals.parts.T2.7': span('T2', 14, 16),
  'trail.goals.parts.T2.8': one('T2', 17, 18),

  'trail.goals.stages.T3.1': span('T3', 1, 4),
  'trail.goals.stages.T3.2': span('T3', 5, 9),
  'trail.goals.stages.T3.3': span('T3', 10, 12),
  'trail.goals.stages.T3.4': one('T3', 13, 14),
  'trail.goals.parts.T3.1': one('T3', 1, 2),
  'trail.goals.parts.T3.2': one('T3', 3, 4),
  'trail.goals.parts.T3.3': one('T3', 5),
  'trail.goals.parts.T3.4': one('T3', 6, 7),
  'trail.goals.parts.T3.5': one('T3', 8, 9),
  'trail.goals.parts.T3.6': span('T3', 10, 12),
  'trail.goals.parts.T3.7': one('T3', 13, 14),
  'trail.goals.parts.T3.8': one('T3', 15, 16),

  'trail.goals.stages.T4.1': span('T4', 1, 3),
  'trail.goals.stages.T4.2': one('T4', 4, 5),
  'trail.goals.stages.T4.3': one('T4', 6, 7),
  'trail.goals.stages.T4.4': span('T4', 8, 12),
  'trail.goals.parts.T4.1': one('T4', 1),
  'trail.goals.parts.T4.2': one('T4', 2, 3),
  'trail.goals.parts.T4.3': one('T4', 4),
  'trail.goals.parts.T4.4': one('T4', 5),
  'trail.goals.parts.T4.5': one('T4', 6, 7),
  'trail.goals.parts.T4.6': one('T4', 8, 9),
  'trail.goals.parts.T4.7': one('T4', 10, 11),
  'trail.goals.parts.T4.8': one('T4', 12),
  'trail.goals.parts.T4.9': one('T4', 13, 14),

  'trail.goals.stages.T5.1': one('T5', 1),
  'trail.goals.stages.T5.2': [...span('T5', 2, 4), ...one('T5', 10)],
  'trail.goals.stages.T5.3': [...span('T5', 5, 9), ...one('T5', 11)],
  'trail.goals.stages.T5.4': span('T5', 12, 17),
  'trail.goals.parts.T5.1': one('T5', 1),
  'trail.goals.parts.T5.2': span('T5', 2, 4),
  'trail.goals.parts.T5.3': span('T5', 5, 7),
  'trail.goals.parts.T5.4': one('T5', 8, 9),
  'trail.goals.parts.T5.5': one('T5', 10, 11),
  'trail.goals.parts.T5.6': span('T5', 12, 14),
  'trail.goals.parts.T5.7': span('T5', 15, 17),
  'trail.goals.parts.T5.8': one('T5', 18, 19),
} as const satisfies Readonly<Record<string, readonly ObjectiveId[]>>;

/** A translation key of a goal: `trail.goals.stages.T3.2` or `trail.goals.parts.T3.5`. */
export type GoalKey = keyof typeof GOAL_SOURCES;

const GOAL_KEYS = Object.keys(GOAL_SOURCES) as GoalKey[];

/** The keys of the goals of a stage, in order ("Nesta etapa você vai treinar"); empty for a stage without them. */
export function stageGoalKeys(stage: string): GoalKey[] {
  return GOAL_KEYS.filter((key) => key.startsWith(`trail.goals.stages.${stage}.`));
}

/** The key of the sentence of a part ("Nesta parte você vai treinar"), or undefined when it has none. */
export function partGoalKey(substage: string): GoalKey | undefined {
  const key = `trail.goals.parts.${substage}`;
  return key in GOAL_SOURCES ? (key as GoalKey) : undefined;
}
