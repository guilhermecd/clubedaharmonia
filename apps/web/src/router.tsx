import { createBrowserRouter, type RouteObject } from 'react-router';
import { RequireAuth } from './auth/RequireAuth';
import { LAB_ENABLED } from './lab/enabled';
import { AssignmentsPage } from './pages/AssignmentsPage';
import { ChallengePage } from './pages/ChallengePage';
import { ChallengeRoundPage } from './pages/ChallengeRoundPage';
import { ClassTrailPage } from './pages/ClassTrailPage';
import { ClassroomPage } from './pages/ClassroomPage';
import { ClassroomsPage } from './pages/ClassroomsPage';
import { CreditsPage } from './pages/CreditsPage';
import { HomePage } from './pages/HomePage';
import { LabPage } from './pages/LabPage';
import { NewAssignmentPage } from './pages/NewAssignmentPage';
import { NewClassroomPage } from './pages/NewClassroomPage';
import { PartCardPage } from './pages/PartCardPage';
import { PracticePage } from './pages/PracticePage';
import { PracticeRoundPage } from './pages/PracticeRoundPage';
import { ReviewPage } from './pages/ReviewPage';
import { ReviewRoundPage } from './pages/ReviewRoundPage';
import { SettingsPage } from './pages/SettingsPage';
import { StagePage } from './pages/StagePage';
import { StudentAccessPage } from './pages/StudentAccessPage';
import { StudentHomePage } from './pages/StudentHomePage';
import { StudentReportPage } from './pages/StudentReportPage';
import { TeacherHomePage } from './pages/TeacherHomePage';
import { TeacherLoginPage } from './pages/TeacherLoginPage';
import { TeacherRegisterPage } from './pages/TeacherRegisterPage';
import { TrailsPage } from './pages/TrailsPage';
import { StampsPage } from './pages/StampsPage';
import { TrailPage } from './pages/TrailPage';
import { TrailRoundPage } from './pages/TrailRoundPage';
import { TryCardPage } from './pages/TryCardPage';
import { TryLevelPage } from './pages/TryLevelPage';
import { TryRoundPage } from './pages/TryRoundPage';

/** Every screen of the app. Paths in English, like the rest of the code. */
export const routes: RouteObject[] = [
  { path: '/', element: <HomePage /> },
  { path: '/credits', element: <CreditsPage /> },
  { path: '/teacher/login', element: <TeacherLoginPage /> },
  { path: '/teacher/register', element: <TeacherRegisterPage /> },
  { path: '/student/access', element: <StudentAccessPage /> },
  {
    path: '/settings',
    element: (
      <RequireAuth kind={['student', 'teacher']}>
        <SettingsPage />
      </RequireAuth>
    ),
  },
  {
    path: '/teacher',
    element: (
      <RequireAuth kind="teacher">
        <TeacherHomePage />
      </RequireAuth>
    ),
  },
  {
    path: '/teacher/classrooms',
    element: (
      <RequireAuth kind="teacher">
        <ClassroomsPage />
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
    path: '/teacher/trails',
    element: (
      <RequireAuth kind="teacher">
        <TrailsPage />
      </RequireAuth>
    ),
  },
  {
    path: '/teacher/classrooms/:classroomId/assignments',
    element: (
      <RequireAuth kind="teacher">
        <AssignmentsPage />
      </RequireAuth>
    ),
  },
  {
    path: '/teacher/classrooms/:classroomId/assignments/new',
    element: (
      <RequireAuth kind="teacher">
        <NewAssignmentPage />
      </RequireAuth>
    ),
  },
  {
    path: '/teacher/classrooms/:classroomId/trail',
    element: (
      <RequireAuth kind="teacher">
        <ClassTrailPage />
      </RequireAuth>
    ),
  },
  {
    path: '/teacher/classrooms/:classroomId/try/:substage',
    element: (
      <RequireAuth kind="teacher">
        <TryLevelPage />
      </RequireAuth>
    ),
  },
  {
    path: '/teacher/classrooms/:classroomId/try/:substage/card',
    element: (
      <RequireAuth kind="teacher">
        <TryCardPage />
      </RequireAuth>
    ),
  },
  {
    path: '/teacher/classrooms/:classroomId/try/:substage/play',
    element: (
      <RequireAuth kind="teacher">
        <TryRoundPage />
      </RequireAuth>
    ),
  },
  {
    path: '/teacher/trails/try/:substage',
    element: (
      <RequireAuth kind="teacher">
        <TryLevelPage />
      </RequireAuth>
    ),
  },
  {
    path: '/teacher/trails/try/:substage/card',
    element: (
      <RequireAuth kind="teacher">
        <TryCardPage />
      </RequireAuth>
    ),
  },
  {
    path: '/teacher/trails/try/:substage/play',
    element: (
      <RequireAuth kind="teacher">
        <TryRoundPage />
      </RequireAuth>
    ),
  },
  {
    path: '/teacher/classrooms/:classroomId/students/:studentId',
    element: (
      <RequireAuth kind="teacher">
        <StudentReportPage />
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
  {
    path: '/student/practice',
    element: (
      <RequireAuth kind="student">
        <PracticePage />
      </RequireAuth>
    ),
  },
  {
    path: '/student/practice/play',
    element: (
      <RequireAuth kind="student">
        <PracticeRoundPage />
      </RequireAuth>
    ),
  },
  {
    path: '/student/challenge',
    element: (
      <RequireAuth kind="student">
        <ChallengePage />
      </RequireAuth>
    ),
  },
  {
    path: '/student/challenge/play',
    element: (
      <RequireAuth kind="student">
        <ChallengeRoundPage />
      </RequireAuth>
    ),
  },
  {
    path: '/student/review',
    element: (
      <RequireAuth kind="student">
        <ReviewPage />
      </RequireAuth>
    ),
  },
  {
    path: '/student/review/play',
    element: (
      <RequireAuth kind="student">
        <ReviewRoundPage />
      </RequireAuth>
    ),
  },
  {
    path: '/student/trail',
    element: (
      <RequireAuth kind="student">
        <TrailPage />
      </RequireAuth>
    ),
  },
  {
    path: '/student/stamps',
    element: (
      <RequireAuth kind="student">
        <StampsPage />
      </RequireAuth>
    ),
  },
  {
    path: '/student/trail/:stage',
    element: (
      <RequireAuth kind="student">
        <StagePage />
      </RequireAuth>
    ),
  },
  {
    path: '/student/trail/part/:substage',
    element: (
      <RequireAuth kind="student">
        <PartCardPage />
      </RequireAuth>
    ),
  },
  {
    path: '/student/trail/part/:substage/play',
    element: (
      <RequireAuth kind="student">
        <TrailRoundPage />
      </RequireAuth>
    ),
  },
  // without the build variable there is no such address: it falls on the one below, like any unknown one
  ...(LAB_ENABLED
    ? [
        {
          path: '/lab/:tab?',
          element: (
            <RequireAuth kind={['student', 'teacher']}>
              <LabPage />
            </RequireAuth>
          ),
        },
      ]
    : []),
  { path: '*', element: <HomePage /> },
];

export const createRouter = () => createBrowserRouter(routes);
