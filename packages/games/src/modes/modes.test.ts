import { describe, expect, it } from 'vitest';
import { gradeAnswer } from '../keyboard/questions';
import { drawTrailRound } from '../keyboard/rounds';
import {
  challengePart,
  challengeSeed,
  drawMixedRound,
  practiceGamesOf,
  questionTarget,
  saoPauloDate,
  streakDays,
} from './modes';

describe('Treino livre', () => {
  it('lists the games each stage has', () => {
    expect(practiceGamesOf('T2')).toEqual(['find', 'lightning', 'listen']);
    expect(practiceGamesOf('T3')).toEqual(['lightning']);
    expect(practiceGamesOf('T9')).toEqual([]);
  });

  it('draws 10 questions from the parts, the same for the same seed, numbered in order', () => {
    const parts = [
      { substage: 'T2.1', level: 2 },
      { substage: 'T2.3', level: 1 },
    ];
    const round = drawMixedRound(parts, 42);
    expect(round).toHaveLength(10);
    expect(round.map((q) => q.question.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(new Set(round.map((q) => q.substage))).toEqual(new Set(['T2.1', 'T2.3']));
    expect(drawMixedRound(parts, 42)).toEqual(round);
  });
});

describe('Revisão', () => {
  it('groups errors by subject: the same note in the same kind of question', () => {
    const round = drawTrailRound('T2.3', 1, 7);
    for (const q of round) expect(questionTarget(q)).toMatch(/^find:note:[A-G]$/);
    const staff = drawTrailRound('T3.1', 1, 7);
    expect(questionTarget(staff[0]!)).toMatch(/^staff:[A-G]\d$/);
  });

  it('a stored question can be graded again (it survives JSON)', () => {
    const q = drawTrailRound('T2.3', 1, 3)[0]!;
    const stored = JSON.parse(JSON.stringify(q)) as typeof q;
    expect(stored.kind).toBe('find');
    if (stored.kind === 'find') expect(gradeAnswer(stored, { keys: [stored.targets[0]!] }).result).toBe('correct');
  });
});

describe('Desafio do dia', () => {
  it('the same class and day give the same seed; another day, another seed', () => {
    expect(challengeSeed('a', '2026-12-13')).toBe(challengeSeed('a', '2026-12-13'));
    expect(challengeSeed('a', '2026-12-14')).not.toBe(challengeSeed('a', '2026-12-13'));
    expect(challengeSeed('a', '2026-12-13')).toBeGreaterThan(0);
  });

  it('picks a part of the latest stage the whole class opened', () => {
    expect(challengePart(['T1', 'T2'], 5)).toMatch(/^T2\.[1-7]$/);
    expect(challengePart(['T1'], 5)).toMatch(/^T1\./);
    expect(challengePart([], 5)).toBeUndefined();
  });

  it('turns the day in São Paulo, not in UTC', () => {
    expect(saoPauloDate(new Date('2026-12-14T02:30:00Z'))).toBe('2026-12-13');
    expect(saoPauloDate(new Date('2026-12-14T03:30:00Z'))).toBe('2026-12-14');
  });
});

describe('dias seguidos', () => {
  it('counts back from today, or from yesterday when today was not played yet', () => {
    expect(streakDays(['2026-12-13', '2026-12-12', '2026-12-11', '2026-12-09'], '2026-12-13')).toBe(3);
    expect(streakDays(['2026-12-12', '2026-12-11'], '2026-12-13')).toBe(2);
    expect(streakDays(['2026-12-10'], '2026-12-13')).toBe(0);
    expect(streakDays([], '2026-12-13')).toBe(0);
  });
});
