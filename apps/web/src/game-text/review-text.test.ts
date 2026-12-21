import i18n from '../i18n';
import { describe, expect, it } from 'vitest';
import type { Letter } from '@clube/theory';
import type { PitchDto, ReviewItemDto, StoredAnswerDto } from '../api/generated';
import { reviewItemText } from './review-text';

const t = i18n.t.bind(i18n);
/** An error of the Revisão as the API sends it (the generated client's types). */
type Question = ReviewItemDto['question'];
const item = (
  question: Question,
  rightAnswer: StoredAnswerDto,
  lastAnswer: StoredAnswerDto,
  misses = 1,
  substage = 'T4.6',
): ReviewItemDto => ({
  id: 'i1',
  stage: substage.slice(0, 2),
  substage,
  source: 'trail',
  question,
  rightAnswer,
  lastAnswer,
  misses,
  hits: 0,
  level: null,
  pair: null,
});

describe('the Revisão of notes written or linked', () => {
  const place: Question = {
    kind: 'place',
    index: 0,
    clefSign: 'bass',
    prompt: { type: 'note', letter: 'D' },
    start: 0,
    minStep: 0,
    maxStep: 8,
  };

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
    const note = (letter: Letter, octave: number): PitchDto => ({ note: { letter, accidental: 0 }, octave });
    const pairs: Question = {
      kind: 'pairs',
      index: 0,
      cards: [{ note: note('G', 4) }, { note: note('D', 3), clefSign: 'bass' }, { note: note('B', 4) }],
      names: ['G', 'D', 'B'],
    };
    const text = reviewItemText(t, item(pairs, { pairs: [0, 1, 2] }, { pairs: [0, 2, 1] }));
    expect(text.subject).toContain('Ré');
    expect(text.lastAnswer).toBe('Você marcou Si');
  });
});

describe('the Revisão of a run of names (T2 v2.0, no staff)', () => {
  const names: Question = {
    kind: 'sequence',
    index: 0,
    given: 'C',
    direction: 'up',
    places: 4,
    cards: ['D', 'E', 'F', 'G'],
  };

  it('the name missed and the one put in its place, never a note on a staff', () => {
    const right = { names: ['C', 'D', 'E', 'F'] as Letter[] };
    const text = reviewItemText(t, item(names, right, { names: ['C', 'D', 'F', 'E'] }, 1, 'T2.5'));
    expect(text.subject).toBe('Mi');
    expect(text.subject).not.toContain('pauta');
    expect(text.lastAnswer).toBe('Você marcou Fá');
  });
});
