import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../atoms';

/**
 * Asks before leaving a round that already has answers (Design System: ConfirmarSaida).
 * Phone: panel rising from the bottom, like the feedback. Computer: centered dialog, 420px.
 * "Continuar jogando" (orange) gets the focus; Esc and a click outside also mean "keep playing".
 * The focus stays inside the dialog while it is open.
 */
export function ExitDialog({
  answered,
  onStay,
  onLeave,
}: {
  /** Answers given so far: "Suas 4 respostas ficam guardadas." (the API keeps the round to take up again) */
  answered: number;
  onStay: () => void;
  onLeave: () => void;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const textId = useId();
  const stayRef = useRef<HTMLButtonElement>(null);
  const leaveRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    stayRef.current?.focus();
    return () => previous?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onStay();
        return;
      }
      if (event.key !== 'Tab') return;
      // two buttons: Tab and Shift+Tab move between them and never leave the dialog
      event.preventDefault();
      const next = document.activeElement === stayRef.current ? leaveRef.current : stayRef.current;
      next?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStay]);

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-veu md:items-center md:justify-center">
      {/* click outside = keep playing; on the keyboard, Esc does the same */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div data-testid="exit-backdrop" className="absolute inset-0" onClick={onStay} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={textId}
        className="relative flex w-full flex-col gap-3 rounded-t-3xl bg-fundo px-4 pt-6 pb-8 md:w-[420px] md:rounded-3xl md:p-6"
      >
        <h2 id={titleId} className="text-2xl leading-[30px] font-bold">
          {t('round.exitTitle')}
        </h2>
        <p id={textId} className="text-lg leading-[27px] font-medium">
          {t('round.exitKeeps', { count: answered })}
        </p>
        <div className="mt-2 flex flex-col gap-3">
          <Button ref={stayRef} variant="accent" fullWidth onClick={onStay}>
            {t('round.keepPlaying')}
          </Button>
          <Button ref={leaveRef} variant="ghost" fullWidth onClick={onLeave}>
            {t('round.leave')}
          </Button>
        </div>
      </div>
    </div>
  );
}
