import { useTranslation } from 'react-i18next';
import { stampLabel, substageTitle } from '../../game-text/trail-text';
import { Stamp } from '../atoms';

/**
 * The stamp the round just earned (gamificação v1), shown only after the grade, on the result
 * screens: "Você ganhou um carimbo!" and the part ("Parte 3 · Toque a nota"). Pressed in once, short, without sound;
 * still with `prefers-reduced-motion`. It never holds the buttons back.
 */
export function EarnedStamp({ substage }: { substage: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-4 rounded-3xl border border-borda bg-superficie px-5 py-4">
      <Stamp substage={substage} size={112} label={stampLabel(t, substage)} className="motion-safe:animate-stamp" />
      <div className="flex flex-col gap-1">
        <p className="text-xl leading-7 font-bold">{t('trail.stamps.earned')}</p>
        <p className="text-base leading-6 text-texto-secundario">
          {t('trail.stamps.part', { number: substage.split('.')[1] ?? substage, name: substageTitle(t, substage) })}
        </p>
      </div>
    </div>
  );
}
