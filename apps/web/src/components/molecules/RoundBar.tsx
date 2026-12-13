import { useTranslation } from 'react-i18next';
import { Icon } from '../atoms';

export type QuestionResult = 'correct' | 'wrong';

const SEGMENT: Record<QuestionResult | 'current' | 'future', string> = {
  correct: 'bg-acerto',
  wrong: 'bg-fora',
  current: 'bg-primaria',
  future: 'bg-borda',
};

/**
 * Top of every round: exit, one progress segment per question and the "4/10" counter.
 * The timer is off by default (stage 1 plays without a clock); pass `timer` to show it.
 */
export function RoundBar({
  title,
  results,
  current,
  total,
  onExit,
  timer,
}: {
  /** Game name, shown on computers. */
  title?: string;
  /** Result of each answered question, in order. */
  results: readonly QuestionResult[];
  /** Index of the question on screen, from 0. */
  current: number;
  total: number;
  onExit: () => void;
  /** Time left, from 1 (full) to 0. `urgent` in the last 5 seconds. */
  timer?: { fraction: number; urgent: boolean };
}) {
  const { t } = useTranslation();
  const shown = Math.min(current + 1, total);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3 md:gap-4">
        <button
          type="button"
          aria-label={t('round.exit')}
          onClick={onExit}
          className="flex size-toque-min shrink-0 items-center justify-center rounded-xl text-texto-secundario hover:bg-superficie"
        >
          <Icon name="close" />
        </button>
        {title && <span className="hidden shrink-0 text-base font-bold md:inline">{title}</span>}
        <div
          role="progressbar"
          aria-label={t('round.progress', { current: shown, total })}
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={shown}
          className="flex min-w-[120px] flex-1 gap-1 md:gap-1.5"
        >
          {Array.from({ length: total }, (_, i) => {
            const kind = results[i] ?? (i === current ? 'current' : 'future');
            return <div key={i} data-segment={kind} className={`h-barra flex-1 rounded-full ${SEGMENT[kind]}`} />;
          })}
        </div>
        <span className="shrink-0 text-base font-bold text-texto-secundario">
          {t('round.counter', { current: shown, total })}
        </span>
      </div>
      {timer && (
        <div
          role="timer"
          aria-label={t('round.timeLeft')}
          className="ml-[60px] h-barra overflow-hidden rounded-full bg-borda md:ml-16"
        >
          <div
            className={`h-full rounded-full ${timer.urgent ? 'bg-destaque' : 'bg-primaria'}`}
            style={{ width: `${Math.max(0, Math.min(1, timer.fraction)) * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}
