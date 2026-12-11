import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Logo, TextLink } from '../atoms';

/** Layout of the login screens: logo, title, form and a footer, centered and phone-first. */
export function AuthTemplate({ title, children, footer }: { title: string; children: ReactNode; footer?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-col gap-8 px-6 py-8 sm:py-12">
      <TextLink to="/" className="self-start text-base">
        {t('common.back')}
      </TextLink>
      <div className="flex flex-col items-center gap-4 text-center">
        <Logo className="h-20" />
        <h1 className="text-2xl font-bold text-texto">{title}</h1>
      </div>
      {children}
      {footer && <div className="text-center text-base text-texto-secundario">{footer}</div>}
    </main>
  );
}
