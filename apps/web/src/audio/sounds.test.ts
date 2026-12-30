import { parsePitchedNote } from '@clube/theory';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { settings } from '../settings/settings';
import { playKey, playNote, preloadPiano } from './piano';
import { SYNTH_TRIM_DB, playSound, preloadSounds } from './sounds';

const tone = vi.hoisted(() => ({ start: vi.fn(() => Promise.resolve()), notes: vi.fn(), samplers: vi.fn() }));
const synth = vi.hoisted(() => ({
  gains: [] as number[],
  ramps: [] as number[],
  made: [] as unknown[],
  played: [] as unknown[][],
}));
vi.mock('tone', () => {
  class Node {
    connect() {
      return this;
    }
    toDestination() {
      return this;
    }
    dispose() {}
  }
  class Gain extends Node {
    gain = {
      linearRampTo: () => {},
      setValueAtTime: () => {},
      exponentialRampToValueAtTime: (value: number) => synth.ramps.push(value),
    };
    constructor(value: number) {
      super();
      // 1: the output of the playback itself
      if (value !== 1) synth.gains.push(value);
    }
  }
  class Synth extends Node {
    constructor(options: unknown) {
      super();
      synth.made.push(options);
    }
    triggerAttackRelease(...args: unknown[]) {
      synth.played.push(args);
    }
  }
  class NoiseSynth extends Synth {}
  return {
    Gain,
    Synth,
    NoiseSynth,
    start: tone.start,
    getContext: () => ({ state: 'running', resume: () => Promise.resolve() }),
    now: () => 0,
    immediate: () => 0,
    ToneAudioBuffers: class {
      constructor(options: { onload: () => void }) {
        tone.samplers();
        queueMicrotask(options.onload);
      }
      get = () => ({});
    },
    Sampler: class extends Node {
      triggerAttackRelease = tone.notes;
    },
  };
});

const SOUND = {
  events: [
    { at: 0, duration: 0.01, gain: 1, pitch: 'C4', instrument: 'piano' as const },
    { at: 0.02, duration: 0.01, gain: 1, pitch: 'E4', instrument: 'piano' as const },
  ],
};

describe('the sound of the app', () => {
  afterEach(() => settings.change({ soundOn: true }));

  it('off: nothing is loaded or played, but the notes still light up in order', async () => {
    settings.change({ soundOn: false });
    const lit: number[] = [];
    preloadPiano();
    await preloadSounds([SOUND]);
    await playNote(parsePitchedNote('C4'));
    await playKey(60);
    await playSound(SOUND, (i) => lit.push(i));
    expect(lit).toEqual([0, 1]);
    for (const used of Object.values(tone)) expect(used).not.toHaveBeenCalled();
  });

  it('on: the notes play', async () => {
    const lit: number[] = [];
    await playSound(SOUND, (i) => lit.push(i));
    expect(tone.notes).toHaveBeenCalledTimes(2);
    expect(lit).toEqual([0, 1]);
  });

  it('T1 v2.0: a generated sound has its own level in dB, its envelope and its ramp', async () => {
    await playSound({
      events: [
        { at: 0, duration: 0.2, gain: 1, pitch: 'A4', synth: 'triangle', levelDb: -6 },
        { at: 0.02, duration: 0.2, gain: 1, synth: 'pinkNoise', levelDb: -12, endLevelDb: 0 },
      ],
    });
    // the level of the event plus the trim of its wave, as a gain: 10^(dB/20)
    expect(synth.gains[0]).toBeCloseTo(10 ** ((-6 + SYNTH_TRIM_DB.triangle) / 20));
    expect(synth.gains[1]).toBeCloseTo(10 ** ((-12 + SYNTH_TRIM_DB.pinkNoise) / 20));
    expect(synth.ramps).toEqual([expect.closeTo(10 ** (SYNTH_TRIM_DB.pinkNoise / 20))]);
    expect(synth.made[0]).toMatchObject({ oscillator: { type: 'triangle' }, envelope: { attack: 0.02, sustain: 1 } });
    expect(synth.made[1]).toMatchObject({ noise: { type: 'pink' } });
    // the tone with its pitch and length; the noise with its length only
    expect(synth.played[0]!.slice(0, 2)).toEqual(['A4', 0.2]);
    expect(synth.played[1]![0]).toBe(0.2);
  });

  it('T5: a sound shorter than 0.1 s (the metronome click) starts at once', async () => {
    await playSound({ events: [{ at: 0, duration: 0.05, gain: 0.4, pitch: 'E6', synth: 'sine', levelDb: -8 }] });
    expect(synth.made.at(-1)).toMatchObject({ oscillator: { type: 'sine' }, envelope: { attack: 0.001 } });
  });
});
