import { findSubstage } from '@clube/games';
import { TRAILS_PATH } from './teacher-paths';

/**
 * Paths of the teacher trying the trail, from a class or, without one, from Trilhas. The level
 * goes in the address, so reloading or going back keeps it; `stage` keeps the list of parts open
 * on the screen they came from.
 */
export const classTrailPath = (classroomId: string, stage?: string) =>
  `/teacher/classrooms/${classroomId}/trail${stage ? `?stage=${stage}` : ''}`;

/** Where trying a part started, and where it ends. */
export const trialExitPath = (classroomId: string | undefined, stage: string) =>
  classroomId ? classTrailPath(classroomId, stage) : `${TRAILS_PATH}?stage=${stage}`;

const tryPath = (classroomId: string | undefined, substage: string) =>
  `${classroomId ? `/teacher/classrooms/${classroomId}` : TRAILS_PATH}/try/${substage}`;

/** Choosing the level. `again`: from the end of a round, so the card was just seen. */
export const tryLevelPath = (classroomId: string | undefined, substage: string, again?: { level: number }) =>
  `${tryPath(classroomId, substage)}${again ? `?level=${again.level}&again=1` : ''}`;

export const tryCardPath = (classroomId: string | undefined, substage: string, level: number) =>
  `${tryPath(classroomId, substage)}/card?level=${level}`;

export const tryPlayPath = (classroomId: string | undefined, substage: string, level: number) =>
  `${tryPath(classroomId, substage)}/play?level=${level}`;

/** Levels of a part (1 for an unknown one). */
export const trialLevels = (substage: string): number => findSubstage(substage)?.substage.levels ?? 1;

/** The level in the address, kept inside the levels of the part. */

export function levelFrom(search: URLSearchParams, levels: number): number {
  const level = Number(search.get('level'));
  return Number.isInteger(level) && level >= 1 && level <= levels ? level : 1;
}
