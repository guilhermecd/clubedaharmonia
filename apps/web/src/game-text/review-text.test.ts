import i18n from '../i18n';
import { describe, expect, it } from 'vitest';
import type { ReviewItemDto } from '../api/generated';
import { reviewItemText } from './review-text';

const t = i18n.t.bind(i18n);
const item = (question: object, rightAnswer: object, lastAnswer: object, misses = 1) =>
  ({
    stage: 'T4',
    substage: 'T4.6',
    source: 'trail',
    misses,
    question,
    rightAnswer,
    lastAnswer,
  }) as unknown as ReviewItemDto;

describe('the Revisão of notes written or linked', () => {
  const write = { type: 'note', letter: 'D' };
  const place = { kind: 'place', index: 0, clefSign: 'bass', write, start: 0, minStep: 0, maxStep: 8 };

  it('Ponha na pauta: the note with its clef, and where the student put it', () => {
    const text = reviewItemText(t, item(place, { step: 4 }, { step: 5 }));
    expect(text.subject).toContain('Ré');
    expect(text.subject).toContain('clave de fá');
    expect(text.lastAnswer).toBe('Você marcou Mi');
  });

  it('the right name in another octave only says how many times', () => {
    const text = reviewItemText(t, item({ ...place, minStep: -4 }, { step: 4 }, { step: -3 }, 2));
    expect(text.lastAnswer).not.toContain('Você marcou');
    expect(text.lastAnswer).toContain('2');
  });

  it('Pares: the first note linked to a wrong name', () => {
    const note = (letter: string, octave: number) => ({ letter, accidental: 0, octave });
    const pairs = {
      kind: 'pairs',
      index: 0,
      pairCards: [{ note: note('G', 4) }, { note: note('D', 3), clefSign: 'bass' }, { note: note('B', 4) }],
      names: ['G', 'D', 'B'],
    };
    const text = reviewItemText(t, item(pairs, { pairs: [0, 1, 2] }, { pairs: [0, 2, 1] }));
    expect(text.subject).toContain('Ré');
    expect(text.lastAnswer).toBe('Você marcou Si');
  });
});
