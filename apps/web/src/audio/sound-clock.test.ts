import { afterEach, describe, expect, it } from 'vitest';
import { soundMs } from './sound-clock';

const set = (value: unknown) => ((globalThis as { __clubeSoundTime?: unknown }).__clubeSoundTime = value);

describe('the clock of the sounds', () => {
  afterEach(() => set(undefined));

  it('is real time in the app', () => {
    expect(soundMs(900)).toBe(900);
  });

  it('only the browser tests make it shorter, and never longer, zero or by a text', () => {
    set(0.05);
    expect(soundMs(1000)).toBe(50);
    for (const value of [2, 0, -1, '0.05']) {
      set(value);
      expect(soundMs(1000)).toBe(1000);
    }
  });
});
