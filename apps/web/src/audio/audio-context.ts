import type * as ToneLib from 'tone';

/**
 * The audio context of the page, kept alive on phones.
 *
 * iOS Safari suspends the page's audio when the screen locks, another app plays or the screen
 * recording starts, and then a `resume()` may never settle: the sound button stayed lit and
 * nothing played until the page was reloaded (a new context). So:
 * - every tap resumes the context at once, inside the tap (Safari only lets sound start there);
 * - waiting for the context never hangs: after `START_TIMEOUT_MS` the sound is given up;
 * - a context that did not start, or that iOS marks as interrupted, is replaced by a new one at
 *   the next tap, which is what reloading the page did. The samplers belong to the old context
 *   and are made again (`onContextReplaced`);
 * - so is the context of a page that went out of sight (screen locked, another app): after the
 *   screen is unlocked, iOS may still call it `running` while nothing comes out, and only a new
 *   context plays again.
 */
let tone: typeof ToneLib | undefined;
/** The last start did not reach `running`: the next tap makes a new context. */
let stuck = false;
/** The page went out of sight since the last tap: the next tap makes a new context. */
let wasHidden = false;
const replacedListeners = new Set<() => void>();

/** How long a start may take before the sound is given up (ms). */
export const START_TIMEOUT_MS = 1500;

/** Tone.js, loaded with the first sound. */
export async function loadTone(): Promise<typeof ToneLib> {
  tone ??= await import('tone');
  return tone;
}

/** Runs when the context is replaced: whatever was made on the old one must be made again. */
export function onContextReplaced(listener: () => void): void {
  replacedListeners.add(listener);
}

// 'interrupted' is iOS only and not yet in the DOM types
const isRunning = (Tone: typeof ToneLib) => (Tone.getContext().state as string) === 'running';

function replaceContext(Tone: typeof ToneLib): void {
  Tone.setContext(new Tone.Context(), true);
  stuck = false;
  wasHidden = false;
  for (const listener of replacedListeners) listener();
}

/**
 * Synchronous, inside a tap or a key press: wakes the context up (or replaces it when it is stuck
 * or interrupted). Before the first sound, Tone.js is not loaded yet and there is nothing to do.
 */
export function wakeAudio(): void {
  const Tone = tone;
  if (!Tone) return;
  const state = Tone.getContext().state as string;
  if (state === 'running' && !stuck && !wasHidden) return;
  if (stuck || wasHidden || state === 'interrupted' || state === 'closed') replaceContext(Tone);
  Tone.getContext()
    .resume()
    .catch(() => undefined);
}

/**
 * Starts the context for a sound. True when it is running; false when it did not start in time,
 * so the sound plays in silence and the next tap tries with a new context.
 */
export async function startAudio(): Promise<boolean> {
  const Tone = await loadTone();
  wakeAudio();
  const started = await Promise.race([
    Tone.start().then(
      () => true,
      () => false,
    ),
    new Promise<false>((resolve) => window.setTimeout(() => resolve(false), START_TIMEOUT_MS)),
  ]);
  if (started && isRunning(Tone)) return true;
  stuck = true;
  return false;
}

/** Listens to every tap and key press of the page, to wake the audio up inside it. Once, at start. */
export function installAudioWake(): void {
  for (const type of ['pointerdown', 'touchend', 'keydown'] as const) {
    document.addEventListener(type, wakeAudio, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') wasHidden = true;
  });
}
