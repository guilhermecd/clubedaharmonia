import { useTranslation } from 'react-i18next';

/**
 * The levels of a part as short bars: done in green, the one being played in blue,
 * the ones still closed in grey. The label says the same in words.
 */
export function LevelBars({ level, levels, done = false }: { level: number; levels: number; done?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2">
      <span className="text-base leading-6 font-bold text-texto">{t('trail.levelOf', { level, total: levels })}</span>
      <div role="img" aria-label={t('trail.levelOf', { level, total: levels })} className="flex gap-1.5">
        {Array.from({ length: levels }, (_, i) => {
          const n = i + 1;
          const color = done || n < level ? 'bg-acerto' : n === level ? 'bg-primaria' : 'bg-borda';
          return <span key={n} data-level={n} className={`h-2.5 w-7 rounded-full ${color}`} />;
        })}
      </div>
    </div>
  );
}
