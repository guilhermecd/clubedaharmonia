import { type KeyboardEvent, useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '../../api/error-message';
import { useResetStudentPin } from '../../api/generated';
import { Alert, Button } from '../atoms';

/**
 * A new PIN for a student: asks first, since the old one stops working, then shows the PIN. It
 * does not appear again, so with the PIN on screen a click outside does not close the dialog.
 */
export function NewPinDialog({
  classroomId,
  student,
  onClose,
}: {
  classroomId: string;
  student: { studentId: string; nickname: string };
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const reset = useResetStudentPin<unknown>();
  const pin = reset.data?.pin;
  const buttons = () => [...(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])];

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    return () => previous?.focus();
  }, []);
  // when it opens and again when the PIN arrives, whose button is another one
  useEffect(() => buttons()[0]?.focus(), [pin]);

  /** Esc closes; Tab stays inside. */
  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') return onClose();
    if (event.key !== 'Tab') return;
    event.preventDefault();
    const all = buttons();
    const at = all.indexOf(document.activeElement as HTMLElement);
    all[(at + (event.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-veu md:items-center md:justify-center">
      {/* on the keyboard, Esc does the same */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
      <div className="absolute inset-0" onClick={pin ? undefined : onClose} />
      {/* a dialog answers Esc and Tab itself */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="relative flex w-full flex-col gap-4 rounded-t-3xl bg-fundo px-4 pt-6 pb-8 md:max-w-[45ch] md:rounded-3xl md:p-6"
      >
        <h2 id={titleId} className="text-2xl leading-[30px] font-bold text-texto">
          {t('classroom.resetPin')}
        </h2>
        {pin ? (
          <>
            <div role="status" className="rounded-xl border border-acerto bg-acerto-fundo p-4">
              <p className="text-xl font-bold text-texto">
                {t('classroom.newPin', { nickname: student.nickname, pin })}
              </p>
              <p className="text-base text-texto-secundario">{t('classroom.newPinHelp')}</p>
            </div>
            <Button onClick={onClose}>{t('classroom.pinNoted')}</Button>
          </>
        ) : (
          <>
            <p className="text-lg leading-7 text-texto">
              {t('classroom.resetPinConfirm', { nickname: student.nickname })}
            </p>
            {reset.isError && <Alert>{t(errorMessageKey(reset.error))}</Alert>}
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={() => reset.mutate({ classroomId, studentId: student.studentId })}
                loading={reset.isPending}
              >
                {t('classroom.confirm')}
              </Button>
              <Button variant="secondary" onClick={onClose}>
                {t('classroom.cancel')}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
