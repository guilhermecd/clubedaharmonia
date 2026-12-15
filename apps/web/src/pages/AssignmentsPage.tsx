import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { type AssignmentListItemDto, useListAssignments } from '../api/generated';
import { Alert, CreateButton } from '../components/atoms';
import { AssignmentsTable } from '../components/organisms';
import { TeacherTemplate } from '../components/templates';
import { classroomPath } from './teacher-paths';

/** "Tarefas": every task given to the class, and the way to give another one. */
export function AssignmentsPage() {
  const { t } = useTranslation();
  const { classroomId = '' } = useParams();
  const assignments = useListAssignments<AssignmentListItemDto[], unknown>(classroomId);
  return (
    <TeacherTemplate
      title={t('teaching.tasks.title')}
      subtitle={t('teaching.tasks.subtitle')}
      action={
        <CreateButton to={`${classroomPath(classroomId)}/assignments/new`}>{t('teaching.giveTask')}</CreateButton>
      }
    >
      {assignments.isPending && <p className="text-texto-secundario">{t('common.loading')}</p>}
      {!assignments.data && assignments.isError && <Alert>{t('classroom.notFound')}</Alert>}
      {assignments.data?.length === 0 && (
        <p className="max-w-prose text-texto-secundario">{t('teaching.tasks.none')}</p>
      )}
      {assignments.data && assignments.data.length > 0 && <AssignmentsTable assignments={assignments.data} />}
    </TeacherTemplate>
  );
}
