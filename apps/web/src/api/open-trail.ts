import { type Stage, type StageId, readySubstages, trailFor } from '@clube/games';
import { useMemo } from 'react';
import { useGetAvailability } from './generated';

/**
 * The trail of this environment, as the API says (`GET /trail/availability`): the stages it opens
 * with their parts, every other one "em breve". The API decides (`STAGE_AVAILABILITY`: production
 * opens only the authorized stages, which may be none; homologação every built one); the app only shows it.
 * Undefined while it loads or when it fails.
 */
export function useOpenTrail(): readonly Stage[] | undefined {
  const query = useGetAvailability({ query: { staleTime: Infinity } });
  const open = query.data?.stages;
  return useMemo(() => (open ? trailFor(open as StageId[]) : undefined), [open]);
}

/** The stages of a trail a teacher can give as a task (those with parts open). */
export const taskStages = (trail: readonly Stage[]): StageId[] =>
  trail.filter((stage) => readySubstages(stage).length > 0).map((stage) => stage.id);

/** Whether no stage is open in this environment, by the states of a student's map: every one is "em breve". */
export const nothingOpen = (stages: readonly { state: string }[]): boolean =>
  stages.length > 0 && stages.every((stage) => stage.state === 'comingSoon');
