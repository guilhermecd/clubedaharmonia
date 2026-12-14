import { type ReactNode, useState } from 'react';
import { useSettings } from '../../settings/useSettings';
import { SoundNeeded } from './SoundNeeded';
import { VolumeCheck } from './VolumeCheck';

const VOLUME_CHECKED = 'clube.volumeChecked';

/**
 * Stands before a round with sounds: first the sound of the app must be on, then "Você está
 * ouvindo?", once per device. The round inside opens only after that, so no try is spent;
 * once open, it stays open whatever changes.
 */
export function SoundGate({
  needsSound,
  exitTo,
  children,
}: {
  needsSound: boolean;
  exitTo: string;
  children: ReactNode;
}) {
  const { soundOn } = useSettings();
  const [heard, setHeard] = useState(() => localStorage.getItem(VOLUME_CHECKED) === '1');
  const [entered, setEntered] = useState(false);
  const ready = !needsSound || (soundOn && heard);
  if (ready && !entered) setEntered(true);
  if (ready || entered) return <>{children}</>;
  if (!soundOn) return <SoundNeeded exitTo={exitTo} />;
  return (
    <VolumeCheck
      onHeard={() => {
        localStorage.setItem(VOLUME_CHECKED, '1');
        setHeard(true);
      }}
    />
  );
}
