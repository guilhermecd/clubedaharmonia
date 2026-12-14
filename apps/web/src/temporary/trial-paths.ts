/** TEMPORARY, like TryAsStudent: the round the teacher can try. */
export const LIGHTNING_T3_PATH = '/play/lightning/t3';

/** Where a trial ends: the class it was opened from, or the teacher's start screen. */
export function trialExit(search: URLSearchParams): string {
  const classroom = search.get('classroom');
  return classroom ? `/teacher/classrooms/${encodeURIComponent(classroom)}` : '/teacher';
}
