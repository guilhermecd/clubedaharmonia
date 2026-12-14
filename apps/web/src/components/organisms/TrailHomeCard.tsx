import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { TrailPositionDto } from '../../api/generated';
import { Icon, ProgressBar } from '../atoms';
import { stageTitle, substageTitle } from '../../game-text/trail-text';

/**
 * The trail on the student's start screen: the current stage, the part being played and
 * how much of the stage is done. Opens the trail map.
 */
export function TrailHomeCard({ current, totalStages }: { current: TrailPositionDto | null; totalStages: number }) {
  const { t } = useTranslation();
  return (
    <Link
      to="/student/trail"
      className="flex flex-col gap-3 rounded-3xl border border-borda bg-superficie px-5 py-4.5 text-texto transition-colors hover:border-destaque"
    >
      <span className="flex items-center gap-3">
        <Icon name="trail" size={28} />
        <span className="flex flex-1 flex-col">
          <span className="text-xl leading-7 font-bold">{t('trail.trailCardTitle')}</span>
          <span className="text-base leading-6 text-texto-secundario">
            {current
              ? `${t('trail.stageCode', { stage: current.stage, title: stageTitle(t, current.stage) })} · ${t(
                  'trail.stageOf',
                  { number: current.stageNumber, total: totalStages },
                )}`
              : t('trail.allDone')}
          </span>
        </span>
        <Icon name="forward" className="text-texto-secundario" />
      </span>
      {current && (
        <span className="flex flex-col gap-2">
          <span className="text-base leading-6 font-semibold">
            {t('trail.partOf', { number: current.substageNumber, total: current.substageCount })} ·{' '}
            {substageTitle(t, current.substage)}
          </span>
          <ProgressBar
            value={current.doneCount / current.substageCount}
            label={t('trail.partsDone', { done: current.doneCount, total: current.substageCount })}
          />
        </span>
      )}
    </Link>
  );
}
