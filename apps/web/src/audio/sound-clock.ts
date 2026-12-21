/**
 * The clock of the sounds: how long the app waits for a sound to end, between two sounds and
 * before playing one again. Always real time in the app. The browser tests of whole rounds set
 * `window.__clubeSoundTime` (a fraction, e.g. 0.05) to wait less: the answers still stay closed
 * until every sound has "played to its end", only that end comes sooner. Tests about listening
 * itself (a melody heard to the end, the sound off, a sound that fails) run in real time.
 */
export function soundMs(ms: number): number {
  const scale = (globalThis as { __clubeSoundTime?: unknown }).__clubeSoundTime;
  return typeof scale === 'number' && scale > 0 && scale < 1 ? ms * scale : ms;
}
