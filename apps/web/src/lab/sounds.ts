import { type Sound, blockSound, runSound } from '@clube/games';

/** Notes that sound together at full level without distorting: the triads of the trail. */
const FULL_LEVEL_NOTES = 3;

/** The keys at once. With more than three, each one softer, so the whole never distorts. */
export function togetherSound(keys: readonly number[]): Sound {
  const sound = blockSound(keys);
  const gain = Math.min(1, FULL_LEVEL_NOTES / keys.length);
  return gain === 1 ? sound : { ...sound, events: sound.events.map((event) => ({ ...event, gain })) };
}

/** The keys one by one, from the lowest. */
export const oneByOneSound = (keys: readonly number[]): Sound => runSound(keys);
