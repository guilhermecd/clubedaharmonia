import { type ReactNode, useState } from 'react';
import { VolumeCheck } from '../components/organisms';

const VOLUME_CHECKED = 'clube.volumeChecked';

/**
 * "Você está ouvindo?" before the first round with sound on this device. Returns the check
 * screen while it is needed, or null once the student said yes (kept in the browser).
 */
export function useVolumeCheck(needsSound: boolean): ReactNode {
  const [checked, setChecked] = useState(() => localStorage.getItem(VOLUME_CHECKED) === '1');
  if (!needsSound || checked) return null;
  return (
    <VolumeCheck
      onHeard={() => {
        localStorage.setItem(VOLUME_CHECKED, '1');
        setChecked(true);
      }}
    />
  );
}
