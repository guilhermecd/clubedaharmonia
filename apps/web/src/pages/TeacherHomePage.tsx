import { useTranslation } from 'react-i18next';
import { useListMyClassrooms } from '../api/generated';
import { useAuth } from '../auth/AuthProvider';
import { ClassroomList } from '../components/organisms';
import { SignedInTemplate } from '../components/templates';

/** Teacher's start screen. The teacher dashboard grows from here. */
export function TeacherHomePage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const classrooms = useListMyClassrooms();

  return (
    <SignedInTemplate title={t('teacherHome.greeting', { name: user?.name ?? '' })}>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-texto">{t('teacherHome.classrooms')}</h2>
        {classrooms.isPending && <p className="text-texto-secundario">{t('common.loading')}</p>}
        {classrooms.data?.length === 0 && <p className="text-texto-secundario">{t('teacherHome.noClassrooms')}</p>}
        {classrooms.data && classrooms.data.length > 0 && <ClassroomList classrooms={classrooms.data} showInviteCode />}
      </section>
    </SignedInTemplate>
  );
}
