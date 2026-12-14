import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, IconButton } from '../components/atoms';
import { ListenContext } from './sound-notice';
import { settings } from './settings';
import { useSettings } from './useSettings';

const NOTICE_MS = 8000;

/** Shows "O som está desligado." over any screen when the student asks to listen with the sound off. */
export function SoundNoticeProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { soundOn } = useSettings();
  // what was asked for, to play it once the sound is on
  const [asked, setAsked] = useState<{ play: () => void } | null>(null);

  const listen = useCallback((play: () => void) => {
    // with the sound off nothing is heard, but the keys and the notes still light up
    play();
    if (!settings.get().soundOn) setAsked({ play });
  }, []);

  useEffect(() => {
    if (!asked) return;
    const timer = window.setTimeout(() => setAsked(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [asked]);

  return (
    <ListenContext.Provider value={listen}>
      {children}
      {asked && !soundOn && (
        <div
          role="alert"
          className="fixed inset-x-3 top-3 z-50 mx-auto flex max-w-md flex-wrap items-center gap-2 rounded-2xl border-2 border-primaria bg-superficie-elevada p-3 shadow-lg"
        >
          <p className="min-w-0 flex-1 pl-1 text-lg leading-6 font-bold">{t('settings.sound.isOff')}</p>
          <Button
            variant="primary"
            onClick={() => {
              settings.change({ soundOn: true });
              setAsked(null);
              asked.play();
            }}
          >
            {t('settings.sound.turnOn')}
          </Button>
          <IconButton icon="cross" label={t('settings.sound.close')} onClick={() => setAsked(null)} />
        </div>
      )}
    </ListenContext.Provider>
  );
}
