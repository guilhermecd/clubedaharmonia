import { useTranslation } from 'react-i18next';
import type { TrailOutcomeDto } from '../../api/generated';
import { Button } from '../atoms';
import { EarnedStamp, GoalList } from '../molecules';
import { stageGoals, stageTitle } from '../../game-text/trail-text';

/**
 * A stage is done ("Etapa concluída!"): its name, the stickers of the last part and of the stage, in
 * one card (only when the API says this round earned them), what the stage trained (the same goals shown when it started) and the next
 * stage, open (orange border) or "em breve". After the last stage there is no next line.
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
  const next = outcome.nextStage;
  const nextReady = Boolean(next && outcome.nextStageReady);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-5 py-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">{t('trail.result.stageDoneTitle')}</h1>
        <p className="text-lg leading-7 text-texto-secundario">
          {t('trail.stageCode', { stage: outcome.stage, title: stageTitle(t, outcome.stage) })}
        </p>
      </div>
      {outcome.stampEarned && <EarnedStamp substage={outcome.substage} withStage={outcome.stageStampEarned} />}

      <GoalList title={t('trail.goals.stageDoneTitle')} items={stageGoals(t, outcome.stage)} />

      {next &&
        (nextReady ? (
          <p className="flex flex-col rounded-2xl border-[3px] border-destaque px-5 py-4">
            <span className="text-xl leading-7 font-extrabold">{t('trail.result.nextOpened', { stage: next })}</span>
            <span className="text-lg leading-7 text-texto-secundario">{stageTitle(t, next)}</span>
          </p>
        ) : (
          <p className="rounded-2xl border-2 border-dashed border-vazio-borda px-5 py-4 text-lg leading-7 text-texto-secundario">
            {t('trail.result.nextComingSoon', { stage: next })}
          </p>
        ))}

      <div className="mt-auto flex flex-col gap-3">
        {next && nextReady && (
          <Button variant="accent" fullWidth onClick={onStartNext}>
            {t('trail.result.startStage', { stage: next })}
          </Button>
        )}
        <Button variant={nextReady ? 'secondary' : 'accent'} fullWidth onClick={onHome}>
          {t('trail.result.backHome')}
        </Button>
      </div>
    </main>
  );
}
