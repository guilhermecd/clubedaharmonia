import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { TEACHER_HOME_PATH } from '../../pages/teacher-paths';
import { IconButton, Logo } from '../atoms';
import { TeacherNavLinks } from './TeacherMenu';

/**
 * The teacher's menu on a phone: a drawer from the left. The X, a tap outside, Esc or choosing an
 * item close it; the focus stays inside while it is open, and goes back to the button after.
 */
export function TeacherDrawer({ classroomId, onClose }: { classroomId: string | undefined; onClose: () => void }) {
  const { t } = useTranslation();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLElement>('button')?.focus();
    return () => previous?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const inside = [...(panel.current?.querySelectorAll<HTMLElement>('a, button') ?? [])];
      const edge = event.shiftKey ? inside[0] : inside.at(-1);
      if (document.activeElement !== edge && panel.current?.contains(document.activeElement)) return;
      event.preventDefault();
      (event.shiftKey ? inside.at(-1) : inside[0])?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-veu menu:hidden">
      {/* tap outside = close; on the keyboard, Esc does the same */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div data-testid="drawer-backdrop" className="absolute inset-0" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={t('teacherMenu.label')}
        className="relative flex h-full w-72 max-w-[85vw] flex-col gap-4 overflow-y-auto overscroll-contain bg-fundo px-3 pb-6 shadow-xl"
      >
        <div className="flex h-16 shrink-0 items-center justify-between">
          <Link
            to={TEACHER_HOME_PATH}
            aria-label={t('teacherMenu.logo')}
            onClick={onClose}
            className="flex min-h-toque-min items-center rounded-xl"
          >
            <Logo variant="horizontal" className="h-11 min-w-[140px]" />
          </Link>
          <IconButton icon="close" label={t('teacherMenu.close')} onClick={onClose} />
        </div>
        <nav aria-label={t('teacherMenu.label')}>
          <TeacherNavLinks classroomId={classroomId} onChoose={onClose} />
        </nav>
      </div>
    </div>
  );
}
