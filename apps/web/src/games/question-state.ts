import { useState } from 'react';

/**
 * A choice that belongs to one question (the key or the option picked before "Pronto"): it is
 * kept with the question it was made on, so the next question starts with nothing chosen.
 */
export function useQuestionChoice<T>(current: number): [T | undefined, (value: T) => void] {
  const [choice, setChoice] = useState<{ question: number; value: T }>();
  return [choice?.question === current ? choice.value : undefined, (value) => setChoice({ question: current, value })];
}
