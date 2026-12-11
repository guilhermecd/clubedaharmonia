import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../auth/AuthProvider';
import { Button, Logo } from '../atoms';

/** Layout for logged-in screens: header with logo and logout, then the content. */
export function SignedInTemplate({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  const { signOut } = useAuth();
  return (
    <div className="min-h-full">
      <header className="border-b border-borda">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <Logo className="h-10" />
          <Button variant="ghost" onClick={signOut} className="min-h-10 px-3 text-base">
            {t('common.logout')}
          </Button>
        </div>
      </header>
      <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
        <h1 className="text-2xl font-bold text-texto sm:text-3xl">{title}</h1>
        {children}
      </main>
    </div>
  );
}
