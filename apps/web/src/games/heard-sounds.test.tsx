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
  stopSounds: vi.fn(),
  holdSounds: vi.fn(),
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

describe('useHeardSounds · each sound heard counts (Fase 7.1: the answers stuck on "Ouça até o fim")', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    settings.change({ soundOn: true });
  });
  afterEach(() => vi.useRealTimers());

  const list = [of(1), of(1)];
  const render = () =>
    renderHook(() => useHeardSounds(list, { mustHear: true, soundRequired: true, evenTiming: true })).result;
  const tap = async (result: ReturnType<typeof render>, i: number, ms: number) => {
    await act(async () => {
      void result.current.play([i]);
      await vi.advanceTimersByTimeAsync(ms);
    });
  };

  it('"Ouvir 1" tapped while the sounds play on their own, then "Ouvir 2": both heard, the answers open', async () => {
    const result = render();
    // the sounds start on their own; the student taps the first one before the second plays
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    await tap(result, 0, 3000);
    expect(result.current.waiting).toBe(true);
    await tap(result, 1, 3000);
    expect(result.current.waiting).toBe(false);
    expect(result.current.heard).toBe(true);
  });

  it('a sound cut short by another tap does not count; only one of two heard keeps the answers closed', async () => {
    const result = render();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    // "Ouvir 2" cut by "Ouvir 1" before its end
    await tap(result, 1, 200);
    await tap(result, 0, 3000);
    expect(result.current.waiting).toBe(true);
    await tap(result, 1, 3000);
    expect(result.current.waiting).toBe(false);
  });

  it('a sound cut from outside (the round paused) does not count, and the next of the row waits for a tap', async () => {
    sounds.playSound.mockClear();
    sounds.playSound.mockResolvedValueOnce(false as never);
    const result = render();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(sounds.playSound).toHaveBeenCalledTimes(1);
    expect(result.current.playing).toBeUndefined();
    expect(result.current.waiting).toBe(true);
    await tap(result, 0, 3000);
    await tap(result, 1, 3000);
    expect(result.current.waiting).toBe(false);
  });

  it('a sound heard with the app sound off does not count (T1 v2.0, soundRequired)', async () => {
    const result = render();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    sounds.isSoundOn.mockReturnValue(false);
    await tap(result, 0, 3000);
    await tap(result, 1, 3000);
    expect(result.current.heard).toBe(false);
    sounds.isSoundOn.mockReturnValue(true);
    await tap(result, 1, 3000);
    await tap(result, 0, 3000);
    expect(result.current.heard).toBe(true);
  });
});
