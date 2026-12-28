/**
 * The signatures of a question (Fase 11.1): what counts as the same question for the student,
 * checked on questions the generators really draw, one case per kind of difference.
 */
import { describe, expect, it } from 'vitest';
import type { TrailQuestion } from '../keyboard/questions';
import { rightAnswerKey } from '../keyboard/rounds';
import { drawEvidencedRound } from './index';
import { questionSignatures } from './signature';

/** Questions of a family, drawn from many rounds of its level. */
function questionsOf(part: string, level: number, family: string, rounds = 60): TrailQuestion[] {
  return Array.from({ length: rounds }, (_, seed) => drawEvidencedRound(part, level, seed + 1, seed % 4))
    .flat()
    .filter((q) => q.family === family)
    .map((q) => q.question);
}

/** Two questions of the list that `pair` accepts. */
function findPair(questions: readonly TrailQuestion[], pair: (a: TrailQuestion, b: TrailQuestion) => boolean) {
  for (const [i, a] of questions.entries())
    for (const b of questions.slice(i + 1)) if (pair(a, b)) return [a, b] as const;
  throw new Error('no such pair drawn');
}

const json = (q: TrailQuestion) => JSON.stringify({ ...q, index: 0 });
const sig = questionSignatures;

describe('the same question rearranged is the same question', () => {
  it('EM04 (T8.1 N2): Dó maior built from a shuffled bank, the same build and the same answer', () => {
    const [a, b] = findPair(questionsOf('T8.1', 2, 'EM04'), (x, y) => json(x) !== json(y));
    expect(sig(a).arranged).toBe(sig(b).arranged);
    // the rule "the same answer at most 3 in a row" sees it: values, not the places of the cards
    expect(rightAnswerKey(a)).toBe(rightAnswerKey(b));
  });

  it('AC13 (T9.2 N2): Fá♯ and Dó♯ to put in order, whichever card comes first', () => {
    const [a, b] = findPair(questionsOf('T9.2', 2, 'AC13'), (x, y) => json(x) !== json(y));
    expect(sig(a).arranged).toBe(sig(b).arranged);
    expect(rightAnswerKey(a)).toBe(rightAnswerKey(b));
  });

  it('A3 (T6.2 N1): the same four diagrams in another order', () => {
    const [a, b] = findPair(questionsOf('T6.2', 1, 'A3'), (x, y) => json(x) !== json(y));
    expect(sig(a).arranged).toBe(sig(b).arranged);
  });

  it('pairs: the same pairs, the cards in another order', () => {
    const questions = questionsOf('T9.2', 2, 'AC11', 120);
    const [a, b] = findPair(questions, (x, y) => json(x) !== json(y) && sig(x).arranged === sig(y).arranged);
    expect(rightAnswerKey(a)).toBe(rightAnswerKey(b));
  });
});

describe('what stays a difference', () => {
  it('different scales are different questions (T8.6 N1, EM31: the whole scale going down)', () => {
    const questions = questionsOf('T8.6', 1, 'EM31');
    const scales = new Set(questions.map((q) => (q.kind === 'scaleSequence' ? JSON.stringify(q.scale) : '')));
    expect(scales.size).toBeGreaterThan(1);
    const [a, b] = findPair(
      questions,
      (x, y) =>
        x.kind === 'scaleSequence' && y.kind === 'scaleSequence' && JSON.stringify(x.scale) !== JSON.stringify(y.scale),
    );
    expect(sig(a).arranged).not.toBe(sig(b).arranged);
    expect(sig(a).musical).not.toBe(sig(b).musical);
    expect(rightAnswerKey(a)).not.toBe(rightAnswerKey(b));
  });

  it('the stretch of the keyboard shown (T2.2 N1, "toque o Dó"): finding it in another stretch is a new question', () => {
    const [a, b] = findPair(
      questionsOf('T2.2', 1, 'D1'),
      (x, y) => x.kind === 'find' && y.kind === 'find' && x.keyboard.first !== y.keyboard.first,
    );
    expect(sig(a).musical).not.toBe(sig(b).musical);
  });

  it('a choice between two (T5.7 N1, AL): the other rhythm is half of the comparison', () => {
    const [a, b] = findPair(
      questionsOf('T5.7', 1, 'AL', 200),
      (x, y) =>
        x.kind === 'listen' &&
        y.kind === 'listen' &&
        JSON.stringify(x.sounds) === JSON.stringify(y.sounds) &&
        sig(x).arranged !== sig(y).arranged,
    );
    expect(sig(a).musical).not.toBe(sig(b).musical);
  });

  it('sounds compared by label ("Som 1", "Som 2"): another sound compared is another question', () => {
    const [q] = questionsOf('T1.2', 1, 'AG').filter(
      (x) => x.kind === 'listen' && x.sounds.length >= 2 && x.options.length >= 2,
    );
    expect(q).toBeDefined();
    if (q?.kind !== 'listen') return;
    const other: TrailQuestion = { ...q, sounds: [...q.sounds].reverse() };
    expect(sig(other).musical).not.toBe(sig(q).musical);
  });
});

describe('similar questions: the same stimulus and answer, other wrong options', () => {
  it('NM (T3.4 N1): the same note on the staff with other names offered is similar, not the same', () => {
    const [a, b] = findPair(
      questionsOf('T3.4', 1, 'NM'),
      (x, y) => sig(x).musical === sig(y).musical && sig(x).arranged !== sig(y).arranged,
    );
    expect(sig(a).arranged).not.toBe(sig(b).arranged);
  });
});

describe('signatures do not depend on the order of the fields (Fase 11.2)', () => {
  /** The value with the fields of every object in reverse order, arrays kept. */
  const reversed = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(reversed)
      : value && typeof value === 'object'
        ? Object.fromEntries(
            Object.entries(value)
              .reverse()
              .map(([k, v]) => [k, reversed(v)]),
          )
        : value;

  it.each([
    ['T1.2', 5],
    ['T5.6', 1],
    ['T6.8', 1],
    ['T7.3', 2],
    ['T8.4', 1],
    ['T9.5', 2],
  ])('keeps both signatures of %s N%i with every object written in another order', (part, level) => {
    for (const q of drawEvidencedRound(part, level, 7, 0)) {
      expect(questionSignatures(reversed(q.question) as TrailQuestion)).toEqual(questionSignatures(q.question));
    }
  });

  it('still tells apart two sequences with the same items in another order', () => {
    const [q] = questionsOf('T8.1', 2, 'EM04', 1);
    const answer = (q as Extract<TrailQuestion, { answer: readonly unknown[] }>).answer;
    expect(answer.length).toBeGreaterThan(1);
    const backwards = { ...q, answer: [...answer].reverse() } as TrailQuestion;
    expect(questionSignatures(backwards).arranged).not.toBe(questionSignatures(q!).arranged);
  });
});
