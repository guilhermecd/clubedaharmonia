import { afterEach, describe, expect, it } from 'vitest';
import { scaledMs, soundMs } from './sound-clock';

const set = (value: unknown) => ((globalThis as { __clubeSoundTime?: unknown }).__clubeSoundTime = value);

describe('the clock of the sounds', () => {
  afterEach(() => set(undefined));

  it('is real time unless a test shortens it', () => {
    expect(soundMs(900)).toBe(900);
  });

  it('the build of the tests follows the shortcut (the app built for people drops it)', () => {
    set(0.05);
    expect(soundMs(1000)).toBe(50);
  });

  it('only shorter, never longer, zero or by a text', () => {
    expect(scaledMs(1000, 0.05)).toBe(50);
    for (const value of [2, 0, -1, '0.05', undefined]) expect(scaledMs(1000, value)).toBe(1000);
  });
});
