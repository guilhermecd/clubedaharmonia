import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button, Logo } from '../components/atoms';
import { SoundCredits } from '../components/molecules';

/** Home screen: choose between entering as a student or as a teacher. */
export function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center gap-10 px-6 py-12 text-center">
      <h1>
        <Logo className="h-40" />
      </h1>
      <p className="text-lg font-medium text-texto-secundario">{t('home.tagline')}</p>
      <div className="flex w-full flex-col gap-3">
        <Button variant="accent" fullWidth onClick={() => void navigate('/student/access')}>
          {t('home.studentButton')}
        </Button>
        <Button fullWidth onClick={() => void navigate('/teacher/login')}>
          {t('home.teacherButton')}
        </Button>
      </div>
      <footer className="flex flex-col gap-2 text-base text-texto-secundario">
        <p>{t('home.footer')}</p>
        <SoundCredits />
      </footer>
    </main>
  );
}
