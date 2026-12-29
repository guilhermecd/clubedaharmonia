/**
 * The questions of Ouça e responda that must be heard before the answer, whatever is heard.
 */
import type { DrawState } from '../drawing';
import type { ListenOption, ListenQuestion, Sound } from './questions';

const LISTEN_BASE = { mustHear: true, soundRequired: true, evenTiming: true } as const;

export function listenQuestion(
  state: DrawState,
  prompt: ListenQuestion['prompt'],
  sounds: readonly Sound[],
  options: readonly ListenOption[],
  correctIndex: number,
  more: Partial<ListenQuestion> = {},
): ListenQuestion {
  return { kind: 'listen', index: state.index, prompt, sounds, options, correctIndex, ...LISTEN_BASE, ...more };
}

export const twoSounds: readonly ListenOption[] = [
  { kind: 'text', value: 'sound1' },
  { kind: 'text', value: 'sound2' },
];
