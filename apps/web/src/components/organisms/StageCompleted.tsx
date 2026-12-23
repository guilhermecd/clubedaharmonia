import { STAGE_IDS } from '@clube/games';
import { useTranslation } from 'react-i18next';
import type { TrailOutcomeDto } from '../../api/generated';
import { Button, Icon } from '../atoms';
import { EarnedStamp, SoundCredits } from '../molecules';
import { stageTitle } from '../../game-text/trail-text';

/**
 * A stage is done ("Etapa liberada"): the stages so far with ✓, the next one as new
 * (or "em breve" while it has no parts), and the rounds the stage took. The stamp of the last part
 * right under the title, only when the API says this round earned it.
 */
export function StageCompleted({
  outcome,
  onStartNext,
  onHome,
}: {
  outcome: TrailOutcomeDto;
  onStartNext: () => void;
  onHome: () => void;
}) {
  const { t } = useTranslation();
  const index = STAGE_IDS.indexOf(outcome.stage as (typeof STAGE_IDS)[number]);
  const nextReady = Boolean(outcome.nextStage && outcome.nextStageReady);
  const shown = STAGE_IDS.slice(Math.max(0, index - 1), index + 2);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-5 py-8">
      <span className="text-base leading-6 font-bold text-texto-secundario">
        {t('trail.result.stageDoneLabel', { stage: outcome.stage })}
      </span>
      <div className="flex flex-col gap-2">
        <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">
          {outcome.nextStage && outcome.nextStageReady
            ? t('trail.result.stageOpened', { stage: outcome.nextStage })
            : t('trail.result.stageOpenedSoon', { stage: outcome.stage })}
        </h1>
        {outcome.nextStage && (
          <p className="text-lg leading-7 text-texto-secundario">
            {outcome.nextStageReady
              ? stageTitle(t, outcome.nextStage)
              : t('trail.result.nextComingSoon', { stage: outcome.nextStage })}
          </p>
        )}
      </div>
      {outcome.stampEarned && <EarnedStamp substage={outcome.substage} />}

      <ol className="flex items-center gap-2" aria-label={t('trail.name')}>
        {shown.map((stage) => {
          const isNext = stage === outcome.nextStage;
          const done = !isNext && STAGE_IDS.indexOf(stage) <= index;
          return (
            <li
              key={stage}
              className={`flex flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-3 ${
                done
                  ? 'bg-acerto text-texto-sobre-acerto'
                  : isNext && outcome.nextStageReady
                    ? 'border-[3px] border-destaque text-texto'
                    : 'border-2 border-dashed border-vazio-borda text-texto-secundario'
              }`}
            >
              <span className="text-xl font-extrabold">{stage}</span>
              {done ? (
                <Icon name="check" size={22} />
              ) : (
                <span className="text-base font-bold">
                  {outcome.nextStageReady ? t('trail.result.newMark') : t('trail.comingSoon')}
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <p className="text-lg leading-7">
        {t('trail.result.roundsInStage', { count: outcome.roundsInStage, stage: outcome.stage })}
      </p>

      <div className="mt-auto flex flex-col gap-3">
        {outcome.nextStage && outcome.nextStageReady && (
          <Button variant="accent" fullWidth onClick={onStartNext}>
            {t('trail.result.startStage', { stage: outcome.nextStage })}
          </Button>
        )}
        <Button variant={nextReady ? 'secondary' : 'accent'} fullWidth onClick={onHome}>
          {t('trail.result.backHome')}
        </Button>
        <SoundCredits className="text-center" />
      </div>
    </main>
  );
}
