import {
  type Clef,
  type KeySignSymbol,
  PRINTED_SIGNS,
  type PitchedNote,
  type PrintedSign,
  noteAtStep,
} from '@clube/theory';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { barePlace, clefName } from '../../game-text/clef-text';
import { Button, Icon } from '../atoms';
import { Staff, type StaffNote } from './Staff';

/** Where the student left the note and the right place, once graded. */
export interface WrittenResult {
  step: number;
  right: number;
  /** T7 (P4): the sign written and the right one. */
  sign?: PrintedSign | undefined;
  rightSign?: PrintedSign | undefined;
}

/** The glyph of each sign on its button ("Sem sinal" is written). */
const SIGN_GLYPH: Readonly<Record<PrintedSign, string>> = { none: '', sharp: '♯', flat: '♭', natural: '♮' };

/** ↑ or ↓: the note one place up or down. */
export function StepButton({ by, disabled, onMove }: { by: 1 | -1; disabled: boolean; onMove: () => void }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      aria-label={t(by === 1 ? 'staff.write.up' : 'staff.write.down')}
      disabled={disabled}
      // a click does not take the focus: Enter still means "Pronto"
      onMouseDown={(event) => event.preventDefault()}
      onClick={onMove}
      className="flex h-16 min-w-16 flex-1 items-center justify-center rounded-xl border-2 border-primaria bg-fundo text-primaria transition-transform enabled:active:scale-[0.97] disabled:opacity-40"
    >
      <Icon name={by === 1 ? 'arrow-up' : 'arrow-down'} size={32} />
    </button>
  );
}

/** The sign of a note, chosen apart from its place: Sem sinal, ♯, ♭ or ♮. */
export function SignButtons({
  value,
  disabled,
  onChoose,
}: {
  value: PrintedSign | undefined;
  disabled: boolean;
  onChoose: (sign: PrintedSign) => void;
}) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t('pitch.write.signs')} className="grid grid-cols-4 gap-2">
      {PRINTED_SIGNS.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={value === s}
          aria-label={t(`pitch.words.${s === 'none' ? 'noSign' : s}`)}
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onChoose(s)}
          className={`flex min-h-14 items-center justify-center rounded-xl border-2 px-1 text-lg leading-6 font-extrabold transition-transform enabled:active:scale-[0.97] disabled:opacity-40 ${
            value === s
              ? 'border-primaria bg-item-ativo text-texto ring-4 ring-primaria ring-inset'
              : 'border-borda bg-fundo text-texto'
          }`}
        >
          {s === 'none' ? t('pitch.words.noSign') : <span className="text-3xl leading-8">{SIGN_GLYPH[s]}</span>}
        </button>
      ))}
    </div>
  );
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
  signs = false,
  context,
  contextLabel,
  startSign,
  keySigns,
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
  /** The right note shows in green and, after a mistake, the student's in red. */
  result?: WrittenResult | undefined;
  onReady: (step: number, sign?: PrintedSign) => void;
  /** T7 (P4): the sign is chosen apart (Sem sinal · ♯ · ♭ · ♮) and kept while the note moves. */
  signs?: boolean;
  /** T7 (P4 with ♮): a note written before it in the same bar, fixed, with its sign; `bar` (T11): a bar line after it. */
  context?: { step: number; sign: PrintedSign; bar?: boolean } | undefined;
  /** T8 (EM40, EM46): what the fixed note is ("tônica"); the T7 words without it. */
  contextLabel?: string | undefined;
  /**
   * T8 (EM46): the note starts written with this sign, to be corrected: changing only the sign is an
   * answer too, so "Pronto" waits for a move or another sign.
   */
  startSign?: PrintedSign | undefined;
  /** T9 (AC43–AC45): the key signature of the staff written on; only the place is written. */
  keySigns?: readonly KeySignSymbol[] | undefined;
}): { staff: ReactNode; controls: ReactNode } {
  const { t } = useTranslation();
  const [step, setStep] = useState(start);
  // the start is never right: "Pronto" waits for the first move
  const [moved, setMoved] = useState(false);
  // T7: no sign chosen yet (Sem sinal is a choice too)
  const [sign, setSign] = useState<PrintedSign | undefined>(startSign);
  const open = !disabled && !result;
  const changed = moved || (startSign !== undefined && sign !== startSign);
  const canReady = open && changed && (!signs || sign !== undefined);
  const ready = () => onReady(step, signs ? sign : undefined);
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
        ready();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const written = (at: number, tone: StaffNote['tone'], label?: string, printed?: PrintedSign): StaffNote => ({
    note: noteAtStep(at, clef),
    tone,
    label,
    ...(printed !== undefined ? { sign: printed } : {}),
  });
  const notes: StaffNote[] = reference ? [{ note: reference }] : [];
  if (context)
    notes.push({
      ...written(context.step, 'plain', contextLabel ?? t('pitch.write.context'), context.sign),
      ...(context.bar ? { barAfter: true } : {}),
    });
  if (!result) notes.push(written(step, 'moving', undefined, signs ? (sign ?? 'none') : undefined));
  else if (result.step === result.right && result.sign === result.rightSign)
    notes.push(written(result.right, 'correct', undefined, result.rightSign));
  else {
    notes.push(
      written(result.step, 'tapped', t('staff.write.mine'), result.sign),
      written(result.right, 'correct', t('staff.write.right'), result.rightSign),
    );
  }

  const arrow = (by: 1 | -1) => (
    <StepButton by={by} disabled={!open || (by === 1 ? step >= maxStep : step <= minStep)} onMove={() => move(by)} />
  );

  const staff = (
    <>
      <Staff
        notes={notes}
        clef={clef}
        tall={minStep < -2 || maxStep > 10}
        signsBetween={signs ? { minStep, maxStep } : undefined}
        keySigns={keySigns}
        label={t('staff.write.staffLabel', { clef: clefName(t, clef) })}
      />
      <p aria-live="polite" className="sr-only">
        {!result && barePlace(t, noteAtStep(step, clef), clef)}
      </p>
    </>
  );
  const signButtons = signs && !result && <SignButtons value={sign} disabled={!open} onChoose={setSign} />;
  const controls = !result && (
    <div className="flex flex-col gap-3">
      {signButtons}
      <div className="flex gap-3">
        {arrow(1)}
        {arrow(-1)}
        <Button onClick={ready} disabled={!canReady} className="min-h-16 flex-[2]">
          {t('staff.write.ready')}
        </Button>
      </div>
    </div>
  );
  return { staff, controls };
}
