import { useRef, useState } from 'react';
import type { Sound } from '@clube/games';
import { type SoundOptions, playSound, stopSounds } from '../audio/sounds';

/**
 * The "Ouvir" buttons of a tab: plays a sound and says what is sounding now, in the terms of the tab
 * (keys, or places in the row of notes). Another sound, or a cut, takes its place.
 */
export function useLabPlayer<T>() {
  const [sounding, setSounding] = useState<readonly T[]>([]);
  const playing = useRef(0);
  return {
    sounding,
    /** Plays, lighting `lit(i)` with the i-th note. Resolves when it ends or is cut. */
    listen: async (sound: Sound, lit: (index: number) => readonly T[], options?: SoundOptions) => {
      const mine = ++playing.current;
      await playSound(sound, (i) => setSounding(lit(i)), options).catch((error: unknown) =>
        console.warn('Lab sound failed', error),
      );
      // another sound took its place: it lights its own notes
      if (mine !== playing.current) return false;
      playing.current = 0;
      setSounding([]);
      return true;
    },
    /** A key tapped: the keys tapped before ring on, as on a piano; what "Ouvir" was playing stops. */
    stopListening: () => {
      if (playing.current) stopSounds();
    },
  };
}
