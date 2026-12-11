import { useTranslation } from 'react-i18next';
import logoBranco from '../../../identidade-visual/logos/svg/logo-vertical-branco.svg';
import logoCor from '../../../identidade-visual/logos/svg/logo-vertical-cor.svg';

/** Tela inicial: escolher entre entrar como aluno ou como professor. */
export function Inicio() {
  const { t } = useTranslation();

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center gap-10 px-6 py-12 text-center">
      <h1>
        <img src={logoCor} alt={t('app.nome')} className="h-40 w-auto dark:hidden" />
        <img src={logoBranco} alt={t('app.nome')} className="hidden h-40 w-auto dark:block" />
      </h1>

      <p className="text-lg font-medium text-texto-secundario">{t('inicio.chamada')}</p>

      <div className="flex w-full flex-col gap-3">
        <button
          type="button"
          className="rounded-xl bg-destaque px-6 py-4 text-lg font-bold text-texto-sobre-destaque transition-colors hover:bg-destaque-hover"
        >
          {t('inicio.souAluno')}
        </button>
        <button
          type="button"
          className="rounded-xl bg-primaria px-6 py-4 text-lg font-bold text-texto-sobre-primaria transition-colors hover:bg-primaria-hover"
        >
          {t('inicio.souProfessor')}
        </button>
      </div>

      <p className="text-sm text-texto-secundario">{t('inicio.rodape')}</p>
    </main>
  );
}
