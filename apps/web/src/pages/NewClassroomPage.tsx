import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import { useListMySchools } from '../api/generated';
import { Card } from '../components/atoms';
import { CreateClassroomForm } from '../components/organisms';
import { SignedInTemplate } from '../components/templates';

/** Create a classroom, then open it to show the invite code. */
export function NewClassroomPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const schools = useListMySchools();

  if (schools.data?.length === 0) return <Navigate to="/teacher" replace />;

  return (
    <SignedInTemplate title={t('createClassroom.title')} back={{ to: '/teacher', label: t('classroom.back') }}>
      {schools.isPending && <p className="text-texto-secundario">{t('common.loading')}</p>}
      {schools.data && (
        <Card className="max-w-xl">
          <CreateClassroomForm
            schools={schools.data}
            onCreated={(classroom) => void navigate(`/teacher/classrooms/${classroom.id}`, { replace: true })}
          />
        </Card>
      )}
    </SignedInTemplate>
  );
}
