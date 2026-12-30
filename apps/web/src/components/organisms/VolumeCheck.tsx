import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { playSound } from '../../audio/sounds';
import { useSoundLifecycle } from '../../audio/useSoundLifecycle';
import { Button, Heading } from '../atoms';
import { SoundButtons } from '../molecules';

const PIANO_CHORD = {
  events: ['C4', 'E4', 'G4'].map((pitch) => ({ at: 0, duration: 1.5, gain: 0.8, pitch, instrument: 'piano' as const })),
};

/**
 * "Você está ouvindo?" before the first round with sound on this device. If not, it suggests
 * turning the volume up or using headphones.
 */
export function VolumeCheck({ onHeard }: { onHeard: () => void }) {
  const { t } = useTranslation();
  useSoundLifecycle('volume');
  const [playing, setPlaying] = useState(false);
  const [notHeard, setNotHeard] = useState(false);
  const play = () => {
    setPlaying(true);
    void playSound(PIANO_CHORD)
      .catch(() => undefined)
      .then((ended) => {
        // cut by a second tap: still playing
        if (ended !== false) setPlaying(false);
      });
  };
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6 py-10">
      <div className="flex flex-col gap-2 text-center">
        <Heading level={1} size="page">
          {t('volume.title')}
        </Heading>
        <p className="text-lg text-texto-secundario">{t('volume.intro')}</p>
      </div>
      <SoundButtons count={1} playing={playing ? 0 : undefined} onPlay={play} />
      {notHeard && (
        <p role="status" className="rounded-xl bg-aviso-fundo p-4 text-lg leading-7 font-semibold text-texto">
          {t('volume.tip')}
        </p>
      )}
      <div className="flex flex-col gap-3">
        <Button variant="accent" onClick={onHeard}>
          {t('volume.yes')}
        </Button>
        <Button variant="secondary" onClick={() => setNotHeard(true)}>
          {t('volume.no')}
        </Button>
      </div>
    </main>
  );
}
