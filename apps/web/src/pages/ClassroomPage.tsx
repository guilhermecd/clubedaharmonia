import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useParams } from 'react-router';
import {
  useGetClassToday,
  useGetClassroom,
  useGetCurrentAssignment,
  useGetWeeklyReport,
  useListClassroomStudents,
} from '../api/generated';
import { Alert, ButtonLink, CreateButton, Heading } from '../components/atoms';
import { AssignmentCard, InviteCodePanel, StudentList, TodayCard, WeeklyReport } from '../components/organisms';
import { TeacherTemplate } from '../components/templates';
import { WEEKLY_REPORT_ID } from './teacher-paths';

/**
 * One classroom: invite code, the task and today's challenge, this week's report, the way to
 * the class's trail, and students (with a new PIN for whoever forgot theirs).
 */
export function ClassroomPage() {
  const { t } = useTranslation();
  const { classroomId = '' } = useParams();
  const classroom = useGetClassroom(classroomId);
  const students = useListClassroomStudents(classroomId);
  const report = useGetWeeklyReport(classroomId);
  const assignment = useGetCurrentAssignment(classroomId);
  const today = useGetClassToday(classroomId);
  const { hash, key } = useLocation();
  // "Relatórios" of the menu: once everything above the report has its size
  const settled = !report.isPending && !assignment.isPending && !today.isPending;
  useEffect(() => {
    if (settled && hash === `#${WEEKLY_REPORT_ID}`) document.getElementById(WEEKLY_REPORT_ID)?.scrollIntoView();
  }, [settled, hash, key]);

  if (classroom.isError) {
    return (
      <TeacherTemplate title={t('classroom.notFound')}>
        <Alert>{t('classroom.notFound')}</Alert>
      </TeacherTemplate>
    );
  }

  return (
    <TeacherTemplate
      title={classroom.data?.name ?? t('common.loading')}
      action={
        <div className="flex flex-wrap gap-3">
          <ButtonLink to={`/teacher/classrooms/${classroomId}/trail`}>{t('teaching.classTrail')}</ButtonLink>
          <CreateButton to={`/teacher/classrooms/${classroomId}/assignments/new`}>
            {t('teaching.giveTask')}
          </CreateButton>
        </div>
      }
    >
      {classroom.data && <InviteCodePanel code={classroom.data.inviteCode} />}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-4">
        {assignment.data && <AssignmentCard classroomId={classroomId} assignment={assignment.data.assignment} />}
        {today.data && <TodayCard today={today.data} />}
      </div>
      {/* below the top bar, which stays in view */}
      <div id={WEEKLY_REPORT_ID} className="scroll-mt-20">
        {report.isError && <Alert>{t('report.loadError')}</Alert>}
        {report.data && classroom.data && (
          <WeeklyReport
            report={report.data}
            inviteCode={classroom.data.inviteCode}
            assignment={assignment.data?.assignment ?? null}
          />
        )}
      </div>
      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <Heading level={2} size="section">
            {t('classroom.students')}
          </Heading>
          {students.data && (
            <span className="text-base text-texto-secundario">
              {t('classroom.studentsCount', { count: students.data.length })}
            </span>
          )}
        </div>
        {students.isPending && <p className="text-texto-secundario">{t('common.loading')}</p>}
        {students.data && <StudentList classroomId={classroomId} students={students.data} />}
      </section>
    </TeacherTemplate>
  );
}
