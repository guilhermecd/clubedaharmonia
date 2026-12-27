import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Icon, ListenButton } from '../atoms';

/**
 * Feedback after each answer: seal (✓ green, ~ amber or ✗ red), title, a one-line explanation,
 * "Ouvir" and the orange "Continuar" (the only orange button of the round). Without `onListen`
 * there is no "Ouvir": nothing of the question has a sound (T3 v2.0, a staff without a clef).
 * Phone: panel rising from the bottom. Computer: band at the foot, result left, buttons right.
 * Never red: a mistake shows the right answer in a neutral tone.
 */
export function Feedback({
  result,
  title,
  line,
  onListen,
  onContinue,
}: {
  result: 'correct' | 'partial' | 'wrong';
  title: string;
  line: string;
  onListen?: (() => void) | undefined;
  onContinue: () => void;
}) {
  const { t } = useTranslation();
  const continueRef = useRef<HTMLButtonElement>(null);
  // Enter or Space go on at once; keyboard users never hunt for the button
  useEffect(() => continueRef.current?.focus(), []);
  const correct = result === 'correct';
  const seal = {
    correct: 'bg-acerto text-texto-sobre-acerto',
    partial: 'bg-parcial text-texto-sobre-parcial',
    wrong: 'bg-erro text-texto-sobre-erro',
  }[result];

  return (
    // a phone lying down: in one row, as on a computer, so the keys stay in sight
    <div
      role="status"
      aria-live="polite"
      data-result={result}
      className={[
        'rounded-t-3xl px-4 pt-5 pb-8 deitado:rounded-t-2xl deitado:py-3 md:rounded-none md:border-t md:border-borda md:px-6 md:py-5',
        correct ? 'bg-acerto-fundo' : result === 'partial' ? 'bg-parcial-fundo' : 'bg-superficie',
      ].join(' ')}
    >
      <div className="mx-auto grid max-w-[1040px] grid-cols-[auto_1fr_auto] items-center gap-3 deitado:grid-cols-[auto_1fr_auto_auto] deitado:gap-x-4 deitado:gap-y-0 md:grid-cols-[auto_1fr_auto_auto] md:gap-x-6 md:gap-y-0.5">
        <span
          className={[
            'col-start-1 row-start-1 flex size-10 items-center justify-center rounded-full deitado:row-span-2 md:row-span-2 md:size-12',
            seal,
          ].join(' ')}
        >
          <Icon name={correct ? 'check' : result === 'partial' ? 'partial' : 'cross'} />
        </span>
        <h2 className="col-start-2 row-start-1 text-2xl leading-[30px] font-bold">{title}</h2>
        {onListen && (
          <ListenButton
            label={t('round.listenNote')}
            showLabel={t('round.listen')}
            onListen={onListen}
            className="col-start-3 row-start-1 deitado:row-span-2 md:row-span-2"
          />
        )}
        <p className="col-span-3 row-start-2 text-lg leading-[27px] font-medium deitado:col-span-1 deitado:col-start-2 md:col-span-1 md:col-start-2">
          {line}
        </p>
        <Button
          ref={continueRef}
          variant="accent"
          onClick={onContinue}
          className="col-span-3 row-start-3 deitado:col-span-1 deitado:col-start-4 deitado:row-span-2 deitado:row-start-1 deitado:min-w-[180px] md:col-span-1 md:col-start-4 md:row-span-2 md:row-start-1 md:min-w-[200px]"
        >
          {t('round.continue')}
        </Button>
      </div>
    </div>
  );
}
