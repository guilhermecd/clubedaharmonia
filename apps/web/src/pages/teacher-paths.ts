/** The week's report on the classroom page: the menu scrolls to it. */
export const WEEKLY_REPORT_ID = 'weekly-report';

export const TEACHER_HOME_PATH = '/teacher';
export const CLASSROOMS_PATH = '/teacher/classrooms';
export const TRAILS_PATH = '/teacher/trails';
export const NEW_CLASSROOM_PATH = '/teacher/classrooms/new';

export const classroomPath = (classroomId: string) => `${CLASSROOMS_PATH}/${classroomId}`;
