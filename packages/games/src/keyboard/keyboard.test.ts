import { type Letter, keyboard, nextLetter, whiteKeyNote } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { T2 } from '../trail/t2';
import {
  type FindQuestion,
  type NameQuestion,
  type TrailQuestion,
  answerFits,
  drawTrailRound,
  gradeAnswer,
  isPlayableSubstage,
  publicQuestion,
} from './index';

const SEEDS = Array.from({ length: 40 }, (_, i) => 1000 + i * 7919);
const rounds = (substage: string, level: number) => SEEDS.map((seed) => drawTrailRound(substage, level, seed));
const keysOf = (q: FindQuestion) => keyboard(q.keyboard.first, q.keyboard.whiteKeys).map((k) => k.midi);
const letterOfKey = (midi: number) => whiteKeyNote(midi)?.note.letter;
const rightLetter = (q: NameQuestion | Extract<TrailQuestion, { kind: 'staff' }>) => q.options[q.correctIndex]!;

/** The note a question is about, to check repeats. */
function noteOf(q: TrailQuestion): string | undefined {
  if (q.kind === 'find') return q.prompt.type === 'note' || q.prompt.type === 'octave' ? q.prompt.letter : undefined;
  return q.kind === 'name' && q.stimulus.type === 'key' ? rightLetter(q) : undefined;
}

describe('trail rounds of T2', () => {
  const levels = T2.substages
    .filter((s) => isPlayableSubstage(s.id))
    .flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));

  it('every part of T2 can be played; T3.1 and T1 too', () => {
    expect(T2.substages.filter((s) => !isPlayableSubstage(s.id)).map((s) => s.id)).toEqual([]);
    expect(isPlayableSubstage('T3.1')).toBe(true);
    expect(isPlayableSubstage('T1.2')).toBe(true);
    expect(isPlayableSubstage('T4.1')).toBe(false);
  });

  it.each(levels)('%s level %i: 10 questions, the same for the same seed', (substage, level) => {
    const round = drawTrailRound(substage, level, 42);
    expect(round).toHaveLength(10);
    expect(round.map((q) => q.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(drawTrailRound(substage, level, 42)).toEqual(round);
  });

  it.each(levels)('%s level %i: answers are on the keyboard; options are 4 neighbours', (substage, level) => {
    for (const round of rounds(substage, level)) {
      for (const q of round) {
        if (q.kind === 'find') {
          const keys = keysOf(q);
          for (const target of [...q.targets, ...q.keyboard.lit]) expect(keys).toContain(target);
          expect(q.taps).toBe(q.prompt.type === 'allNotes' ? q.targets.length : 1);
          // the keyboard stays between Dó3 and Si5
          expect(keys[0]).toBeGreaterThanOrEqual(48);
          expect(keys.at(-1)).toBeLessThanOrEqual(83);
        } else if (q.kind === 'name') {
          expect(q.options).toHaveLength(4);
          q.options.forEach((o, i) => i > 0 && expect(o).toBe(nextLetter(q.options[i - 1]!)));
          if (q.stimulus.type === 'key') expect(letterOfKey(q.stimulus.keyboard.lit[0]!)).toBe(rightLetter(q));
        }
      }
    }
  });

  it.each(levels)('%s level %i: the same note never 3 times in a row', (substage, level) => {
    if (substage === 'T2.2') return; // the part is about the Dó
    for (const round of rounds(substage, level)) {
      const notes = round.map(noteOf);
      notes.forEach((n, i) => {
        if (n && i >= 2) expect(n === notes[i - 1] && n === notes[i - 2]).toBe(false);
      });
    }
  });

  it('T2.1: a group of 2 or 3 black keys; then the white key next to a group', () => {
    for (const q of rounds('T2.1', 1).flat() as FindQuestion[]) {
      expect(q.prompt.type).toBe('group');
      expect(q.targets).toHaveLength(q.prompt.type === 'group' ? q.prompt.size : 0);
    }
    const expected: Record<string, Letter> = { left2: 'C', right2: 'E', left3: 'F', right3: 'B' };
    for (const q of rounds('T2.1', 2).flat() as FindQuestion[]) {
      if (q.prompt.type !== 'neighbor') throw new Error('neighbor expected');
      expect(letterOfKey(q.targets[0]!)).toBe(expected[`${q.prompt.side}${q.prompt.size}`]);
    }
  });

  it('T2.2: one Dó; then the keyboard moves at every question; then both Dós in 1 octave + the Dó above', () => {
    for (const round of rounds('T2.2', 2) as FindQuestion[][]) {
      round.forEach((q, i) => {
        expect(keysOf(q).filter((k) => letterOfKey(k) === 'C')).toEqual(q.targets);
        expect(q.keyboard.first.note.letter).not.toBe('C');
        if (i > 0) expect(q.keyboard.first).not.toEqual(round[i - 1]!.keyboard.first);
      });
    }
    for (const q of rounds('T2.2', 3).flat() as FindQuestion[]) {
      expect(q.prompt).toEqual({ type: 'allNotes', letter: 'C' });
      expect(q.taps).toBe(2);
      expect(q.keyboard).toMatchObject({ whiteKeys: 8, first: { note: { letter: 'C' }, octave: 4 } });
      expect(keysOf(q).filter((k) => letterOfKey(k) === 'C')).toEqual(q.targets);
    }
  });

  it('T2.3: names on the keys in questions 1 to 5 of levels 1 and 2, never on level 3', () => {
    for (const level of [1, 2]) {
      for (const round of rounds('T2.3', level) as FindQuestion[][]) {
        expect(round.map((q) => q.keyboard.labels)).toEqual([
          true,
          true,
          true,
          true,
          true,
          false,
          false,
          false,
          false,
          false,
        ]);
      }
    }
    expect((rounds('T2.3', 3).flat() as FindQuestion[]).some((q) => q.keyboard.labels)).toBe(false);
    const letters = (level: number) =>
      new Set((rounds('T2.3', level).flat() as FindQuestion[]).map((q) => letterOfKey(q.targets[0]!)));
    expect([...letters(1)].sort()).toEqual(['C', 'D', 'E']);
    expect([...letters(2)].sort()).toEqual(['A', 'B', 'F', 'G']);
    expect(letters(3).size).toBe(7);
  });

  it('T2.5: after, then before and after going round, then a gap in a run', () => {
    for (const q of rounds('T2.5', 1).flat() as NameQuestion[]) {
      if (q.stimulus.type !== 'after') throw new Error('after expected');
      expect(q.stimulus.letter).not.toBe('B');
      expect(rightLetter(q)).toBe(nextLetter(q.stimulus.letter));
    }
    const level2 = rounds('T2.5', 2).flat() as NameQuestion[];
    for (const q of level2) {
      if (q.stimulus.type !== 'after' && q.stimulus.type !== 'before') throw new Error('after/before expected');
      expect(rightLetter(q)).toBe(nextLetter(q.stimulus.letter, q.stimulus.type === 'after' ? 1 : -1));
    }
    expect(level2.some((q) => q.stimulus.type === 'after' && q.stimulus.letter === 'B')).toBe(true);
    for (const q of rounds('T2.5', 3).flat() as NameQuestion[]) {
      if (q.stimulus.type !== 'gap') throw new Error('gap expected');
      const { sequence } = q.stimulus;
      const gap = sequence.indexOf(null);
      expect([1, 2]).toContain(gap);
      const known = sequence.map((l) => l ?? rightLetter(q));
      const direction = known[1] === nextLetter(known[0]!) ? 1 : -1;
      known.forEach((l, i) => i > 0 && expect(l).toBe(nextLetter(known[i - 1]!, direction)));
    }
  });

  it('T2.6: a lit key and the same name an octave up or down', () => {
    for (const q of rounds('T2.6', 2).flat() as FindQuestion[]) {
      if (q.prompt.type !== 'octave') throw new Error('octave expected');
      const lit = q.keyboard.lit[0]!;
      expect(q.targets[0]! - lit).toBe(q.prompt.direction === 'up' ? 12 : -12);
      expect(letterOfKey(lit)).toBe(q.prompt.letter);
    }
    expect(
      new Set((rounds('T2.6', 1).flat() as FindQuestion[]).map((q) => q.prompt.type === 'octave' && q.prompt.letter)),
    ).toEqual(new Set(['C', 'G']));
  });

  it('T2.8 mixes find, name and listen (T2.7) questions', () => {
    const kinds = new Set(
      rounds('T2.8', 1)
        .flat()
        .map((q) => q.kind),
    );
    expect(kinds).toEqual(new Set(['find', 'name', 'listen']));
  });
});

