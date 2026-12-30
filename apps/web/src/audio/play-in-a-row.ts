import type { Sound } from '@clube/games';
import { playSound } from './sounds';

/** Plays sounds one after the other. Once one is cut (next question, another sound), the rest never plays. */
export async function playInARow(sounds: readonly Sound[]): Promise<void> {
  for (const sound of sounds) {
    if ((await playSound(sound).catch(() => undefined)) === false) return;
  }
}
