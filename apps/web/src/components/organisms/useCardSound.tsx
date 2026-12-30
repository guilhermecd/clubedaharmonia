import { type PitchedNote, toScientificPitch } from '@clube/theory';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { playSound, stopSounds } from '../../audio/sounds';
import { useListen } from '../../settings/sound-notice';
import { Button, Icon } from '../atoms';

/**
 * The notes of an example card: they sound when the card opens and again with "Ouvir o
 * exemplo" (the `button`). `sounding` is the position of the note sounding now, to light it.
 */
export function useCardSound(notes: readonly PitchedNote[] | undefined, step = 0.9) {
  const { t } = useTranslation();
  const askToListen = useListen();
  const [sounding, setSounding] = useState<number | undefined>();

  const play = useCallback(async () => {
    if (!notes) return;
    const events = notes.map((n, i) => ({
      at: i * step,
      duration: step * 0.95,
      gain: 0.8,
      pitch: toScientificPitch(n),
      instrument: 'piano' as const,
    }));
    const ended = await playSound({ events }, setSounding).catch(() => undefined);
    // cut by another playback, which lights its own notes
    if (ended !== false) setSounding(undefined);
  }, [notes, step]);

  useEffect(() => {
    // browsers block sound before the first tap: then the button plays it
    const activated = (navigator as { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive;
    const timer = activated ? window.setTimeout(() => void play(), 400) : undefined;
    return () => {
      window.clearTimeout(timer);
      stopSounds();
    };
  }, [play]);

  const button = (
    <Button variant="secondary" fullWidth onClick={() => askToListen(() => void play())}>
      <span className="flex items-center justify-center gap-2">
        <Icon name="speaker" size={24} />
        {t('trail.card.listenExample')}
      </span>
    </Button>
  );
  return { sounding, button };
}
