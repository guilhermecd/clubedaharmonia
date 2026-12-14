/**
 * Paths of the teacher trying the trail. The level goes in the address, so reloading or going
 * back keeps it; `stage` keeps the list of parts open on the class's trail.
 */
export const classTrailPath = (classroomId: string, stage?: string) =>
  `/teacher/classrooms/${classroomId}/trail${stage ? `?stage=${stage}` : ''}`;

const tryPath = (classroomId: string, substage: string) => `/teacher/classrooms/${classroomId}/try/${substage}`;

/** Choosing the level. `again`: from the end of a round, so the card was just seen. */
export const tryLevelPath = (classroomId: string, substage: string, again?: { level: number }) =>
  `${tryPath(classroomId, substage)}${again ? `?level=${again.level}&again=1` : ''}`;

export const tryCardPath = (classroomId: string, substage: string, level: number) =>
  `${tryPath(classroomId, substage)}/card?level=${level}`;

export const tryPlayPath = (classroomId: string, substage: string, level: number) =>
  `${tryPath(classroomId, substage)}/play?level=${level}`;

/** The level in the address, kept inside the levels of the part. */
export function levelFrom(search: URLSearchParams, levels: number): number {
  const level = Number(search.get('level'));
  return Number.isInteger(level) && level >= 1 && level <= levels ? level : 1;
}
