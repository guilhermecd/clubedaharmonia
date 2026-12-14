import { keyboard, nextLetter, whiteKeyNote } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { T2 } from '../trail/t2';
import {
  type FindQuestion,
  type KeyChoiceQuestion,
  type NameQuestion,
  answerFits,
  drawTrailRound,
  gradeAnswer,
  isPlayableSubstage,
  publicQuestion,
} from './index';

const SEEDS = Array.from({ length: 40 }, (_, i) => 1000 + i * 7919);
const rounds = (substage: string, level: number) => SEEDS.map((seed) => drawTrailRound(substage, level, seed));
const keysOf = (q: FindQuestion | KeyChoiceQuestion) =>
  keyboard(q.keyboard.first, q.keyboard.whiteKeys).map((k) => k.midi);
const letterOfKey = (midi: number) => whiteKeyNote(midi)?.note.letter;
const rightLetter = (q: NameQuestion) => q.options[q.correctIndex]!;
const finds = (substage: string, level: number) =>
  rounds(substage, level)
    .flat()
    .filter((q): q is FindQuestion => q.kind === 'find');
const choices = (substage: string, level: number) =>
  rounds(substage, level)
    .flat()
    .filter((q): q is KeyChoiceQuestion => q.kind === 'keyChoice');
/** The keys with this name on the keyboard of a question. */
const named = (q: FindQuestion | KeyChoiceQuestion, letter: string) =>
  keysOf(q).filter((k) => letterOfKey(k) === letter);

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
        } else if (q.kind === 'keyChoice') {
          for (const lit of q.keyboard.lit) expect(keysOf(q)).toContain(lit);
          expect(q.options).toHaveLength(2);
        }
      }
    }
  });

  it('T2.1: groups of black keys, and the white keys around the group of 2', () => {
    for (const q of finds('T2.1', 1)) {
      if (q.prompt.type === 'group') expect(q.targets).toHaveLength(q.prompt.size * (q.targets.length / q.prompt.size));
      else if (q.prompt.type === 'neighbor') expect(q.targets.map(letterOfKey)).toEqual(['C']);
      else if (q.prompt.type === 'inside') expect(q.targets.map(letterOfKey)).toEqual(['D']);
      else throw new Error(q.prompt.type);
    }
    for (const q of choices('T2.1', 1)) {
      expect(q.ask).toBe('countBlacks');
      expect(q.options[q.correctIndex]).toBe(String(q.keyboard.lit.length));
      for (const key of q.keyboard.lit) expect(letterOfKey(key)).toBeUndefined();
    }
  });

  it('T2.2: one Dó on a keyboard that moves at every question and never starts on it', () => {
    for (const round of rounds('T2.2', 1)) {
      const starts = round.map((q) => {
        if (q.kind !== 'find' && q.kind !== 'keyChoice') throw new Error(q.kind);
        expect(named(q, 'C')).toHaveLength(1);
        expect(q.keyboard.first.note.letter).not.toBe('C');
        return JSON.stringify(q.keyboard.first);
      });
      starts.forEach((start, i) => i > 0 && expect(start).not.toBe(starts[i - 1]));
    }
    for (const q of finds('T2.2', 1)) {
      const [c] = named(q, 'C');
      const expected = q.prompt.type === 'step' ? (q.prompt.direction === 'up' ? c! + 2 : c! - 1) : c!;
      expect(q.targets).toEqual([expected]);
    }
    for (const q of choices('T2.2', 1)) {
      expect(q.options[q.correctIndex]).toBe(letterOfKey(q.keyboard.lit[0]!) === 'C' ? 'yes' : 'no');
    }
  });

  it('T2.3: names on the keys up to question 5 of levels 1 and 2; "Qual delas" only after them', () => {
    for (const level of [1, 2]) {
      for (const round of rounds('T2.3', level)) {
        round.forEach((q, i) => {
          if (q.kind === 'keyChoice') expect(i).toBeGreaterThanOrEqual(5);
          if (q.kind === 'find') expect(q.keyboard.labels).toBe(i < 5);
          if (q.kind === 'keyChoice') expect(q.keyboard.labels).toBe(false);
        });
      }
    }
    expect(finds('T2.3', 3).some((q) => q.keyboard.labels)).toBe(false);
    const letters = (level: number) => new Set(finds('T2.3', level).map((q) => letterOfKey(q.targets[0]!)));
    expect([...letters(1)].sort()).toEqual(['C', 'D', 'E']);
    expect([...letters(2)].sort()).toEqual(['A', 'B', 'F', 'G']);
    expect(letters(3).size).toBe(7);
    // "entre o Ré e o Fá": both are on the keyboard, one on each side
    for (const q of finds('T2.3', 3)) {
      if (q.prompt.type !== 'between') continue;
      const [target] = q.targets;
      expect(Math.max(...named(q, q.prompt.low))).toBeLessThan(target!);
      expect(Math.min(...named(q, q.prompt.high))).toBeGreaterThan(target!);
    }
  });

  it('"Qual delas é o Mi?": two lit keys, the first one on the left', () => {
    for (const [part, level] of [
      ['T2.3', 3],
      ['T2.4', 1],
      ['T2.4', 3],
    ] as const) {
      for (const q of choices(part, level).filter((c) => c.ask === 'whichKey')) {
        const [a, b] = q.keyboard.lit;
        expect(a).toBeLessThan(b!);
        expect(letterOfKey(q.correctIndex === 0 ? a! : b!)).toBe(q.letter);
        expect(letterOfKey(q.correctIndex === 0 ? b! : a!)).not.toBe(q.letter);
      }
    }
  });

  it('T2.5: after, before and between from level 1; going round on level 2; a gap on level 3', () => {
    const names = (level: number) => rounds('T2.5', level).flat() as NameQuestion[];
    const answerOf = (q: NameQuestion) => {
      const st = q.stimulus;
      if (st.type === 'after') return nextLetter(st.letter);
      if (st.type === 'before') return nextLetter(st.letter, -1);
      return st.type === 'between' ? nextLetter(st.low) : undefined;
    };
    const goesRound = (q: NameQuestion) => {
      const st = q.stimulus;
      if (st.type === 'between') return rightLetter(q) === 'C' || rightLetter(q) === 'B';
      return (st.type === 'after' && st.letter === 'B') || (st.type === 'before' && st.letter === 'C');
    };
    for (const level of [1, 2]) {
      for (const q of names(level)) expect(rightLetter(q)).toBe(answerOf(q));
      expect(new Set(names(level).map((q) => q.stimulus.type))).toEqual(new Set(['after', 'before', 'between']));
    }
    expect(names(1).some(goesRound)).toBe(false);
    expect(names(2).some(goesRound)).toBe(true);
    const gaps = names(3).filter((q) => q.stimulus.type === 'gap');
    expect(gaps.length).toBeGreaterThan(0);
    for (const q of gaps) {
      if (q.stimulus.type !== 'gap') continue;
      const { sequence } = q.stimulus;
      expect([1, 2]).toContain(sequence.indexOf(null));
      const known = sequence.map((l) => l ?? rightLetter(q));
      const direction = known[1] === nextLetter(known[0]!) ? 1 : -1;
      known.forEach((l, i) => i > 0 && expect(l).toBe(nextLetter(known[i - 1]!, direction)));
    }
  });

  it('T2.6: the same name an octave up or down; 2 or 3 Dós, all of them to tap', () => {
    for (const level of [1, 2]) {
      for (const q of finds('T2.6', level)) {
        if (q.prompt.type === 'octave') {
          const lit = q.keyboard.lit[0]!;
          expect(q.targets[0]! - lit).toBe(q.prompt.direction === 'up' ? 12 : -12);
          expect(letterOfKey(lit)).toBe(q.prompt.letter);
          // only one key with that name on the side asked for
          const { direction } = q.prompt;
          const side = named(q, q.prompt.letter).filter((k) => (direction === 'up' ? k > lit : k < lit));
          expect(side).toEqual(q.targets);
        } else {
          expect(q.prompt).toEqual({ type: 'allNotes', letter: 'C' });
          expect(q.targets).toEqual(named(q, 'C'));
          expect(q.taps).toBe(q.targets.length);
        }
      }
      for (const q of choices('T2.6', level)) {
        expect(q.ask).toBe('countNotes');
        expect(q.options[q.correctIndex]).toBe(String(named(q, 'C').length));
      }
      expect(new Set(choices('T2.6', level).map((q) => q.correctIndex)).size).toBe(2);
    }
    const letters = finds('T2.6', 1).map((q) => letterOfKey(q.targets[0]!));
    expect(new Set(letters)).toEqual(new Set(['C', 'G']));
  });

  it('T2.8 mixes find, name and listen (T2.7) questions', () => {
    const kinds = new Set(
      rounds('T2.8', 1)
        .flat()
        .map((q) => q.kind),
    );
    expect(kinds).toEqual(new Set(['find', 'keyChoice', 'name', 'listen']));
  });
});

describe('grading', () => {
  const ask = (substage: string, level: number, type: FindQuestion['prompt']['type']) =>
    finds(substage, level).find((q) => q.prompt.type === type)!;
  const group = ask('T2.1', 1, 'group');
  const allCs = finds('T2.6', 1).find((q) => q.prompt.type === 'allNotes' && q.taps === 2)!;
  const touch = ask('T2.3', 3, 'note');

  it('a group question: any key of a group of the right size; the group is shown', () => {
    const grade = gradeAnswer(group, { keys: [group.targets.at(-1)!] });
    expect(grade.result).toBe('correct');
    expect(grade.correctKeys).toEqual(group.targets);
    expect(gradeAnswer(group, { keys: [60] }).result).toBe('wrong');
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
    expect(answerFits(allCs, { keys: allCs.targets })).toBe(true);
    expect(answerFits(allCs, { optionIndex: 0 })).toBe(false);
    const nameQ = drawTrailRound('T2.5', 1, 7)[0]!;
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
