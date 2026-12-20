import { type ReactNode, useEffect } from 'react';
import { AnswerKey, type AnswerKeyState } from '../atoms';

/**
 * Up to 4 answer options in a 2×2 grid. Keys 1 to 4 answer on computers.
 * While the API grades the answer, the chosen key stays pressed and none can be chosen.
 * After the answer, the right one shows ✓, the chosen wrong one ✗ and the others fade; one
 * per line on a phone, the others leave, so the feedback has room.
 */
export function AnswerGrid({
  options,
  correctIndex,
  chosenIndex,
  pendingIndex,
  onChoose,
  keyboard = true,
  renderOption,
  columns = 2,
  compact = false,
  plain = false,
  cornerMark = false,
  locked = false,
  selectedIndex,
}: {
  /** The words of each option (also what screen readers say). */
  options: readonly string[];
  /** Draws an option instead of its words: a figure, a line drawing. */
  renderOption?: ((index: number) => ReactNode) | undefined;
  columns?: 1 | 2 | 3;
  /** Smaller words that may wrap. */
  compact?: boolean;
  /** The drawing of each option has its own ✓ and ✗ (a staff that fills the button). */
  plain?: boolean;
  /** ✓ and ✗ in the corner of the button, over a drawing with its name. */
  cornerMark?: boolean;
  /** The right option, known once the answer is graded. */
  correctIndex?: number | undefined;
  /** The chosen option, once graded; undefined while the question is open. */
  chosenIndex?: number | undefined;
  /** The option being graded right now. */
  pendingIndex?: number | undefined;
  onChoose: (index: number) => void;
  /** Keys 1 to 4 answer. Turn off while a dialog is open over the round. */
  keyboard?: boolean;
  /** Nothing can be chosen yet (T3.7: the melody has not played to its end). */
  locked?: boolean;
  /**
   * T1 v2.0: the option chosen and not yet sent ("Pronto" sends it): marked in the blue of a choice,
   * never a result color. The keys 1 to 4 choose it too.
   */
  selectedIndex?: number | undefined;
}) {
  const open = chosenIndex === undefined && pendingIndex === undefined && !locked;

  useEffect(() => {
    if (!open || !keyboard) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const index = Number(event.key) - 1;
      if (Number.isInteger(index) && index >= 0 && index < options.length) onChoose(index);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, keyboard, options.length, onChoose]);

  const stateOf = (index: number): AnswerKeyState => {
    if (open) return index === selectedIndex ? 'selected' : 'idle';
    if (locked) return 'waiting';
    if (chosenIndex === undefined) return index === pendingIndex ? 'pending' : 'waiting';
    if (index === correctIndex) return 'correct';
    if (index === chosenIndex) return 'wrong';
    return 'dimmed';
  };

  return (
    <div
      className={`grid gap-3 ${columns === 1 ? 'grid-cols-1 max-md:[&>[data-state=dimmed]]:hidden' : columns === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}
    >
      {options.map((label, index) => (
        <AnswerKey
          key={`${index}-${label}`}
          label={label}
          shortcut={String(index + 1)}
          state={stateOf(index)}
          onChoose={() => onChoose(index)}
          compact={compact}
          plain={plain}
          cornerMark={cornerMark}
        >
          {renderOption?.(index)}
        </AnswerKey>
      ))}
    </div>
  );
}
