import { createBrowserRouter, type RouteObject } from 'react-router';
import { RequireAuth } from './auth/RequireAuth';
import { ClassroomPage } from './pages/ClassroomPage';
import { HomePage } from './pages/HomePage';
import { NewClassroomPage } from './pages/NewClassroomPage';
import { StudentAccessPage } from './pages/StudentAccessPage';
import { StudentHomePage } from './pages/StudentHomePage';
import { TeacherHomePage } from './pages/TeacherHomePage';
import { TeacherLoginPage } from './pages/TeacherLoginPage';
import { TeacherRegisterPage } from './pages/TeacherRegisterPage';

/** Every screen of the app. Paths in English, like the rest of the code. */
export const routes: RouteObject[] = [
  { path: '/', element: <HomePage /> },
  { path: '/teacher/login', element: <TeacherLoginPage /> },
  { path: '/teacher/register', element: <TeacherRegisterPage /> },
  { path: '/student/access', element: <StudentAccessPage /> },
  {
    path: '/teacher',
    element: (
      <RequireAuth kind="teacher">
        <TeacherHomePage />
      </RequireAuth>
    ),
  },
  {
    path: '/teacher/classrooms/new',
    element: (
      <RequireAuth kind="teacher">
        <NewClassroomPage />
      </RequireAuth>
    ),
  },
  {
    path: '/teacher/classrooms/:classroomId',
    element: (
      <RequireAuth kind="teacher">
        <ClassroomPage />
      </RequireAuth>
    ),
  },
  {
    path: '/student',
    element: (
      <RequireAuth kind="student">
        <StudentHomePage />
      </RequireAuth>
    ),
  },
  { path: '*', element: <HomePage /> },
];

export const createRouter = () => createBrowserRouter(routes);
