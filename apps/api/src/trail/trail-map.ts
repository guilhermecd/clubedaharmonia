import { type Stage, type Substage, isPlayableSubstage, readySubstages } from '@clube/games';
import type { PartRow } from '../common/open-parts.js';
import type { StageState, TrailStageDto } from './dto/trail.dto.js';

/**
 * Games the app can already play, per part. A part whose game is not here is listed
 * but cannot start a round yet.
 */
export function isPlayable(substage: Substage): boolean {
  return substage.assetsReady && isPlayableSubstage(substage.id);
}

/** The level of a row, or the last one when the part now has fewer levels. */
export const existingLevel = (row: { level: number }, substage: Substage) => Math.min(row.level, substage.levels);

/**
 * The stage the start screen leads to: the stage of the teacher's running task, if it is open
 * and not done; else the stage a teacher opened most recently, for the student or for the class,
 * and that is not done yet (the teacher opened it for the student to go there; of the ones opened
 * together, the first); otherwise the first open stage.
 */
export function currentStageIndex(
  stages: readonly TrailStageDto[],
  rows: readonly PartRow[],
  assignmentStage?: string | undefined,
): number {
  const assigned = stages.findIndex((s) => s.stage === assignmentStage);
  if (assigned >= 0 && stages[assigned]!.state === 'open' && stages[assigned]!.currentNumber !== null) {
    return assigned;
  }
  let latest: { index: number; at: number } | undefined;
  for (const row of rows) {
    if (row.unlockedBy === 'trail' || row.completedAt) continue;
    // the stage of a part is in its code: "T2.3" is in T2
    const index = stages.findIndex((s) => s.stage === row.substage.split('.')[0]);
    if (stages[index]?.state !== 'open' || stages[index]?.currentNumber === null) continue;
    const at = row.createdAt.getTime();
    if (!latest || at > latest.at || (at === latest.at && index < latest.index)) latest = { index, at };
  }
  return latest?.index ?? stages.findIndex((s) => s.state === 'open');
}

/** A stage on the map, from the student's open parts. */
export function stageSummary(stage: Stage, rows: readonly PartRow[]): TrailStageDto {
  const ready = readySubstages(stage);
  const inStage = rows.filter((r) => stage.substages.some((s) => s.id === r.substage));
  const done = new Set(inStage.filter((r) => r.completedAt).map((r) => r.substage));
  const openIds = new Set(inStage.map((r) => r.substage));
  let state: StageState;
  if (ready.length === 0) state = 'comingSoon';
  else if (ready.every((s) => done.has(s.id))) state = 'done';
  else if (inStage.length > 0) state = 'open';
  else state = 'locked';
  const current = stage.substages.findIndex((s) => s.assetsReady && openIds.has(s.id) && !done.has(s.id));
  return {
    stage: stage.id,
    block: stage.block,
    state,
    substageCount: stage.substages.length,
    doneCount: done.size,
    currentNumber: state === 'open' && current >= 0 ? current + 1 : null,
    openedByTeacher: inStage.some((r) => r.unlockedBy !== 'trail'),
  };
}
