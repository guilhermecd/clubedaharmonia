import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import {
  useGetClassToday,
  useGetClassroom,
  useGetCurrentAssignment,
  useGetWeeklyReport,
  useListClassroomStudents,
} from '../api/generated';
import { Alert, Heading } from '../components/atoms';
import { AssignmentCard, InviteCodePanel, StudentList, TodayCard, WeeklyReport } from '../components/organisms';
import { SignedInTemplate } from '../components/templates';
import { TryAsStudent } from '../temporary/TryAsStudent';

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
  const linkButton =
    'inline-flex min-h-12 items-center justify-center rounded-xl px-5 text-base font-bold transition-colors';
  const back = { to: '/teacher', label: t('classroom.back') };

  if (classroom.isError) {
    return (
      <SignedInTemplate title={t('classroom.notFound')} back={back}>
        <Alert>{t('classroom.notFound')}</Alert>
      </SignedInTemplate>
    );
  }

  return (
    <SignedInTemplate
      title={classroom.data?.name ?? t('common.loading')}
      back={back}
      wide
      action={
        <div className="flex flex-wrap gap-3">
          <Link
            to={`/teacher/classrooms/${classroomId}/trail`}
            className={`${linkButton} border-2 border-primaria bg-fundo text-primaria hover:bg-superficie`}
          >
            {t('teaching.classTrail')}
          </Link>
          <Link
            to={`/teacher/classrooms/${classroomId}/assignments/new`}
            className={`${linkButton} bg-destaque text-texto-sobre-destaque hover:bg-destaque-hover`}
          >
            {t('teaching.giveTask')}
          </Link>
        </div>
      }
    >
      {classroom.data && <InviteCodePanel code={classroom.data.inviteCode} />}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {assignment.data && <AssignmentCard classroomId={classroomId} assignment={assignment.data.assignment} />}
        {today.data && <TodayCard today={today.data} />}
      </div>
      <TryAsStudent classroomId={classroomId} />
      {report.isError && <Alert>{t('report.loadError')}</Alert>}
      {report.data && classroom.data && (
        <WeeklyReport
          report={report.data}
          inviteCode={classroom.data.inviteCode}
          assignment={assignment.data?.assignment ?? null}
        />
      )}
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
    </SignedInTemplate>
  );
}
