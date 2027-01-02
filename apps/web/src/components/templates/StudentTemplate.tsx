import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { Button, Icon, Logo } from '../atoms';
import { SettingsLink } from '../molecules';

/**
 * Layout of the student's screens, phone first. With `back`, a back arrow and where the
 * student is ("Trilha · T2"); without it (the start screen), the logo and the logout.
 * Both have the gear of the Configurações; the rounds do not use this layout.
 */
export function StudentTemplate({
  back,
  crumb,
  badge,
  wide = false,
  children,
}: {
  back?: { to: string; label: string };
  crumb?: string;
  /** Small tag at the right of the top bar ("Tarefa"). */
  badge?: ReactNode;
  /** Room for two columns on a computer (the Laboratório). */
  wide?: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { signOut } = useAuth();
  return (
    <div
      className={`mx-auto flex min-h-full w-full ${wide ? 'max-w-6xl' : 'max-w-xl'} flex-col gap-5 px-5 pt-4 pb-8 sm:pt-8`}
    >
      <div className="-mx-2 flex min-h-12 items-center gap-2">
        {back ? (
          <>
            <Link
              to={back.to}
              aria-label={back.label}
              className="flex size-toque-min shrink-0 items-center justify-center rounded-xl text-texto hover:bg-superficie"
            >
              <Icon name="back" />
            </Link>
            <span className="flex-1 text-base leading-6 font-bold text-texto-secundario">{crumb}</span>
            {badge}
            <SettingsLink />
          </>
        ) : (
          <>
            <Logo variant="horizontal" className="ml-2 h-11 min-w-[140px]" />
            <span className="flex-1" />
            {badge}
            <SettingsLink />
            <Button variant="ghost" onClick={signOut} className="min-h-10 px-3 text-base">
              {t('common.logout')}
            </Button>
          </>
        )}
      </div>
      {children}
    </div>
  );
}
