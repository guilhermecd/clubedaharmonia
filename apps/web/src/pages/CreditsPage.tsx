import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button, Heading } from '../components/atoms';

/** The full credits of the sounds used in the app (CC-BY and MIT ask for them). */
export function CreditsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-6 py-8">
      <Heading level={1} size="page">
        {t('credits.title')}
      </Heading>
      <p className="text-lg leading-7 text-texto-secundario">{t('credits.intro')}</p>
      <ul className="flex flex-col gap-3 text-base leading-6">
        <li>{t('credits.piano')}</li>
        <li>{t('credits.instruments')}</li>
        <li>{t('credits.voice')}</li>
        <li>{t('credits.noises')}</li>
      </ul>
      <Button fullWidth onClick={() => void navigate(-1)}>
        {t('credits.back')}
      </Button>
    </main>
  );
}
