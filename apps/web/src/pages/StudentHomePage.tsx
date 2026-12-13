import { useTranslation } from 'react-i18next';
import { useListMyClassrooms } from '../api/generated';
import { useAuth } from '../auth/AuthProvider';
import { ClassroomList } from '../components/organisms';
import { SignedInTemplate } from '../components/templates';
import { PlayLightningCard } from '../temporary/PlayLightningCard';

/** Student's start screen. The trail and the games grow from here. */
export function StudentHomePage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const classrooms = useListMyClassrooms();

  return (
    <SignedInTemplate title={t('studentHome.greeting', { nickname: user?.nickname ?? '' })}>
      <PlayLightningCard />
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-texto">{t('studentHome.classrooms')}</h2>
        {classrooms.isPending && <p className="text-texto-secundario">{t('common.loading')}</p>}
        {classrooms.data && <ClassroomList classrooms={classrooms.data} />}
      </section>
    </SignedInTemplate>
  );
}
