import { useTranslation } from 'react-i18next';
import { Icon } from './Icon';

/**
 * idle: can be chosen. pending: chosen, waiting for the API to grade it (stays pressed);
 * waiting: the others meanwhile. After the answer: correct (the right one), wrong (the chosen
 * wrong one), dimmed (the others).
 */
export type AnswerKeyState = 'idle' | 'pending' | 'waiting' | 'correct' | 'wrong' | 'dimmed';

const STATES: Record<AnswerKeyState, string> = {
  idle: 'border-borda bg-superficie text-texto hover:border-primaria',
  pending: 'scale-[0.98] border-primaria bg-superficie text-texto',
  waiting: 'border-borda bg-superficie text-texto',
  correct: 'border-acerto bg-acerto text-texto-sobre-acerto',
  wrong: 'border-fora-borda bg-fora text-texto-sobre-fora',
  dimmed: 'border-borda bg-superficie text-texto opacity-45',
};

/**
 * One answer option (a note name, a figure, an interval).
 * The ✓ and ✗ always show, not only in the color-blind mode: green and grey differ little in lightness.
 */
export function AnswerKey({
  label,
  shortcut,
  state = 'idle',
  onChoose,
}: {
  label: string;
  /** Keyboard shortcut shown in the corner on computers (1 to 4). */
  shortcut?: string;
  state?: AnswerKeyState;
  onChoose: () => void;
}) {
  const { t } = useTranslation();
  const answered = state !== 'idle';
  return (
    <button
      type="button"
      onClick={onChoose}
      disabled={answered}
      aria-busy={state === 'pending' || undefined}
      aria-keyshortcuts={shortcut}
      className={[
        'relative flex h-tecla-resposta w-full items-center justify-center gap-2 rounded-xl border-2 text-[26px] leading-[30px] font-extrabold transition-[color,background-color,border-color,transform] enabled:active:scale-[0.98] disabled:cursor-default md:h-[88px] md:rounded-2xl md:text-[30px] md:leading-[34px]',
        STATES[state],
      ].join(' ')}
    >
      {shortcut && (
        <span aria-hidden="true" className="absolute top-2 left-3 hidden text-sm font-bold opacity-60 md:block">
          {shortcut}
        </span>
      )}
      {state === 'correct' && <Icon name="check" />}
      {state === 'wrong' && <Icon name="cross" />}
      <span>{label}</span>
      {state === 'correct' && <span className="sr-only">({t('round.correctMark')})</span>}
      {state === 'wrong' && <span className="sr-only">({t('round.wrongMark')})</span>}
    </button>
  );
}
