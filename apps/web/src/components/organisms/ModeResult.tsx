import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Heading } from '../atoms';
import { AnswerMarks, type QuestionResult, SoundCredits } from '../molecules';
import type { Mistake } from './TrailRoundResult';

/** A number with its words under it ("5 dias seguidos"). */
export interface ResultStat {
  value: number;
  label: string;
}

/**
 * End of a round that is not the trail (Treino livre, Desafio do dia, Revisão): the score,
 * a few numbers, the mistakes (they go to the Revisão) and what to do next. No ranking.
 */
export function ModeResult({
  label,
  correct,
  results,
  time,
  stats = [],
  mistakes,
  primary,
  secondary,
}: {
  /** "Desafio do dia · 13 de dezembro". */
  label: string;
  correct: number;
  results: readonly QuestionResult[];
  /** "1:42". */
  time?: string | undefined;
  stats?: readonly ResultStat[];
  mistakes: readonly Mistake[];
  primary?: { label: string; onClick: () => void } | undefined;
  secondary: { label: string; onClick: () => void };
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  // the start screen, the Revisão and the challenge change after a round
  useEffect(() => void queryClient.invalidateQueries(), [queryClient]);
  const total = results.length;
  const heading =
    correct >= total * 0.8
      ? t('modes.result.great')
      : correct >= total / 2
        ? t('modes.result.good')
        : t('modes.result.keepGoing');

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-5 px-5 py-8">
      <span className="text-base leading-6 font-bold text-texto-secundario">{label}</span>
      <div className="flex flex-col gap-1">
        <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">{heading}</h1>
        <p role="status" className="text-lg leading-7">
          {t('modes.result.score')}{' '}
          <strong className="text-[28px] leading-8 font-extrabold">
            {t('modes.result.scoreValue', { correct, total })}
          </strong>
          {time && <span className="text-texto-secundario"> {t('modes.result.time', { time })}</span>}
        </p>
      </div>
      <AnswerMarks results={results} />
      {stats.length > 0 && (
        <dl className="grid grid-cols-2 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col rounded-2xl border border-borda bg-superficie px-4 py-3">
              <dd className="order-1 text-[28px] leading-8 font-extrabold">{s.value}</dd>
              <dt className="order-2 text-base leading-6 text-texto-secundario">{s.label}</dt>
            </div>
          ))}
        </dl>
      )}
      {mistakes.length > 0 && (
        <section aria-labelledby="to-review" className="flex flex-col gap-2">
          <Heading level={2} size="card" id="to-review">
            {t('modes.result.toReview')}
          </Heading>
          <ul className="flex flex-col gap-1">
            {mistakes.map((m, i) => (
              <li key={i} className="text-base leading-6">
                {t('trail.result.mistakeLine', { right: m.right, chosen: m.chosen })}
              </li>
            ))}
          </ul>
          <p className="text-base leading-6 text-texto-secundario">{t('modes.result.goesToReview')}</p>
        </section>
      )}
      <div className="mt-auto flex flex-col gap-3">
        {primary && (
          <Button variant="accent" fullWidth onClick={primary.onClick}>
            {primary.label}
          </Button>
        )}
        <Button variant={primary ? 'secondary' : 'accent'} fullWidth onClick={secondary.onClick}>
          {secondary.label}
        </Button>
        <SoundCredits className="text-center" />
      </div>
    </main>
  );
}
