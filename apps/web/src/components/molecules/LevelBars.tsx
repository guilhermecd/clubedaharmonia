import { useTranslation } from 'react-i18next';

/**
 * The levels of a part as short bars: done in green, the one being played in blue,
 * the ones still closed in grey. The last level asks more than one good round (`roundsNeeded`), so
 * its bar comes in that many pieces, one painted green for each good round made: "Nível 3 de 3" is
 * not the end while a piece is left. The label says the same in words.
 */
export function LevelBars({
  level,
  levels,
  goodRounds = 0,
  roundsNeeded = 1,
  done = false,
}: {
  level: number;
  levels: number;
  /** Good rounds made on the last level. */
  goodRounds?: number;
  /** Good rounds the last level asks (2, or 3 on the stage review). */
  roundsNeeded?: number;
  done?: boolean;
}) {
  const { t } = useTranslation();
  const onLast = level === levels;
  const label = [
    t('trail.levelOf', { level, total: levels }),
    ...(onLast && !done && roundsNeeded > 1
      ? [t('trail.lastLevelRounds', { done: goodRounds, total: roundsNeeded })]
      : []),
  ].join(', ');
  const color = (n: number) => (done || n < level ? 'bg-acerto' : n === level ? 'bg-primaria' : 'bg-borda');
  return (
    <div className="flex items-center gap-2">
      <span className="text-base leading-6 font-bold text-texto">{t('trail.levelOf', { level, total: levels })}</span>
      <div role="img" aria-label={label} className="flex gap-1.5">
        {Array.from({ length: levels }, (_, i) => {
          const n = i + 1;
          if (n < levels || roundsNeeded <= 1) {
            return <span key={n} data-level={n} className={`h-2.5 w-7 rounded-full ${color(n)}`} />;
          }
          return (
            <span key={n} data-level={n} className="flex gap-1">
              {Array.from({ length: roundsNeeded }, (_, r) => (
                <span
                  key={r}
                  data-round={r + 1}
                  className={`h-2.5 w-5 rounded-full ${onLast && !done && r < goodRounds ? 'bg-acerto' : color(n)}`}
                />
              ))}
            </span>
          );
        })}
      </div>
    </div>
  );
}
