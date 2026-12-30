import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * The round screen shared by every game, in five bands from top to bottom:
 * 1. bar (RoundBar), 2. question, 3. stimulus (staff, squares, listen button...),
 * 4. answers, 5. feedback.
 * Phone: everything stacked, answers in the lower half (thumb reach), nothing scrolls. When the
 * screen is too short for the feedback (a phone browser's bars take ~180px), the question band
 * scrolls instead of running under the feedback, and it scrolls to the answers when the feedback
 * opens, so the marked answers stay just above it.
 * Computer (≥ 760px): up to 1040px wide, stimulus on the left, answers on the right.
 * The answer on its way (`status`, `busy`): the band of the feedback says how the sending goes
 * ("Conferindo sua resposta…", no connection) until the feedback takes its place, in a region
 * screen readers follow; the answers say they are busy.
 */
export function RoundTemplate({
  bar,
  note,
  stageLabel,
  question,
  questionHint,
  stimulus,
  answers,
  answersHint,
  feedback,
  status,
  busy = false,
  dialog,
  wideAnswers = false,
  tight = false,
  beside = false,
}: {
  bar: ReactNode;
  /** Small line above the stage tag: how this round is played ("Modo professor..."). */
  note?: string | undefined;
  /** Stage tag, such as "Etapa T3 · Clave de sol". */
  stageLabel: string;
  question: ReactNode;
  /** A short help line under the question. */
  questionHint?: string | undefined;
  stimulus?: ReactNode;
  answers: ReactNode;
  /** Short note under the answers, shown on computers only (keyboard shortcuts). */
  answersHint?: string | undefined;
  /** Feedback panel after an answer. */
  feedback?: ReactNode;
  /** How the answer on its way is doing (`SendStatus`), in the feedback's place until it comes. */
  status?: ReactNode;
  /** An answer is on its way to the API: the answers are busy. */
  busy?: boolean;
  /** A dialog over the round, such as the exit confirmation. */
  dialog?: ReactNode;
  /** On computers, the answers take the whole width under the question (a two-octave keyboard). */
  wideAnswers?: boolean;
  /**
   * A tall round after the answer: phones drop the stage tag and the line on how the round is
   * played, and keep less room above the answers, so the feedback covers nothing (T4.7: a wrong
   * Si5 shows the note asked above the staff, the key tapped below it and 3 lines of feedback).
   */
  tight?: boolean;
  /**
   * On a phone on its side, what is asked and the answers go side by side, so "Pronto" is in sight
   * (with `wideAnswers`, the stimulus goes beside the question, over the keyboard).
   */
  beside?: boolean;
}) {
  const { t } = useTranslation();
  const columns = beside && !wideAnswers;
  const stimulusBeside = beside && wideAnswers;
  const mainRef = useRef<HTMLElement>(null);
  const hasFeedback = Boolean(feedback);
  // the band of the sending (when it says something) takes room like the feedback: the answers stay in sight
  const bandRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const main = mainRef.current;
    if (main && (hasFeedback || bandRef.current?.hasChildNodes())) main.scrollTop = main.scrollHeight;
  });
  return (
    <div className="flex h-dvh flex-col overflow-hidden md:h-auto md:min-h-dvh md:overflow-visible">
      <header className="md:border-b md:border-borda">
        <div className="mx-auto max-w-[1040px] pt-2 pr-4 pl-2 md:px-6 md:py-3">{bar}</div>
      </header>
      <main
        ref={mainRef}
        className={`relative mx-auto flex min-h-0 w-full max-w-[1040px] flex-1 flex-col overflow-y-auto px-4 md:flex-row md:flex-wrap md:content-center md:items-center md:overflow-visible md:px-6 ${
          // a question, a drawing, a wide keyboard and "Pronto" in the 800px of a laptop
          wideAnswers ? 'md:gap-6 md:py-5' : 'md:gap-10 md:py-10'
        } ${columns ? 'deitado:flex-row deitado:gap-4' : ''}`}
      >
        <section
          aria-label={t('round.questionRegion')}
          className={`flex min-w-0 flex-col gap-2 md:flex-[1_1_380px] md:gap-4 md:pt-0 ${note ? 'pt-1' : 'pt-5'} deitado:pt-1 ${columns ? 'deitado:flex-1 deitado:basis-0' : ''} ${
            stimulusBeside ? 'deitado:grid deitado:grid-cols-2 deitado:content-start deitado:gap-x-4' : ''
          }`}
        >
          {note && (
            <p
              className={`text-sm leading-5 font-semibold text-texto-secundario deitado:hidden ${tight ? 'max-md:hidden' : ''}`}
            >
              {note}
            </p>
          )}
          <span
            className={`self-start rounded-lg bg-superficie px-2.5 py-1 text-base leading-6 font-semibold text-texto-secundario deitado:hidden ${tight ? 'max-md:hidden' : ''}`}
          >
            {stageLabel}
          </span>
          <h1 className="text-[28px] leading-[34px] font-extrabold tracking-tight md:text-4xl md:leading-[42px]">
            {question}
          </h1>
          {questionHint && <p className="text-base leading-6 text-texto-secundario md:text-lg">{questionHint}</p>}
          {stimulus && (
            <div
              className={`mt-3 md:mt-0 ${stimulusBeside ? 'deitado:col-start-2 deitado:row-span-2 deitado:row-start-1 deitado:mt-0' : ''}`}
            >
              {stimulus}
            </div>
          )}
        </section>
        <div
          className={`flex-1 md:hidden ${tight ? 'min-h-2' : 'min-h-4'} deitado:min-h-1 ${columns ? 'deitado:hidden' : ''}`}
        />
        <section
          aria-label={t('round.answersRegion')}
          aria-busy={busy || undefined}
          className={`flex min-w-0 flex-col gap-3 pb-4 md:pb-0 ${wideAnswers ? 'md:basis-full' : 'md:flex-[1_1_320px]'} ${columns ? 'deitado:flex-1 deitado:basis-0 deitado:pt-1' : ''}`}
        >
          {answers}
          {answersHint && <p className="hidden text-base text-texto-secundario md:block">{answersHint}</p>}
        </section>
      </main>
      {feedback ? (
        <div className="relative z-10">{feedback}</div>
      ) : (
        // always there, so a screen reader says what comes into it
        <div ref={bandRef} aria-live="polite" className="relative z-10">
          {status}
        </div>
      )}
      {dialog}
    </div>
  );
}
