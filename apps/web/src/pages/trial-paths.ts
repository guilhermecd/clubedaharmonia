import { activeVersionOf, findSubstage, levelsInVersion } from '@clube/games';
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

/** `version`: a content version tried before it is switched on (`?version=2.0`). */
const versionQuery = (version?: string) => (version ? `&version=${version}` : '');

export const tryCardPath = (classroomId: string | undefined, substage: string, level: number, version?: string) =>
  `${tryPath(classroomId, substage)}/card?level=${level}${versionQuery(version)}`;

export const tryPlayPath = (classroomId: string | undefined, substage: string, level: number, version?: string) =>
  `${tryPath(classroomId, substage)}/play?level=${level}${versionQuery(version)}`;

/** The level in the address, kept inside the levels of the part. */
/**
 * Levels of a part in the version tried (`?version=2.0`) or the one the stage plays: T1 v2.0 has
 * another number of levels in some parts.
 */
export function trialLevels(substage: string, version: string | null | undefined): number {
  const part = findSubstage(substage)?.substage;
  if (!part) return 1;
  return levelsInVersion(substage, version ?? activeVersionOf(substage.split('.')[0]!), part.levels);
}

export function levelFrom(search: URLSearchParams, levels: number): number {
  const level = Number(search.get('level'));
  return Number.isInteger(level) && level >= 1 && level <= levels ? level : 1;
}
