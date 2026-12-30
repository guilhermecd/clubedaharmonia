import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon';

/**
 * idle: can be chosen. selected (T1 v2.0): chosen, not yet sent ("Pronto" sends it), and can be changed.
 * pending: sent, waiting for the API to grade it: marked like a chosen one, so it stays in sight
 * while it is checked (never a color of right or wrong before the grade);
 * waiting: the others meanwhile. After the answer: correct (the right one), wrong (the chosen
 * wrong one), dimmed (the others).
 */
export type AnswerKeyState = 'idle' | 'selected' | 'pending' | 'waiting' | 'correct' | 'wrong' | 'dimmed';

const STATES: Record<AnswerKeyState, string> = {
  idle: 'border-borda bg-superficie text-texto hover:border-primaria',
  // the blue of a chosen place (as in Monte a sequência and the keys chosen in silence)
  selected: 'border-primaria bg-item-ativo text-texto ring-4 ring-primaria ring-inset',
  pending: 'scale-[0.98] border-primaria bg-item-ativo text-texto ring-4 ring-primaria ring-inset',
  waiting: 'border-borda bg-superficie text-texto',
  correct: 'border-acerto bg-acerto text-texto-sobre-acerto',
  wrong: 'border-erro bg-erro text-texto-sobre-erro',
  dimmed: 'border-borda bg-superficie text-texto opacity-45',
};

/**
 * One answer option (a note name, a figure, an interval).
 * The ✓ and ✗ always show, not only in the color-blind mode: green and red are the pair the color-blind confuse most.
 */
export function AnswerKey({
  label,
  shortcut,
  state = 'idle',
  onChoose,
  children,
  compact = false,
  plain = false,
  cornerMark = false,
}: {
  /** The words of the option; with `children` they are what screen readers say. */
  label: string;
  /** What the option shows instead of the words: a figure with a name, a drawing. */
  children?: ReactNode;
  /** Smaller words that may wrap, for long options ("Grave ou agudo"). */
  compact?: boolean;
  /** The children already show ✓ and ✗ with the color. */
  plain?: boolean;
  /** ✓ and ✗ in the corner, so a drawing with its name stays in the middle. */
  cornerMark?: boolean;
  /** Keyboard shortcut shown in the corner on computers (1 to 4). */
  shortcut?: string;
  state?: AnswerKeyState;
  onChoose: () => void;
}) {
  const { t } = useTranslation();
  const answered = state !== 'idle' && state !== 'selected';
  const mark = !plain && (state === 'correct' ? 'check' : state === 'wrong' ? 'cross' : undefined);
  return (
    <button
      type="button"
      onClick={onChoose}
      disabled={answered}
      data-state={state}
      aria-pressed={state === 'selected' ? true : undefined}
      aria-busy={state === 'pending' || undefined}
      aria-keyshortcuts={shortcut}
      className={[
        'relative flex min-h-tecla-resposta w-full items-center justify-center gap-2 rounded-xl border-2 px-2 font-extrabold transition-[color,background-color,border-color,transform] enabled:active:scale-[0.98] disabled:cursor-default md:min-h-[88px] md:rounded-2xl',
        compact
          ? 'py-2 text-xl leading-6 md:text-2xl md:leading-7'
          : 'text-[26px] leading-[30px] md:text-[30px] md:leading-[34px]',
        // long words on a phone keep inside the button with their ✓ or ✗
        compact && mark && !cornerMark && !children ? 'max-md:gap-1 max-md:px-1 max-md:text-lg' : '',
        STATES[state],
      ].join(' ')}
    >
      {shortcut && (
        <span aria-hidden="true" className="absolute top-2 left-3 hidden text-sm font-bold opacity-60 md:block">
          {shortcut}
        </span>
      )}
      {mark && cornerMark && (
        <span className="absolute top-2 right-2">
          <Icon name={mark} />
        </span>
      )}
      {mark && !cornerMark && <Icon name={mark} />}
      {children ? (
        <>
          {children}
          <span className="sr-only">{label}</span>
        </>
      ) : (
        <span>{label}</span>
      )}
      {state === 'correct' && <span className="sr-only">({t('round.correctMark')})</span>}
      {state === 'wrong' && <span className="sr-only">({t('round.wrongMark')})</span>}
    </button>
  );
}
