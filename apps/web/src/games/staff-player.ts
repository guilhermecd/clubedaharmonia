import { type PitchedNote, toScientificPitch } from '@clube/theory';
import { useEffect, useRef, useState } from 'react';
import { playSound, stopSounds } from '../audio/sounds';
import { soundMs } from '../audio/sound-clock';

/** Seconds between the notes of the staff that light one by one, and before they start. */
const COUNT_STEP = 0.5;
export const COUNT_DELAY = 0.9;

/**
 * Plays notes of the staff one after the other and says which one is sounding, to light it.
 * `afterMistake`: notes to play by themselves once, when an answer is wrong (T3.3 to T3.5 count
 * from the Sol); empty when there is nothing to count. `question`: the question on screen.
 */
export function useStaffPlayer(afterMistake: readonly PitchedNote[], question: number) {
  const [litEvent, setLitEvent] = useState<number | undefined>();
  const playToken = useRef(0);
  const playStaffNotes = async (notes: readonly PitchedNote[]) => {
    const token = ++playToken.current;
    await stopSounds().catch(() => undefined);
    const events = notes.map((n, i) => ({
      at: i * COUNT_STEP,
      duration: COUNT_STEP * 0.95,
      gain: 0.8,
      pitch: toScientificPitch(n),
      instrument: 'piano' as const,
    }));
    await playSound({ events }, (e) => token === playToken.current && setLitEvent(e)).catch(() => undefined);
    if (token === playToken.current) setLitEvent(undefined);
  };
  const replay = afterMistake.length > 0;
  useEffect(() => {
    if (!replay) return;
    const timer = window.setTimeout(() => void playStaffNotes(afterMistake), soundMs(COUNT_DELAY * 1000));
    const token = playToken;
    return () => {
      window.clearTimeout(timer);
      token.current++;
      setLitEvent(undefined);
      void stopSounds().catch(() => undefined);
    };
    // once per mistake
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replay, question]);

  return { litEvent, playStaffNotes };
}
