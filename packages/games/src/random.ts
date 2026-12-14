/**
 * Seeded random numbers: the same seed always draws the same round.
 * Lets the API redraw and check a round from its seed alone.
 */

/** A random number generator returning numbers in [0, 1). */
export type Random = () => number;

/** Mulberry32: small, fast and good enough for games. */
export function seededRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Whole number in [0, max). */
export function randomInt(random: Random, max: number): number {
  return Math.floor(random() * max);
}

/** One item of a non-empty list. */
export function pick<T>(random: Random, items: readonly T[]): T {
  if (items.length === 0) throw new Error('Cannot pick from an empty list');
  return items[randomInt(random, items.length)] as T;
}

/** The items in another order. */
export function shuffle<T>(random: Random, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(random, i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** A new seed for a round, as a positive 32-bit integer. */
export function newSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff) + 1;
}
