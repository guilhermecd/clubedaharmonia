/**
 * Ouça e responda about runs of notes: the sound of a run on the piano and the question every family
 * that plays one puts together.
 */
import type { DrawState } from '../drawing';
import { pianoNote, RUN_ATTACK_SECONDS, RUN_NOTE_SECONDS } from './piano';
import type { ListenOption, ListenPrompt, ListenQuestion, Sound } from './questions';

/** Piano notes one after the other, a note every 500 ms, all the same length and level. */
export const runSound = (keys: readonly number[]): Sound => ({
  events: keys.map((k, i) => pianoNote(k, i * RUN_ATTACK_SECONDS, RUN_NOTE_SECONDS)),
});

/** A listening question about runs: heard to its end with the sound on before answering. */
export function runQuestion(
  state: DrawState,
  prompt: ListenPrompt,
  sounds: readonly Sound[],
  options: readonly ListenOption[],
  correctIndex: number,
  more: Partial<ListenQuestion> = {},
): ListenQuestion {
  return {
    kind: 'listen',
    index: state.index,
    prompt,
    sounds,
    options,
    correctIndex,
    mustHear: true,
    soundRequired: true,
    ...more,
  };
}

/** "Som 1", "Som 2" and "Som 3", as many as told. */
export const soundOptions = (n: number): ListenOption[] =>
  (['sound1', 'sound2', 'sound3'] as const).slice(0, n).map((value) => ({ kind: 'text', value }));