describe('grading', () => {
  const [group] = drawTrailRound('T2.1', 1, 7) as FindQuestion[];
  const allCs = drawTrailRound('T2.2', 3, 7)[0] as FindQuestion;
  const touch = drawTrailRound('T2.3', 3, 7)[0] as FindQuestion;

  it('a group question: any key of a group of the right size; the group is shown', () => {
    const grade = gradeAnswer(group!, { keys: [group!.targets.at(-1)!] });
    expect(grade.result).toBe('correct');
    expect(grade.correctKeys).toEqual(group!.targets);
    expect(gradeAnswer(group!, { keys: [60] }).result).toBe('wrong');
  });

  it('every Dó: ✓ with both, ~ with one, ✗ with none', () => {
    const [low, high] = allCs.targets as [number, number];
    expect(gradeAnswer(allCs, { keys: [high, low] }).result).toBe('correct');
    expect(gradeAnswer(allCs, { keys: [low, low + 2] }).result).toBe('partial');
    expect(gradeAnswer(allCs, { keys: [low + 2, low + 4] }).result).toBe('wrong');
  });

  it('a black key on a note question is wrong', () => {
    const black = keysOf(touch).find((k) => !letterOfKey(k))!;
    expect(gradeAnswer(touch, { keys: [black] })).toEqual({ result: 'wrong', correctKeys: touch.targets });
  });

  it('the answer must have the shape of the question', () => {
    expect(answerFits(allCs, { keys: [60] })).toBe(false);
    expect(answerFits(allCs, { keys: [60, 72] })).toBe(true);
    expect(answerFits(allCs, { optionIndex: 0 })).toBe(false);
    const nameQ = drawTrailRound('T2.4', 1, 7)[0]!;
    expect(answerFits(nameQ, { optionIndex: 3 })).toBe(true);
    expect(answerFits(nameQ, { optionIndex: 4 })).toBe(false);
  });

  it('the device never gets the answer', () => {
    for (const q of [...drawTrailRound('T2.8', 2, 3), ...drawTrailRound('T3.1', 1, 3)]) {
      const shown = publicQuestion(q);
      expect(shown).not.toHaveProperty('targets');
      expect(shown).not.toHaveProperty('correctIndex');
    }
  });
});
