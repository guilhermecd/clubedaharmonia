import { useTranslation } from 'react-i18next';
import { useGetTrail } from '../api/generated';
import { nothingOpen } from '../api/open-trail';
import { Alert, LoadingText, ProgressBar, TextLink } from '../components/atoms';
import { StageMap } from '../components/organisms';
import { StudentTemplate } from '../components/templates';

/** The trail map ("Trilha"): the 12 stages of phase 1 by block, and the way to "Meu álbum musical". */
export function TrailPage() {
  const { t } = useTranslation();
  const trail = useGetTrail();
  const stages = trail.data?.stages ?? [];
  const done = stages.filter((s) => s.state === 'done').length;

  return (
    <StudentTemplate back={{ to: '/student', label: t('trail.backHome') }} crumb={t('trail.name')}>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">{t('trail.phase1')}</h1>
        <p className="text-lg leading-7 text-texto-secundario">{t('trail.goals.phase1')}</p>
        {trail.data && (
          <>
            <p className="text-base leading-6 text-texto-secundario">
              {t('trail.phase1Progress', { done, total: stages.length })}
            </p>
            <ProgressBar value={done / stages.length} label={t('trail.phaseBar')} />
          </>
        )}
      </div>
      {trail.isPending && <LoadingText />}
      {trail.isError && <Alert>{t('trail.loadError')}</Alert>}
      <p className="text-lg leading-7">
        <TextLink to="/student/stamps" className="inline-flex min-h-12 items-center">
          {t('trail.stamps.title')}
        </TextLink>
      </p>
      {trail.data && <StageMap stages={stages} />}
      <p className="text-base leading-6 text-texto-secundario">
        {t(trail.data && nothingOpen(stages) ? 'trail.noneOpen' : 'trail.mapHint')}
      </p>
    </StudentTemplate>
  );
}
