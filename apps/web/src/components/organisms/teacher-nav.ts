import { matchPath } from 'react-router';
import {
  CLASSROOMS_PATH,
  TEACHER_HOME_PATH,
  TRAILS_PATH,
  WEEKLY_REPORT_ID,
  classroomPath,
} from '../../pages/teacher-paths';
import { LAB_ENABLED, LAB_PATH } from '../../lab/enabled';
import type { IconName } from '../atoms';

export type TeacherNavKey = 'home' | 'classrooms' | 'assignments' | 'trails' | 'reports' | 'lab';

export interface TeacherNavItem {
  key: TeacherNavKey;
  icon: IconName;
  to: string;
}

/**
 * The places of the teacher's menu: five, and the Laboratório where it is on. Tarefas and Relatórios are about one classroom: with none
 * yet, they lead to the list, to choose it. Trilhas only shows what exists in the app; the trail of
 * a class is opened from inside the class.
 */
export function teacherNav(classroomId: string | undefined): TeacherNavItem[] {
  const inClass = (rest: string) => (classroomId ? `${classroomPath(classroomId)}${rest}` : CLASSROOMS_PATH);
  return [
    { key: 'home', icon: 'home', to: TEACHER_HOME_PATH },
    { key: 'classrooms', icon: 'people', to: CLASSROOMS_PATH },
    { key: 'assignments', icon: 'task', to: inClass('/assignments') },
    { key: 'trails', icon: 'trail', to: TRAILS_PATH },
    { key: 'reports', icon: 'report', to: inClass(`#${WEEKLY_REPORT_ID}`) },
    ...(LAB_ENABLED ? [{ key: 'lab', icon: 'lab', to: LAB_PATH } as const] : []),
  ];
}

/** The item of the screen at this address: a student's report is in Relatórios, the class's trail in Turmas. */
export function activeNav({ pathname, hash }: { pathname: string; hash: string }): TeacherNavKey | undefined {
  const at = (path: string) => matchPath(path, pathname) !== null;
  if (LAB_ENABLED && at('/lab/*')) return 'lab';
  if (at(TEACHER_HOME_PATH)) return 'home';
  if (at('/teacher/classrooms/:id/assignments/*')) return 'assignments';
  if (at(`${TRAILS_PATH}/*`)) return 'trails';
  if (at('/teacher/classrooms/:id/students/*')) return 'reports';
  if (at('/teacher/classrooms/:id') && hash === `#${WEEKLY_REPORT_ID}`) return 'reports';
  return at('/teacher/classrooms/*') ? 'classrooms' : undefined;
}
