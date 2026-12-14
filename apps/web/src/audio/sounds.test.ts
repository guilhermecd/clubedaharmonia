import { parsePitchedNote } from '@clube/theory';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { settings } from '../settings/settings';
import { playKey, playNote, preloadPiano } from './piano';
import { playSound, preloadSounds } from './sounds';

const tone = vi.hoisted(() => ({ start: vi.fn(), notes: vi.fn(), samplers: vi.fn() }));
vi.mock('tone', () => ({
  start: tone.start,
  now: () => 0,
  Sampler: class {
    constructor(options: { onload: () => void }) {
      tone.samplers();
      queueMicrotask(options.onload);
    }
    toDestination() {
      return this;
    }
    releaseAll() {}
    triggerAttackRelease = tone.notes;
  },
}));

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
});
