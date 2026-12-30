import type { TrailAnswer } from '@clube/games';
import type { SubmitAnswerDto } from '../api/generated';

/** An answer as the API takes it (`SubmitAnswerDto`, without the position and the time). */
export function toAnswerDto(answer: TrailAnswer): Omit<SubmitAnswerDto, 'position' | 'timeMs'> {
  if ('keys' in answer) return { keys: [...answer.keys] };
  if ('pairs' in answer) return { pairs: [...answer.pairs] };
  if ('names' in answer) return { names: [...answer.names] };
  if ('order' in answer) return { order: [...answer.order] };
  if ('optionIndexes' in answer) return { optionIndexes: [...answer.optionIndexes] };
  // T9: the places of a row of notes; the signs of a key signature written
  if ('steps' in answer) return { steps: [...answer.steps] };
  // the notes of a chord written on one column
  if ('notes' in answer) return { notes: answer.notes.map(({ step, sign }) => ({ step, sign })) };
  if ('keySigns' in answer) return { keySigns: answer.keySigns.map(({ sign, step }) => ({ sign, step })) };
  return answer;
}
