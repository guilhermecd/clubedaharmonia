import type { PublicQuestion } from '@clube/games';
import type { TFunction } from 'i18next';
import { keyAnswerText, letterName } from './keyboard-text';
import { staffAnswerText } from './staff-game-text';

/** Words of an option answer: a note name, or "2ª linha". */
export function optionWords(t: TFunction, q: PublicQuestion, index: number): string | undefined {
  if (q.kind === 'find' || q.kind === 'listen' || q.kind === 'spot') return undefined;
  if (q.kind === 'staffText') return q.options[index] && staffAnswerText(t, q.options[index]);
  if (q.kind === 'keyChoice') return q.options[index] && keyAnswerText(t, q.options[index]);
  return q.options[index] && letterName(q.options[index]);
}
