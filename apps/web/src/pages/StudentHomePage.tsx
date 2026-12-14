import { STAGE_IDS } from '@clube/games';
import { useTranslation } from 'react-i18next';
import { useGetTrail } from '../api/generated';
import { useAuth } from '../auth/AuthProvider';
import { Alert } from '../components/atoms';
import { TrailHomeCard } from '../components/organisms';
import { StudentTemplate } from '../components/templates';

/**
 * Student's start screen ("Início"). For now only the trail: Treino livre, Desafio do dia
 * and Revisão join it in part D of the trail task.
 */
export function StudentHomePage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const trail = useGetTrail();

  return (
    <StudentTemplate>
      <div className="flex flex-col gap-1">
        <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">
          {t('trail.greeting', { nickname: user?.nickname ?? '' })}
        </h1>
        <p className="text-lg leading-7 font-medium text-texto-secundario">{t('trail.greetingLine')}</p>
      </div>
      {trail.isPending && <p className="text-texto-secundario">{t('common.loading')}</p>}
      {trail.isError && <Alert>{t('trail.loadError')}</Alert>}
      {trail.data && <TrailHomeCard current={trail.data.current} totalStages={STAGE_IDS.length} />}
    </StudentTemplate>
  );
}
