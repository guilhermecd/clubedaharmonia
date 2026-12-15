import { type KeyboardEvent as ReactKeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { teacherWithTitle } from '../../game-text/teacher-text';
import { Icon } from '../atoms';

/**
 * The teacher's account at the top right: who is in, Configurações and Sair. A menu button of the
 * ARIA pattern: the arrows move, Esc closes and gives the focus back, Tab leaves.
 */
export function AccountMenu() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const { pathname, search, hash, state } = useLocation();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const name = teacherWithTitle(t, user?.name ?? '');
  const initial = Array.from(user?.name?.trim() ?? '')[0]?.toLocaleUpperCase() ?? '';
  const items = () => [...(menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])];

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const move = (event: ReactKeyboardEvent) => {
    if (event.key === 'Tab') return setOpen(false);
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1 + all.length, Home: 0, End: all.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    all[to % all.length]?.focus();
  };

  const item =
    'flex min-h-toque-min w-full items-center gap-3 rounded-xl px-3 text-left text-base font-semibold text-texto hover:bg-superficie focus:bg-item-ativo';
  return (
    <div ref={root} className="relative shrink-0">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={t('teacherMenu.account', { name })}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-toque-min min-w-toque-min items-center justify-center gap-2 rounded-xl px-1 text-base font-bold text-texto hover:bg-superficie sm:px-2"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primaria text-lg text-texto-sobre-primaria">
          {initial}
        </span>
        <span className="max-w-48 truncate max-sm:hidden">{name}</span>
        <Icon name="down" size={20} className="max-sm:hidden" />
      </button>
      {open && (
        <div className="absolute top-full right-0 z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-borda bg-fundo p-2 shadow-xl">
          <div className="mb-2 border-b border-borda px-3 pt-2 pb-3 text-base leading-6">
            <p className="font-bold break-words text-texto">{user?.name}</p>
            {user?.email && <p className="break-words text-texto-secundario">{user.email}</p>}
          </div>
          <div
            ref={menu}
            id={menuId}
            role="menu"
            tabIndex={-1}
            aria-label={t('teacherMenu.accountMenu')}
            onKeyDown={move}
          >
            <Link
              role="menuitem"
              tabIndex={-1}
              to="/settings"
              // already there: "back" still goes to the screen before it
              state={pathname === '/settings' ? (state as unknown) : { from: pathname + search + hash }}
              onClick={() => setOpen(false)}
              className={item}
            >
              <Icon name="settings" />
              {t('settings.title')}
            </Link>
            <button
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => {
                setOpen(false);
                signOut();
              }}
              className={item}
            >
              <Icon name="logout" />
              {t('common.logout')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
