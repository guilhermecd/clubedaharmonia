import type { Sound } from '@clube/games';
import { soundLength } from '../../audio/sounds';

/** Seconds of silence between two examples of a card. */
const BETWEEN = 0.6;

/** The sounds of a card, one after the other. */
export function inTurn(...sounds: Sound[]): Sound {
  let start = 0;
  const events = sounds.flatMap((sound) => {
    const moved = sound.events.map((e) => ({ ...e, at: e.at + start }));
    start += soundLength(sound) + BETWEEN;
    return moved;
  });
  return { events };
}
