import { describe, expect, it } from 'vitest';
import { toAnswerDto } from './to-answer-dto';

describe('an answer as the API takes it', () => {
  it('copies each kind of answer', () => {
    expect(toAnswerDto({ optionIndex: 2 })).toEqual({ optionIndex: 2 });
    expect(toAnswerDto({ step: -1 })).toEqual({ step: -1 });
    expect(toAnswerDto({ keys: [60, 62] })).toEqual({ keys: [60, 62] });
    expect(toAnswerDto({ pairs: [1, 0] })).toEqual({ pairs: [1, 0] });
    expect(toAnswerDto({ names: ['C', 'D'] })).toEqual({ names: ['C', 'D'] });
    expect(toAnswerDto({ order: [2, 0, 1] })).toEqual({ order: [2, 0, 1] });
    expect(toAnswerDto({ optionIndexes: [0, 2] })).toEqual({ optionIndexes: [0, 2] });
    // T9: the places of a row; the signs of a key signature, an empty one included
    expect(toAnswerDto({ steps: [3, 4, 5] })).toEqual({ steps: [3, 4, 5] });
    expect(toAnswerDto({ keySigns: [{ sign: 'sharp', step: 8 }] })).toEqual({ keySigns: [{ sign: 'sharp', step: 8 }] });
    expect(toAnswerDto({ keySigns: [] })).toEqual({ keySigns: [] });
  });
});
