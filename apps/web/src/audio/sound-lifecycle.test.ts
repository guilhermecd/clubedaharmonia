import { type Sound, blockSound, inARow } from '@clube/games';
import { renderHook } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { settings } from '../settings/settings';
import { playKey } from './piano';
import { playInARow } from './play-in-a-row';
import { holdSounds, loadInstrument, playSound, stopSounds } from './sounds';
import { useSoundLifecycle } from './useSoundLifecycle';

/**
 * The sounds live as long as the question. A note reaches the speakers only while the output it
 * was sent to is open, so each note is kept here with its output: `audible` are the notes of the
 * outputs still open, the scheduled ones included (Tone's `releaseAll` forgot those).
 */
interface Output {
  open: boolean;
}
const tone = vi.hoisted(() => ({
  notes: [] as { pitch: string; at: number; output: { open: boolean } }[],
  load: [] as (() => void)[],
  slow: false,
}));
vi.mock('tone', () => {
  class Node {
    output: Output | undefined;
    connect(to: Output) {
      this.output = to;
      return this;
    }
    toDestination() {
      return this;
    }
    dispose() {}
  }
  class Voice extends Node {
    triggerAttackRelease(pitch: string, _length: number, at = 0) {
      tone.notes.push({ pitch, at, output: this.output! });
    }
  }
  return {
    Gain: class extends Node {
      open = true;
      gain = { linearRampTo: (value: number) => (this.open = value > 0) };
      override dispose() {
        this.open = false;
      }
    },
    Sampler: Voice,
    start: () => Promise.resolve(),
    getContext: () => ({ state: 'running', resume: () => Promise.resolve() }),
    now: () => 0,
    immediate: () => 0,
    ToneAudioBuffers: class {
      constructor({ onload }: { onload: () => void }) {
        if (tone.slow) tone.load.push(onload);
        else queueMicrotask(onload);
      }
      get = () => ({});
    },
  };
});

const audible = () => tone.notes.filter((n) => n.output.open).map((n) => n.pitch);
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

const sequence = inARow([60, 62, 64, 65]);
const chord = blockSound([60, 64, 67]);
const next = inARow([72, 74]);
const NEXT = ['C5', 'D5'];
const melody: Sound = {
  events: ['G4', 'A4', 'B4'].map((pitch, i) => ({ at: i * 0.5, duration: 0.4, gain: 1, pitch, instrument: 'piano' })),
};

