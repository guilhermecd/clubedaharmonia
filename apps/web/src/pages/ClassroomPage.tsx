import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { useGetClassroom, useGetWeeklyReport, useListClassroomStudents } from '../api/generated';
import { Alert, Heading } from '../components/atoms';
import { InviteCodePanel, StudentList, WeeklyReport } from '../components/organisms';
import { SignedInTemplate } from '../components/templates';

/** One classroom: invite code, this week's report, and students (with a new PIN for whoever forgot theirs). */
export function ClassroomPage() {
  const { t } = useTranslation();
  const { classroomId = '' } = useParams();
  const classroom = useGetClassroom(classroomId);
  const students = useListClassroomStudents(classroomId);
  const report = useGetWeeklyReport(classroomId);
  const back = { to: '/teacher', label: t('classroom.back') };

  if (classroom.isError) {
    return (
      <SignedInTemplate title={t('classroom.notFound')} back={back}>
        <Alert>{t('classroom.notFound')}</Alert>
      </SignedInTemplate>
    );
  }

  return (
    <SignedInTemplate title={classroom.data?.name ?? t('common.loading')} back={back} wide>
      {classroom.data && <InviteCodePanel code={classroom.data.inviteCode} />}
      {report.isError && <Alert>{t('report.loadError')}</Alert>}
      {report.data && classroom.data && <WeeklyReport report={report.data} inviteCode={classroom.data.inviteCode} />}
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
