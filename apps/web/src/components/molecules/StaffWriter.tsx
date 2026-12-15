import { type Clef, type PitchedNote, noteAtStep } from '@clube/theory';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { barePlace, clefName } from '../../game-text/clef-text';
import { Button, Icon } from '../atoms';
import { Staff, type StaffNote } from './Staff';

/** Where the student left the note and the right place, once graded. */
export interface WrittenResult {
  step: number;
  right: number;
}

/**
 * A staff to write on (Ponha na pauta): ↑ and ↓ move the blue note one place at a time and
 * "Pronto" sends it. On computers the arrow keys and Enter do the same. Silent while it moves;
 * screen readers hear the place, never the name. The staff and the buttons come apart, so the
 * screen says where each one goes. Keeps the place: use it in a component with a `key` per question.
 */
export function useStaffWriter({
  clef,
  start,
  minStep,
  maxStep,
  reference,
  disabled = false,
  keyboard = true,
  result,
  onReady,
}: {
  clef: Clef;
  /** Places are steps above the bottom line. */
  start: number;
  minStep: number;
  maxStep: number;
  /** A note already on this staff, before the one to write ("logo acima desta"). */
  reference?: PitchedNote | undefined;
  disabled?: boolean;
  /** Arrow keys and Enter. Turn off while a dialog is open over the round. */
  keyboard?: boolean;
  /** The right note shows in green and, after a mistake, the student's in grey. */
  result?: WrittenResult | undefined;
  onReady: (step: number) => void;
}): { staff: ReactNode; controls: ReactNode } {
  const { t } = useTranslation();
  const [step, setStep] = useState(start);
  // the start is never right: "Pronto" waits for the first move
  const [moved, setMoved] = useState(false);
  const open = !disabled && !result;
  const canReady = open && moved;
  const move = (by: 1 | -1) => {
    const next = Math.min(maxStep, Math.max(minStep, step + by));
    if (!open || next === step) return;
    setStep(next);
    setMoved(true);
  };

  useEffect(() => {
    if (!open || !keyboard) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        move(event.key === 'ArrowUp' ? 1 : -1);
      } else if (event.key === 'Enter' && canReady && !event.repeat) {
        // a button with the focus answers to Enter by itself
        if ((event.target as Element).closest('button, a')) return;
        event.preventDefault();
        onReady(step);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const written = (at: number, tone: StaffNote['tone'], label?: string): StaffNote => ({
    note: noteAtStep(at, clef),
    tone,
    label,
  });
  const notes: StaffNote[] = reference ? [{ note: reference }] : [];
  if (!result) notes.push(written(step, 'moving'));
  else if (result.step === result.right) notes.push(written(result.right, 'correct'));
  else {
    notes.push(
      written(result.step, 'tapped', t('staff.write.mine')),
      written(result.right, 'correct', t('staff.write.right')),
    );
  }

  const arrow = (by: 1 | -1) => (
    <button
      type="button"
      aria-label={t(by === 1 ? 'staff.write.up' : 'staff.write.down')}
      disabled={!open || (by === 1 ? step >= maxStep : step <= minStep)}
      // a click does not take the focus: Enter still means "Pronto"
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => move(by)}
      className="flex h-16 min-w-16 flex-1 items-center justify-center rounded-xl border-2 border-primaria bg-fundo text-primaria transition-transform enabled:active:scale-[0.97] disabled:opacity-40"
    >
      <Icon name={by === 1 ? 'arrow-up' : 'arrow-down'} size={32} />
    </button>
  );

  const staff = (
    <>
      <Staff
        notes={notes}
        clef={clef}
        tall={minStep < -2 || maxStep > 10}
        label={t('staff.write.staffLabel', { clef: clefName(t, clef) })}
      />
      <p aria-live="polite" className="sr-only">
        {!result && barePlace(t, noteAtStep(step, clef), clef)}
      </p>
    </>
  );
  const controls = !result && (
    <div className="flex gap-3">
      {arrow(1)}
      {arrow(-1)}
      <Button onClick={() => onReady(step)} disabled={!canReady} className="min-h-16 flex-[2]">
        {t('staff.write.ready')}
      </Button>
    </div>
  );
  return { staff, controls };
}
