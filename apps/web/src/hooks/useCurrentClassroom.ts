import { useEffect } from 'react';
import { matchPath, useLocation } from 'react-router';
import { type ClassroomDto, useGetClassroom } from '../api/generated';
import { ApiError } from '../api/http';

/** Only the id of the last classroom opened on this device, nothing about it. */
const STORAGE_KEY = 'clube.classroom';

/**
 * The teacher's current classroom: the one on screen or, outside a classroom, the last one they
 * opened. A classroom that is gone, or belongs to another teacher who used this device, is
 * forgotten: the API decides.
 */
export function useCurrentClassroom(): { id?: string; name?: string } {
  const { pathname } = useLocation();
  const shown = matchPath('/teacher/classrooms/:classroomId/*', pathname)?.params.classroomId;
  const onScreen = shown === 'new' ? undefined : shown;
  const id = onScreen ?? localStorage.getItem(STORAGE_KEY) ?? undefined;
  const classroom = useGetClassroom<ClassroomDto, unknown>(id ?? '', { query: { enabled: id !== undefined } });
  const loaded = classroom.data?.id;
  const gone = classroom.error instanceof ApiError && classroom.error.status < 500;

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, loaded);
    else if (gone && localStorage.getItem(STORAGE_KEY) === id) localStorage.removeItem(STORAGE_KEY);
  }, [loaded, gone, id]);

  if (!id || gone) return {};
  return { id, ...(classroom.data ? { name: classroom.data.name } : {}) };
}