describe('the sounds live as long as the question', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    tone.slow = false;
    await loadInstrument('piano');
    tone.notes.length = 0;
  });
  afterEach(() => {
    holdSounds(false);
    stopSounds();
    settings.change({ soundOn: true });
    vi.useRealTimers();
  });

  it.each([
    ['a sequence', sequence],
    ['a melody', melody],
    ['a chord', chord],
  ])('%s cut in the middle: silent at once, no light after it, and told it did not end', async (_, sound) => {
    const lit: number[] = [];
    const ended = playSound(sound, (i) => lit.push(i));
    await pass(60);
    expect(audible()).toHaveLength(sound.events.length);
    const before = [...lit];
    stopSounds();
    expect(audible()).toEqual([]);
    await expect(ended).resolves.toBe(false);
    await pass(5000);
    expect(audible()).toEqual([]);
    expect(lit).toEqual(before);
  });

  it('the next sound starts right after the cut and nothing of the cut touches it', async () => {
    void playSound(sequence);
    await pass(100);
    stopSounds();
    const lit: number[] = [];
    const ended = playSound(next, (i) => lit.push(i));
    await pass(1);
    expect(audible()).toEqual(NEXT);
    await pass(5000);
    await expect(ended).resolves.toBe(true);
    expect(lit).toEqual([0, 1]);
  });

  it('a sound played again takes the place of itself', async () => {
    const first = playSound(sequence);
    await pass(300);
    void playSound(sequence);
    await pass(1);
    expect(audible()).toHaveLength(4);
    await expect(first).resolves.toBe(false);
  });

  it('ten quick taps leave one sound', async () => {
    for (let i = 0; i < 10; i++) void playSound(sequence);
    await pass(1);
    expect(audible()).toHaveLength(4);
  });

  it('the notes of a chord sound together', async () => {
    void playSound(chord);
    await pass(1);
    expect(audible()).toEqual(['C4', 'E4', 'G4']);
    expect(new Set(tone.notes.map((n) => n.at)).size).toBe(1);
  });

  it('a sound still loading when the question goes never plays, not even over the next one', async () => {
    tone.slow = true;
    const late = playSound({ events: [{ at: 0, duration: 1, gain: 1, pitch: 'A4', instrument: 'flute' }] });
    await pass(10);
    stopSounds();
    void playSound(next);
    await pass(1);
    tone.load.forEach((loaded) => loaded());
    await expect(late).resolves.toBe(false);
    await pass(1);
    expect(tone.notes.map((n) => n.pitch)).toEqual(NEXT);
    expect(audible()).toEqual(NEXT);
  });

  it('sounds in a row (the feedback of a wrong chord): the ones left never play', async () => {
    void playInARow([chord, sequence]);
    await pass(100);
    stopSounds();
    void playSound(next);
    await pass(20000);
    expect(tone.notes.map((n) => n.pitch)).toEqual(['C4', 'E4', 'G4', ...NEXT]);
  });

  it('a key tapped: other keys ring on, the same key starts again, and a sound or a cut ends them', async () => {
    void playSound(sequence);
    await pass(10);
    void playKey(72);
    void playKey(74);
    void playKey(72);
    await pass(1);
    expect(audible().sort()).toEqual(['C5', 'D5']);
    void playSound(chord);
    await pass(1);
    expect(audible()).toEqual(['C4', 'E4', 'G4']);
    void playKey(72);
    await pass(1);
    stopSounds();
    expect(audible()).toEqual([]);
  });

  it('paused: it stops and nothing starts (a replay on its timer) until it goes on', async () => {
    void playSound(sequence);
    await pass(10);
    holdSounds(true);
    expect(audible()).toEqual([]);
    await expect(playSound(next)).resolves.toBe(false);
    await playKey(60);
    expect(audible()).toEqual([]);
    holdSounds(false);
    void playSound(next);
    await pass(1);
    expect(audible()).toEqual(NEXT);
  });

  it('the sound turned off: silence at once, and the notes still light up', async () => {
    const lit: number[] = [];
    const ended = playSound(sequence, (i) => lit.push(i));
    await pass(60);
    settings.change({ soundOn: false });
    expect(audible()).toEqual([]);
    await pass(10000);
    await expect(ended).resolves.toBe(true);
    expect(lit).toEqual([0, 1, 2, 3]);
  });

  describe('useSoundLifecycle', () => {
    const render = () =>
      renderHook(
        ({ question, paused, sound }: { question: string; paused: boolean; sound: Sound | undefined }) => {
          useSoundLifecycle(question, paused);
          // as a screen does: the question's sound plays on its own
          useEffect(() => {
            if (sound) void playSound(sound);
          }, [sound]);
        },
        { initialProps: { question: 'q1', paused: false, sound: sequence as Sound | undefined } },
      );

    it('the next question: the sound before stops, its own sound plays', async () => {
      const { rerender } = render();
      await pass(100);
      rerender({ question: 'q2', paused: false, sound: next });
      await pass(1);
      expect(audible()).toEqual(NEXT);
    });

    it('a next question in silence, the pause and leaving: all stop the sound', async () => {
      const { rerender, unmount } = render();
      await pass(100);
      rerender({ question: 'q2', paused: false, sound: undefined });
      expect(audible()).toEqual([]);
      void playSound(chord);
      await pass(1);
      rerender({ question: 'q2', paused: true, sound: undefined });
      expect(audible()).toEqual([]);
      rerender({ question: 'q2', paused: false, sound: undefined });
      void playSound(chord);
      await pass(1);
      expect(audible()).toHaveLength(3);
      unmount();
      expect(audible()).toEqual([]);
    });
  });
});
