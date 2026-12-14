import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { settings } from '../../settings/settings';
import { Button, Heading, Icon } from '../atoms';

/** "Este jogo precisa de som.": instead of a round with sounds, while the sound of the app is off. */
export function SoundNeeded({ exitTo }: { exitTo: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6 py-10">
      <div className="flex flex-col items-center gap-4 text-center">
        <Icon name="speaker" size={64} />
        <Heading level={1} size="page">
          {t('settings.sound.needed')}
        </Heading>
      </div>
      <div className="flex flex-col gap-3">
        <Button variant="accent" onClick={() => settings.change({ soundOn: true })}>
          {t('settings.sound.turnOn')}
        </Button>
        <Button variant="secondary" onClick={() => void navigate(exitTo)}>
          {t('common.back')}
        </Button>
      </div>
    </main>
  );
}
