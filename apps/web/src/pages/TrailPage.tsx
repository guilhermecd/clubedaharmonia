import { useTranslation } from 'react-i18next';
import { useGetTrail } from '../api/generated';
import { Alert, ProgressBar } from '../components/atoms';
import { StageMap } from '../components/organisms';
import { StudentTemplate } from '../components/templates';

/** The trail map ("Trilha"): the 12 stages of phase 1 by block. */
export function TrailPage() {
  const { t } = useTranslation();
  const trail = useGetTrail();
  const stages = trail.data?.stages ?? [];
  const done = stages.filter((s) => s.state === 'done').length;

  return (
    <StudentTemplate back={{ to: '/student', label: t('trail.backHome') }} crumb={t('trail.name')}>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">{t('trail.phase1')}</h1>
        {trail.data && (
          <>
            <p className="text-base leading-6 text-texto-secundario">
              {t('trail.phase1Progress', { done, total: stages.length })}
            </p>
            <ProgressBar value={done / stages.length} label={t('trail.phaseBar')} />
          </>
        )}
      </div>
      {trail.isPending && <p className="text-texto-secundario">{t('common.loading')}</p>}
      {trail.isError && <Alert>{t('trail.loadError')}</Alert>}
      {trail.data && <StageMap stages={stages} />}
      <p className="text-base leading-6 text-texto-secundario">{t('trail.mapHint')}</p>
    </StudentTemplate>
  );
}
