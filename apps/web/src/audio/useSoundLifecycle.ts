import { useLayoutEffect } from 'react';
import { holdSounds, stopSounds } from './sounds';

/**
 * Sounds live as long as what is on screen: when `owner` changes (the next question, the end of
 * the round) or the screen goes away, everything it was playing stops; while `paused`, nothing
 * sounds. React runs every clean-up of a commit before its effects, so the new question's own
 * sound, started by an effect, is never the one stopped. No game screen has to do this by itself.
 */
export function useSoundLifecycle(owner: string, paused = false): void {
  useLayoutEffect(() => () => stopSounds(), [owner]);
  useLayoutEffect(() => {
    if (!paused) return;
    holdSounds(true);
    return () => holdSounds(false);
  }, [paused]);
}
