import { matchPath } from 'react-router';
import { CLASSROOMS_PATH, TEACHER_HOME_PATH, WEEKLY_REPORT_ID, classroomPath } from '../../pages/teacher-paths';
import type { IconName } from '../atoms';

export type TeacherNavKey = 'home' | 'classrooms' | 'assignments' | 'trail' | 'reports';

export interface TeacherNavItem {
  key: TeacherNavKey;
  icon: IconName;
  to: string;
}

/**
 * The five places of the teacher's menu. Tarefas, Trilha and Relatórios are about one classroom:
 * with none yet, they lead to the list, to choose it.
 */
export function teacherNav(classroomId: string | undefined): TeacherNavItem[] {
  const inClass = (rest: string) => (classroomId ? `${classroomPath(classroomId)}${rest}` : CLASSROOMS_PATH);
  return [
    { key: 'home', icon: 'home', to: TEACHER_HOME_PATH },
    { key: 'classrooms', icon: 'people', to: CLASSROOMS_PATH },
    { key: 'assignments', icon: 'task', to: inClass('/assignments/new') },
    { key: 'trail', icon: 'trail', to: inClass('/trail') },
    { key: 'reports', icon: 'report', to: inClass(`#${WEEKLY_REPORT_ID}`) },
  ];
}

/** The item of the screen at this address: a student's report is in Relatórios, trying a part in Trilha. */
export function activeNav({ pathname, hash }: { pathname: string; hash: string }): TeacherNavKey | undefined {
  const at = (path: string) => matchPath(path, pathname) !== null;
  if (at(TEACHER_HOME_PATH)) return 'home';
  if (at('/teacher/classrooms/:id/assignments/*')) return 'assignments';
  if (at('/teacher/classrooms/:id/trail') || at('/teacher/classrooms/:id/try/*')) return 'trail';
  if (at('/teacher/classrooms/:id/students/*')) return 'reports';
  if (at('/teacher/classrooms/:id') && hash === `#${WEEKLY_REPORT_ID}`) return 'reports';
  return at('/teacher/classrooms/*') ? 'classrooms' : undefined;
}
