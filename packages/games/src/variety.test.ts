/**
 * "Variedade na rodada" (sheets of T1, T2 and T3), in 1,000 rounds of every part and level.
 */
import { keyboard, whiteKeyNote } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { longestRun } from './keyboard/rounds';
import {
  type KeyboardView,
  type TrailQuestion,
  TRAIL,
  answerFits,
  drawMixedRound,
  drawReviewRound,
  drawTrailRound,
  gradeAnswer,
  hasOptions,
  rightAnswerOf,
  isYesNo,
  noteAsked,
  questionType,
  reviewTarget,
  rightAnswerKey,
} from './index';

const ROUNDS = 1000;
const LEVELS = TRAIL.flatMap((stage) => stage.substages).flatMap((s) =>
  Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const),
);
const drawn = new Map<string, TrailQuestion[][]>();
function rounds(substage: string, level: number): TrailQuestion[][] {
  const key = `${substage}:${level}`;
  if (!drawn.has(key)) {
    drawn.set(
      key,
      Array.from({ length: ROUNDS }, (_, i) => drawTrailRound(substage, level, i * 7919 + 1)),
    );
  }
  return drawn.get(key)!;
}
/** Types of each level; the levels that are not here have 3 or more. */
const TWO_TYPES = ['T1.2:6', 'T1.3:4', 'T1.4:4', 'T2.7:1', 'T2.7:2'];

describe('variety in a round', () => {
  it.each(LEVELS)('%s level %i: 3 or 4 types, at most 3 in a row, at most 2 of yes or no', (substage, level) => {
    const types = new Set(rounds(substage, level).flat().map(questionType)).size;
    expect(types).toBeGreaterThanOrEqual(TWO_TYPES.includes(`${substage}:${level}`) ? 2 : 3);
    for (const round of rounds(substage, level)) {
      expect(round).toHaveLength(10);
      expect(longestRun(round.map(questionType))).toBeLessThanOrEqual(3);
      expect(round.filter(isYesNo).length).toBeLessThanOrEqual(2);
      // every type of the level is in every round (a review has more types than questions)
      if (!['T2.8', 'T3.8', 'T3.7', 'T4.9'].includes(substage)) {
        expect(new Set(round.map(questionType)).size).toBe(types);
      }
    }
  });

  it.each(LEVELS)('%s level %i: no answer 4 times in a row, no note 3 times', (substage, level) => {
    for (const round of rounds(substage, level)) {
      expect(longestRun(round.map(rightAnswerKey))).toBeLessThanOrEqual(3);
      // T2.2 is all about the Dó
      if (substage !== 'T2.2') expect(longestRun(round.map(noteAsked))).toBeLessThanOrEqual(2);
    }
  });

  it.each(LEVELS)('%s level %i: every question has one right answer of the right shape', (substage, level) => {
    for (const q of rounds(substage, level).slice(0, 100).flat()) {
      const right = q.kind === 'find' ? { keys: q.targets.slice(0, q.taps) } : rightAnswerOf(q);
      expect(answerFits(q, right)).toBe(true);
      expect(gradeAnswer(q, right).result).toBe('correct');
      if (hasOptions(q)) {
        expect(new Set(q.options.map((o) => JSON.stringify(o))).size).toBe(q.options.length);
      }
    }
  });
});

describe('keyboards', () => {
  const viewOf = (q: TrailQuestion): KeyboardView | undefined =>
    q.kind === 'find' || q.kind === 'keyChoice'
      ? q.keyboard
      : q.kind === 'name' && q.stimulus.type === 'key'
        ? q.stimulus.keyboard
        : undefined;
  const whites = (view: KeyboardView) =>
    keyboard(view.first, view.whiteKeys)
      .filter((k) => k.color === 'white')
      .map((k) => k.midi);
  const withKeys = LEVELS.filter(([id, level]) => rounds(id, level).some((r) => r.some(viewOf)));

  it.each(withKeys)('%s level %i: the right key is never the same one on screen', (substage, level) => {
    const places = new Map<string, number>();
    let total = 0;
    for (const q of rounds(substage, level).flat()) {
      const view = viewOf(q);
      if (!view) continue;
      // the key to tap, or the lit key to name; the group questions take any key of a group
      const key =
        q.kind === 'find'
          ? q.targets[0]!
          : q.kind === 'name'
            ? view.lit[0]!
            : q.kind === 'keyChoice' && q.ask === 'whichKey'
              ? view.lit[q.correctIndex]!
              : undefined;
      if (key === undefined) continue;
      const before = whites(view).filter((k) => k <= key).length;
      const place = `${whiteKeyNote(key) ? 'white' : 'black'}${before}`;
      places.set(place, (places.get(place) ?? 0) + 1);
      total++;
    }
    for (const [place, count] of places) expect(count / total, place).toBeLessThanOrEqual(0.4);
  });

  it.each(withKeys.filter(([id]) => ['T2.1', 'T2.2', 'T2.4', 'T2.6', 'T2.8'].includes(id)))(
    '%s level %i: no group of black keys is cut at the edge of the keyboard',
    (substage, level) => {
      for (const q of rounds(substage, level).flat()) {
        const view = viewOf(q);
        if (!view) continue;
        const blacks = keyboard(view.first, view.whiteKeys)
          .filter((k) => k.color === 'black')
          .map((k) => k.midi);
        const groups: number[][] = [];
        for (const key of blacks) {
          if (groups.length > 0 && key - groups.at(-1)!.at(-1)! === 2) groups.at(-1)!.push(key);
          else groups.push([key]);
        }
        // a group of 2 is Dó♯ Ré♯; a group of 3 is Fá♯ Sol♯ Lá♯
        for (const group of groups) expect(group.length).toBe(group[0]! % 12 === 1 ? 2 : 3);
      }
    },
  );
});

describe('rounds of several parts', () => {
  it('Treino livre keeps the same rules and shares the round between the parts', () => {
    const parts = [
      { substage: 'T2.1', level: 1 },
      { substage: 'T2.2', level: 1 },
      { substage: 'T2.3', level: 2 },
    ];
    for (let seed = 1; seed <= 300; seed++) {
      const round = drawMixedRound(parts, seed);
      const questions = round.map((q) => q.question);
      expect(longestRun(questions.map(questionType))).toBeLessThanOrEqual(3);
      expect(questions.filter(isYesNo).length).toBeLessThanOrEqual(2);
      for (const part of parts) {
        expect(round.filter((q) => q.substage === part.substage).length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('the Revisão mixes the types and keeps the subject of each error', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const items = [
        ...drawTrailRound('T2.3', 3, seed).slice(0, 5),
        ...drawTrailRound('T3.5', 2, seed).slice(0, 5),
      ].map((question, i) => ({
        substage: i < 5 ? 'T2.3' : 'T3.5',
        target: reviewTarget(question, 1),
        question,
      }));
      const round = drawReviewRound(items, seed);
      expect(round.map((q) => reviewTarget(q.question, q.level))).toEqual(items.map((i) => i.target));
      expect(round.map((q) => q.question.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      expect(longestRun(round.map((q) => questionType(q.question)))).toBeLessThanOrEqual(3);
      expect(round.filter((q) => isYesNo(q.question)).length).toBeLessThanOrEqual(2);
      expect(new Set(round.map((q) => questionType(q.question))).size).toBeGreaterThanOrEqual(3);
    }
  });
});
