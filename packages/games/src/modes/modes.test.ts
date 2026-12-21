import { describe, expect, it } from 'vitest';
import { gradeAnswer } from '../keyboard/questions';
import { noteAsked } from '../keyboard/rounds';
import { drawTrailRound } from '../v2';
import { TRAIL } from '../trail';
import {
  challengePart,
  drawMixedRound,
  challengeSeed,
  practiceGamesOf,
  questionTarget,
  reviewTarget,
  partSubject,
  drawReviewRound,
  saoPauloDate,
  streakDays,
} from './modes';

describe('Treino livre', () => {
  it('lists the games each stage has', () => {
    expect(practiceGamesOf('T2', TRAIL)).toEqual(['find', 'lightning', 'listen', 'sequence']);
    expect(practiceGamesOf('T3', TRAIL)).toEqual(['find', 'lightning', 'listen', 'place', 'sequence']);
    expect(practiceGamesOf('T4', TRAIL)).toEqual(['find', 'lightning', 'listen', 'spot', 'pairs', 'place', 'sequence']);
    expect(practiceGamesOf('T9', TRAIL)).toEqual([]);
  });

  it('draws 10 questions from the parts, the same for the same seed, numbered in order', () => {
    const parts = [
      { substage: 'T2.1', level: 1 },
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
  it('groups errors by subject, whatever the type of the question', () => {
    for (const q of drawTrailRound('T2.3', 1, 7)) expect(questionTarget(q)).toBe(`note:${noteAsked(q)}`);
    for (const q of drawTrailRound('T2.4', 3, 7)) expect(questionTarget(q)).toMatch(/^note:[A-G]$/);
    for (const q of drawTrailRound('T3.5', 2, 7)) expect(questionTarget(q)).toBe(`staff:${noteAsked(q)}`);
    // T2.2 is about the Dó, also when it asks for the key beside it
    for (const q of drawTrailRound('T2.2', 1, 7)) expect(questionTarget(q)).toBe('note:C');
    const groups = drawTrailRound('T2.1', 1, 7).map((q) => questionTarget(q));
    for (const group of groups) expect(group).toMatch(/^find:(group|inside|neighbor:left):[23]$/);
  });

  it('a stored question can be graded again (it survives JSON)', () => {
    const q = drawTrailRound('T2.3', 1, 3).find((x) => x.kind === 'find')!;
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
    expect(challengePart(TRAIL, ['T1', 'T2'], 5)).toMatch(/^T2\.[1-7]$/);
    expect(challengePart(TRAIL, ['T1'], 5)).toMatch(/^T1\./);
    expect(challengePart(TRAIL, [], 5)).toBeUndefined();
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

describe('review subjects', () => {
  const listen = (substage: string, level: number) => drawTrailRound(substage, level, 7);

  it('a note keeps the note as its subject', () => {
    const q = drawTrailRound('T2.3', 1, 3)[0]!;
    expect(reviewTarget(q, 1)).toBe(questionTarget(q));
    expect(partSubject(reviewTarget(q, 1))).toBeUndefined();
  });

  it('a sound question has the part and level as its subject, never the answer', () => {
    for (const q of listen('T1.2', 3)) expect(reviewTarget(q, 3, { optionIndex: 0 })).toBe('listen:L3');
    for (const q of listen('T1.3', 1)) expect(reviewTarget(q, 1)).toBe('listen:L1');
    expect(partSubject('listen:L3')).toEqual({ level: 3 });
  });

  it('in T1.6 the two instruments mixed up are the subject', () => {
    const q = listen('T1.6', 2).find((x) => x.kind === 'listen' && x.prompt === 't1WhichInstrument')!;
    if (q.kind !== 'listen') throw new Error('listen');
    const wrong = (q.correctIndex + 1) % q.options.length;
    const target = reviewTarget(q, 2, { optionIndex: wrong });
    const pair = [String(q.options[q.correctIndex]!.value), String(q.options[wrong]!.value)].sort();
    expect(target).toBe(`listen:L2:pair:${pair.join(':')}`);
    expect(partSubject(target)).toEqual({ level: 2, pair });
  });

  it('the Revisão draws a new question of the same part and level', () => {
    const missed = listen('T1.2', 3)[0]!;
    const review = (substage: string, target: string, seed: number) =>
      drawReviewRound([{ substage, target, question: missed }], seed)[0]!.question;
    const a = review('T1.2', 'listen:L3', 1);
    const b = review('T1.2', 'listen:L3', 2);
    expect(a.kind).toBe('listen');
    expect(a).not.toEqual(b);
    // a subject that no draw asks any more: the question that was missed
    expect(review('T2.3', 'find:group:9', 1)).toEqual({ ...missed, index: 0 });
    for (let seed = 1; seed <= 20; seed++) {
      const q = review('T1.6', 'listen:L2:pair:flute:piano', seed);
      if (q.kind !== 'listen') throw new Error('listen');
      const there = [...q.options.map((o) => String(o.value)), ...q.sounds.map((s) => s.events[0]!.instrument!)];
      expect(there).toEqual(expect.arrayContaining(['flute', 'piano']));
    }
  });
});
