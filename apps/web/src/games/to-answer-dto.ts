import type { TrailAnswer } from '@clube/games';
import type { SubmitAnswerDto } from '../api/generated';

/** An answer as the API takes it (`SubmitAnswerDto`, without the position and the time). */
export function toAnswerDto(answer: TrailAnswer): Omit<SubmitAnswerDto, 'position' | 'timeMs'> {
  if ('keys' in answer) return { keys: [...answer.keys] };
  if ('pairs' in answer) return { pairs: [...answer.pairs] };
  if ('names' in answer) return { names: [...answer.names] };
  if ('order' in answer) return { order: [...answer.order] };
  if ('optionIndexes' in answer) return { optionIndexes: [...answer.optionIndexes] };
  return answer;
}
