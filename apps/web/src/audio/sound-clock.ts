/**
 * Whether this build may shorten the waits of the sounds. Vite writes the value in at build
 * time: only the build of the browser tests (`playwright.config.ts`) and the unit tests have it.
 * In the app people install it is `false`, and the minifier drops the shortcut altogether: the
 * built files never read `__clubeSoundTime` (checked after the build, see `docs/arquitetura.md`).
 */
const TEST_CLOCK = import.meta.env.VITE_TEST_SOUND_CLOCK === 'true' || import.meta.env.MODE === 'test';

/**
 * The clock of the sounds: how long the app waits for a sound to end, between two sounds and
 * before playing one again. Always real time in the app. The browser tests of whole rounds set
 * `window.__clubeSoundTime` (a fraction, e.g. 0.05) to wait less: the answers still stay closed
 * until every sound has "played to its end", only that end comes sooner. Tests about listening
 * itself (a melody heard to the end, the sound off, a sound that fails) run in real time.
 */
export function soundMs(ms: number): number {
  return TEST_CLOCK ? scaledMs(ms, (globalThis as { __clubeSoundTime?: unknown }).__clubeSoundTime) : ms;
}

/** A wait made shorter by a fraction between 0 and 1; anything else leaves it as it is. */
export function scaledMs(ms: number, scale: unknown): number {
  return typeof scale === 'number' && scale > 0 && scale < 1 ? ms * scale : ms;
}
