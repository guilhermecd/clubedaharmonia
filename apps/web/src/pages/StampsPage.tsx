import { useTranslation } from 'react-i18next';
import { useGetStamps, useGetTrail } from '../api/generated';
import { Alert, LoadingText } from '../components/atoms';
import { AlbumStage } from '../components/organisms';
import { StudentTemplate } from '../components/templates';

/**
 * "Meu álbum musical" (Fase 9.2; the route keeps its name, /student/stamps): a page for each stage
 * the student has reached, with its special sticker and a place for each part. Stages not reached
 * yet have no page: the album never shows what cannot be earned now. No comparison with anyone.
 */
export function StampsPage() {
  const { t } = useTranslation();
  const stamps = useGetStamps();
  const trail = useGetTrail();
  const earned = new Map((stamps.data?.stamps ?? []).map((s) => [s.substage, s.earnedOn]));
  const stageDays = new Map((stamps.data?.stages ?? []).map((s) => [s.stage, s.earnedOn]));
  const reached = (trail.data?.stages ?? []).filter((s) => s.state === 'open' || s.state === 'done');
  const ready = stamps.data && trail.data;

  return (
    <StudentTemplate back={{ to: '/student/trail', label: t('trail.name') }} crumb={t('trail.name')}>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">{t('trail.stamps.title')}</h1>
        <p className="text-lg leading-7 text-texto-secundario">{t('trail.stamps.intro')}</p>
      </div>
      {(stamps.isPending || trail.isPending) && <LoadingText />}
      {(stamps.isError || trail.isError) && <Alert>{t('trail.stamps.loadError')}</Alert>}
      {ready && earned.size === 0 && <p className="text-lg leading-7">{t('trail.stamps.empty')}</p>}
      {ready &&
        reached.map((stage) => (
          <AlbumStage
            key={stage.stage}
            stage={stage.stage}
            parts={stage.substageCount}
            earned={earned}
            stageEarnedOn={stageDays.get(stage.stage)}
          />
        ))}
      {ready && reached.length < (trail.data?.stages.length ?? 0) && (
        <p className="text-base leading-6 text-texto-secundario">{t('trail.stamps.more')}</p>
      )}
    </StudentTemplate>
  );
}
