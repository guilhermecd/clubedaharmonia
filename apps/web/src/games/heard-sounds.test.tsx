import type { Sound } from '@clube/games';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { settings } from '../settings/settings';
import { useHeardSounds } from './heard-sounds';

// each sound "plays" in no time: only the hook decides how long a button stays lit
const sounds = vi.hoisted(() => ({
  isSoundOn: vi.fn(() => true),
  soundLength: vi.fn((s: { events: { at: number; duration: number }[] }) =>
    Math.max(...s.events.map((e) => e.at + e.duration)),
  ),
  playSound: vi.fn(async (_sound: unknown) => {}),
  preloadSounds: vi.fn(async () => {}),
  stopSounds: vi.fn(async () => {}),
}));
vi.mock('../audio/sounds', () => sounds);

const of = (duration: number): Sound => ({ events: [{ at: 0, duration, gain: 1, pitch: 'C5', synth: 'triangle' }] });

/** When each sound is lit and goes dark, and when the answers open, in ms from the start. */
async function timeline(list: readonly Sound[]) {
  const { result } = renderHook(() => useHeardSounds(list, { mustHear: true, soundRequired: true, evenTiming: true }));
  const changes: string[] = [];
  let last = '';
  for (let ms = 0; ms <= 8000; ms += 50) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });
    const now = `${String(result.current.playing)}|${String(result.current.waiting)}`;
    if (now !== last) changes.push(`${ms}:${now}`);
    last = now;
  }
  return changes;
}

describe('useHeardSounds · evenTiming (T1 v2.0, D6)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    settings.change({ soundOn: true });
  });
  afterEach(() => vi.useRealTimers());

  it('a short and a long sound are lit for the same time, in either order, and the answers open at the same moment', async () => {
    const shortFirst = await timeline([of(0.5), of(2)]);
    const longFirst = await timeline([of(2), of(0.5)]);
    expect(shortFirst).toEqual(longFirst);
    // each lit for the longest (2 s) and a little more, half a second apart
    const lit = shortFirst.map((c) => c.split(':')) as [string, string][];
    const startOf = (state: string) => Number(lit.find(([, s]) => s === state)![0]);
    expect(startOf('1|true') - startOf('0|true')).toBeGreaterThanOrEqual(2000 + 100 + 500 - 50);
    expect(startOf('undefined|false') - startOf('1|true')).toBeGreaterThanOrEqual(2000);
  }, 30000);

  it('one sound played again is lit for the same time, whichever it is', async () => {
    // one list for every render, as a question's sounds are
    const list = [of(0.5), of(2)];
    const { result } = renderHook(() =>
      useHeardSounds(list, { mustHear: true, soundRequired: true, evenTiming: true }),
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });
    const litFor = async (i: number) => {
      await act(async () => {
        void result.current.play([i]);
        await vi.advanceTimersByTimeAsync(0);
      });
      let ms = 0;
      do {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(50);
        });
        ms += 50;
      } while (result.current.playing === i && ms < 5000);
      return ms;
    };
    const first = await litFor(0);
    const second = await litFor(1);
    expect(first).toBeGreaterThanOrEqual(2000);
    expect(first).toBe(second);
  }, 30000);
});
