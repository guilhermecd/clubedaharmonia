import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../auth/AuthProvider';
import { Button, Logo, TextLink } from '../atoms';
import { SettingsLink } from '../molecules';

/** Layout for logged-in screens: header with logo, settings and logout, then the content. */
export function SignedInTemplate({
  title,
  children,
  back,
  action,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  /** Link above the title, back to the previous screen. */
  back?: { to: string; label: string };
  /** Main action of the screen, next to the title. */
  action?: ReactNode;
  /** Wider content, for reports with tables. */
  wide?: boolean;
}) {
  const width = wide ? 'max-w-6xl' : 'max-w-4xl';
  const { t } = useTranslation();
  const { signOut } = useAuth();
  return (
    <div className="min-h-full">
      <header className="border-b border-borda">
        <div className={`mx-auto flex ${width} items-center justify-between px-4 py-3 sm:px-6`}>
          <Logo variant="horizontal" className="h-11 min-w-[140px] sm:h-12" />
          <div className="flex items-center gap-1">
            <SettingsLink />
            <Button variant="ghost" onClick={signOut} className="min-h-10 px-3 text-base">
              {t('common.logout')}
            </Button>
          </div>
        </div>
      </header>
      <main className={`mx-auto flex ${width} flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10`}>
        {back && (
          <TextLink to={back.to} className="self-start text-base">
            {back.label}
          </TextLink>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-texto sm:text-3xl">{title}</h1>
          {action}
        </div>
        {children}
      </main>
    </div>
  );
}
