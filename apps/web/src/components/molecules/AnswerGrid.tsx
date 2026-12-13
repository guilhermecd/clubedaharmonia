import { useEffect } from 'react';
import { AnswerKey, type AnswerKeyState } from '../atoms';

/**
 * Up to 4 answer options in a 2×2 grid. Keys 1 to 4 answer on computers.
 * After the answer, the right one shows ✓, the chosen wrong one ✗ and the others fade.
 */
export function AnswerGrid({
  options,
  correctIndex,
  chosenIndex,
  onChoose,
  keyboard = true,
}: {
  options: readonly string[];
  correctIndex: number;
  /** The chosen option; undefined while the question is open. */
  chosenIndex?: number | undefined;
  onChoose: (index: number) => void;
  /** Keys 1 to 4 answer. Turn off while a dialog is open over the round. */
  keyboard?: boolean;
}) {
  const open = chosenIndex === undefined;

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
    if (open) return 'idle';
    if (index === correctIndex) return 'correct';
    if (index === chosenIndex) return 'wrong';
    return 'dimmed';
  };

  return (
    <div className="grid grid-cols-2 gap-3">
      {options.map((label, index) => (
        <AnswerKey
          key={`${index}-${label}`}
          label={label}
          shortcut={String(index + 1)}
          state={stateOf(index)}
          onChoose={() => onChoose(index)}
        />
      ))}
    </div>
  );
}
