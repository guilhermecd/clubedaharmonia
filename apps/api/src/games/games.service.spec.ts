import { drawTrebleReadingRound } from '@clube/games';
import { describe, expect, it } from 'vitest';
import { publicQuestions } from './games.service.js';

describe('publicQuestions', () => {
  it('redraws the same round from the same seed', () => {
    expect(publicQuestions(99)).toEqual(publicQuestions(99));
    expect(publicQuestions(99)).toHaveLength(10);
  });

  it('sends plain notes and the 4 options, never the right answer', () => {
    const [first] = publicQuestions(5);
    expect(first?.note).toEqual({ letter: expect.any(String), accidental: 0, octave: expect.any(Number) });
    expect(first?.options).toHaveLength(4);
    expect(Object.keys(first ?? {}).sort()).toEqual(['index', 'note', 'options']);
  });

  it('keeps the same questions the grading uses', () => {
    const graded = drawTrebleReadingRound(7);
    publicQuestions(7).forEach((q, i) => expect(q.options).toEqual(graded[i]?.options));
  });
});
