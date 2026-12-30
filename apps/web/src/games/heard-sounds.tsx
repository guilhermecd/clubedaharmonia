import type { Sound } from '@clube/games';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isSoundOn, playSound, preloadSounds, soundLength, stopSounds } from '../audio/sounds';
import { Button } from '../components/atoms';
import { settings } from '../settings/settings';
import { useSettings } from '../settings/useSettings';
import { soundMs } from '../audio/sound-clock';

/** Seconds between the sounds that play on their own ("meio segundo entre eles"). */
export const SOUND_GAP = 0.5;

/**
 * The sounds of a question: they play on their own once, half a second apart, and any can play
 * again. Used by Ouça e responda and by Monte a sequência with sounds (T1 v2.0).
 * - `mustHear` (T3 v2.0 on): the answers wait until every sound has played to its end; a sound that
 *   failed is never a mistake of the student, it only asks to play again;
 * - `soundRequired` (T1 v2.0): with the app's sound off nothing is heard, so nothing opens: a sound
 *   turned off while playing does not count as heard; the line under the sounds offers to turn it on;
 * - `evenTiming` (T1 v2.0): every sound lit for the time of the longest one, so neither the light
 *   nor the wait tells a length.
 * Each sound counts once it has played to its end, alone or with the others, in any order: a
 * student who taps "Ouvir 1" while the sounds play on their own, then "Ouvir 2", has heard both.
 * What was heard is kept with the sounds it belongs to, so a new question starts unheard.
 */
export function useHeardSounds(
  sounds: readonly Sound[],
  {
    mustHear = false,
    soundRequired = false,
    evenTiming = false,
  }: Readonly<{
    mustHear?: boolean | undefined;
    soundRequired?: boolean | undefined;
    evenTiming?: boolean | undefined;
  }>,
): {
  /** The sound playing now. */
  playing: number | undefined;
  /** The note sounding now, when asked to light it. */
  litEvent: number | undefined;
  play: (indexes: readonly number[], light?: boolean) => Promise<void>;
  /** Stops whatever plays (an answer, a move to the next question). */
  stop: () => void;
  /** Every sound heard to its end (or nothing to wait for). */
  heard: boolean;
  /** The answers wait: not heard yet, or the sound is off where it is needed. */
  waiting: boolean;
  /** What keeps the answers closed, said under the sounds. */
  soundLine: ReactNode;
} {
  const { t } = useTranslation();
  const [playing, setPlaying] = useState<number | undefined>();
  const [litEvent, setLitEvent] = useState<number | undefined>();
  const playToken = useRef(0);
  // the sounds heard to their end, by position, with the list they belong to
  const [heardOf, setHeardOf] = useState<{ sounds: readonly Sound[]; indexes: ReadonlySet<number> }>();
  const [failedSounds, setFailedSounds] = useState<readonly Sound[]>();
  const heard = heardOf?.sounds === sounds && sounds.every((_, i) => heardOf.indexes.has(i));
  const soundFailed = failedSounds === sounds;
  const { soundOn } = useSettings();
  const silenced = Boolean(soundRequired && !soundOn);
  const slot = evenTiming ? Math.max(...sounds.map(soundLength)) + 0.1 : 0;

  const play = async (indexes: readonly number[], light = false) => {
    const token = ++playToken.current;
    setFailedSounds(undefined);
    let failed = false;
    for (const [n, i] of indexes.entries()) {
      if (n > 0) await new Promise((r) => window.setTimeout(r, soundMs(SOUND_GAP * 1000)));
      // answered, moved on, left or another sound tapped meanwhile: nothing else plays
      if (token !== playToken.current) return;
      setPlaying(i);
      // T1 v2.0: heard only with the sound on from its start to its end
      const soundOnAtStart = !soundRequired || isSoundOn();
      const started = performance.now();
      let ok = true;
      const ended = await playSound(
        sounds[i]!,
        light ? (e) => token === playToken.current && setLitEvent(e) : undefined,
      ).catch(() => {
        ok = false;
      });
      // cut from outside (the round paused, a key tapped): not heard to its end, and the rest waits for a tap
      if (ended === false) {
        if (token === playToken.current) {
          setPlaying(undefined);
          setLitEvent(undefined);
        }
        return;
      }
      const left = soundMs(slot * 1000) - (performance.now() - started);
      if (left > 0) await new Promise((r) => window.setTimeout(r, left));
      // cut short by another tap: not heard to its end
      if (token !== playToken.current) return;
      failed ||= !ok;
      // counted after its whole slot, so with evenTiming the answers never open earlier for a short sound
      if (ok && soundOnAtStart && (!soundRequired || isSoundOn())) {
        setHeardOf((before) => ({
          sounds,
          indexes: new Set([...(before?.sounds === sounds ? before.indexes : []), i]),
        }));
      }
    }
    setPlaying(undefined);
    setLitEvent(undefined);
    setFailedSounds(failed ? sounds : undefined);
  };
  const playAll = () => void play(sounds.map((_, i) => i));

  useEffect(() => {
    let alive = true;
    void preloadSounds(sounds)
      .catch(() => undefined)
      .then(() => {
        if (alive) void play(sounds.map((_, i) => i));
      });
    const token = playToken;
    return () => {
      alive = false;
      token.current++;
      setPlaying(undefined);
      setLitEvent(undefined);
      stopSounds();
    };
    // play once per question
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sounds]);

  const stop = () => {
    playToken.current++;
    setPlaying(undefined);
    setLitEvent(undefined);
    stopSounds();
  };
  const waiting = Boolean((mustHear && !heard) || silenced);
  const soundLine = silenced ? (
    <div role="alert" className="flex flex-col items-center gap-2 text-center">
      <p className="text-lg font-bold">{t('listen.soundOffNeeded')}</p>
      <Button
        variant="primary"
        onClick={() => {
          settings.change({ soundOn: true });
          playAll();
        }}
      >
        {t('settings.sound.turnOn')}
      </Button>
    </div>
  ) : soundFailed ? (
    <p role="alert" className="text-center text-lg">
      {t('listen.soundFailed')}
    </p>
  ) : (
    mustHear && !heard && <p className="text-center text-lg">{t('listen.hearToTheEnd')}</p>
  );
  return { playing, litEvent, play, stop, heard, waiting, soundLine };
}
