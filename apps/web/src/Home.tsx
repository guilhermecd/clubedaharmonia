import { useTranslation } from 'react-i18next';
import logoWhite from '../../../identidade-visual/logos/svg/logo-vertical-branco.svg';
import logoColor from '../../../identidade-visual/logos/svg/logo-vertical-cor.svg';

/** Home screen: choose between entering as a student or as a teacher. */
export function Home() {
  const { t } = useTranslation();

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center gap-10 px-6 py-12 text-center">
      <h1>
        <img src={logoColor} alt={t('app.name')} className="h-40 w-auto dark:hidden" />
        <img src={logoWhite} alt={t('app.name')} className="hidden h-40 w-auto dark:block" />
      </h1>

      <p className="text-lg font-medium text-texto-secundario">{t('home.tagline')}</p>

      <div className="flex w-full flex-col gap-3">
        <button
          type="button"
          className="rounded-xl bg-destaque px-6 py-4 text-lg font-bold text-texto-sobre-destaque transition-colors hover:bg-destaque-hover"
        >
          {t('home.studentButton')}
        </button>
        <button
          type="button"
          className="rounded-xl bg-primaria px-6 py-4 text-lg font-bold text-texto-sobre-primaria transition-colors hover:bg-primaria-hover"
        >
          {t('home.teacherButton')}
        </button>
      </div>

      <p className="text-sm text-texto-secundario">{t('home.footer')}</p>
    </main>
  );
}
