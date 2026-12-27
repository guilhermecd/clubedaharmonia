import { useTranslation } from 'react-i18next';
import { stageStampLabel, stageTitle, stampLabel, substageTitle } from '../../game-text/trail-text';
import { Stamp } from '../atoms';

/**
 * The sticker the round just earned (Fase 9.2), shown only after the grade, on the result screens:
 * "Nova figurinha!" and the part ("Parte 3 · Toque a nota"). When the same round finished the stage,
 * one card says both: the stage's silver sticker, the part's bronze one tucked beside it, "Novas
 * figurinhas!". Pressed in once, short, without sound; still with `prefers-reduced-motion`. It never
 * holds the buttons back.
 */
export function EarnedStamp({ substage, withStage = false }: { substage: string; withStage?: boolean }) {
  const { t } = useTranslation();
  const stage = substage.split('.')[0]!;
  const part = t('trail.stamps.part', { number: substage.split('.')[1] ?? substage, name: substageTitle(t, substage) });
  return (
    <div
      className="flex flex-wrap items-center gap-4 rounded-3xl border border-borda bg-superficie px-5 py-4"
      data-earned
    >
      {withStage ? (
        <div className="relative flex shrink-0 items-end">
          <Stamp
            tier="stage"
            code={stage}
            size={104}
            label={stageStampLabel(t, stage)}
            className="motion-safe:animate-stamp"
          />
          <Stamp
            code={substage}
            size={72}
            label={stampLabel(t, substage)}
            className="-ml-5 motion-safe:animate-stamp"
          />
        </div>
      ) : (
        <Stamp code={substage} size={112} label={stampLabel(t, substage)} className="motion-safe:animate-stamp" />
      )}
      <div className="flex min-w-40 flex-1 flex-col gap-1">
        <p className="text-xl leading-7 font-bold">
          {t(withStage ? 'trail.stamps.earnedBoth' : 'trail.stamps.earned')}
        </p>
        {withStage && (
          <p className="text-base leading-6 font-semibold">
            {t('trail.stamps.stage', { stage })} · {stageTitle(t, stage)}
          </p>
        )}
        <p className="text-base leading-6 text-texto-secundario">{part}</p>
      </div>
    </div>
  );
}
