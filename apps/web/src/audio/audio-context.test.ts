import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** A fake Tone.js context: its state, and whether `resume` settles (iOS: it may never do). */
const audio = vi.hoisted(() => ({
  state: 'running' as string,
  resumeSettles: true,
  made: 0,
  resumes: 0,
}));

vi.mock('tone', () => {
  class Context {
    state = audio.state;
    resume() {
      audio.resumes++;
      if (!audio.resumeSettles) return new Promise<void>(() => {});
      this.state = 'running';
      return Promise.resolve();
    }
    constructor() {
      audio.made++;
    }
  }
  let current = new Context();
  return {
    Context,
    getContext: () => current,
    setContext: (context: Context) => (current = context),
    start: () => current.resume(),
  };
});

/** A fresh copy of the module (its state lives between calls, like on the page). */
const load = async () => {
  vi.resetModules();
  return import('./audio-context');
};

describe('the audio context on phones (iOS suspends it)', () => {
  beforeEach(() => {
    audio.state = 'running';
    audio.resumeSettles = true;
    audio.made = 0;
    audio.resumes = 0;
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it('a running context starts at once', async () => {
    const { startAudio } = await load();
    await expect(startAudio()).resolves.toBe(true);
  });

  it('a start that never settles is given up, so the sound button does not stay lit', async () => {
    audio.state = 'suspended';
    audio.resumeSettles = false;
    const { START_TIMEOUT_MS, startAudio } = await load();
    const started = startAudio();
    await vi.advanceTimersByTimeAsync(START_TIMEOUT_MS);
    await expect(started).resolves.toBe(false);
  });

  it('after that, the next tap makes a new context (what reloading the page did) and the sound plays', async () => {
    audio.state = 'suspended';
    audio.resumeSettles = false;
    const { START_TIMEOUT_MS, onContextReplaced, startAudio, wakeAudio } = await load();
    const replaced = vi.fn();
    onContextReplaced(replaced);
    const first = startAudio();
    await vi.advanceTimersByTimeAsync(START_TIMEOUT_MS);
    await first;
    const before = audio.made;
    audio.resumeSettles = true;
    wakeAudio();
    expect(audio.made).toBe(before + 1);
    expect(replaced).toHaveBeenCalledOnce();
    await expect(startAudio()).resolves.toBe(true);
  });

  it('an interrupted context (iOS) is replaced at the tap; a suspended one is only resumed', async () => {
    const { loadTone, wakeAudio } = await load();
    const Tone = await loadTone();
    const made = audio.made;
    (Tone.getContext() as unknown as { state: string }).state = 'suspended';
    wakeAudio();
    expect(audio.made).toBe(made);
    expect(audio.resumes).toBe(1);
    (Tone.getContext() as unknown as { state: string }).state = 'interrupted';
    wakeAudio();
    expect(audio.made).toBe(made + 1);
  });

  it('after the screen is locked, the next tap makes a new context even if iOS still says running', async () => {
    const { installAudioWake, loadTone } = await load();
    installAudioWake();
    await loadTone();
    const made = audio.made;
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    visibility.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    document.dispatchEvent(new Event('pointerdown'));
    expect(audio.made).toBe(made + 1);
    // once: the taps after that keep the new context
    document.dispatchEvent(new Event('pointerdown'));
    expect(audio.made).toBe(made + 1);
    visibility.mockRestore();
  });

  it('before the first sound, a tap does nothing (Tone.js is not loaded yet)', async () => {
    const { wakeAudio } = await load();
    wakeAudio();
    expect(audio.resumes).toBe(0);
  });
});
