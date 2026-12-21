import { describe, expect, it } from 'vitest';
import { isCurrentQuestion } from './questions';

describe('questions of content 1.0 kept in the history', () => {
  it('the stems of T4.8 and the melody up or down of T2.7 are never offered again', () => {
    for (const ask of ['stemDirection', 'stemSide', 'whichStem'])
      expect(isCurrentQuestion({ kind: 'staffText', ask })).toBe(false);
    // stored as a listening question keeps it: in `prompt`
    for (const prompt of ['melodyDirection', 'whichMelody'])
      expect(isCurrentQuestion({ kind: 'listen', prompt })).toBe(false);
    expect(isCurrentQuestion({ kind: 'stemSpot' })).toBe(false);
  });

  it('the questions of 2.0 stay', () => {
    expect(isCurrentQuestion({ kind: 'listen', prompt: 'staffMelody' })).toBe(true);
    expect(isCurrentQuestion({ kind: 'staffText', ask: 'lineOrSpace' })).toBe(true);
  });
});
