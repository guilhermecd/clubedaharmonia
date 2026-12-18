import {
  type Clef,
  type PitchedNote,
  diatonicIndex,
  diatonicShift,
  noteAtStep,
  samePlaceInOtherClef,
  toScientificPitch,
} from '@clube/theory';
import { describe, expect, it } from 'vitest';
import {
  type SequenceQuestion,
  type SpotQuestion,
  type StaffQuestion,
  type StaffTextQuestion,
  type TrailQuestion,
  type V2Question,
  MOVEMENTS,
  answerFits,
  drawTrailRoundV2,
  gradeAnswer,
  longestFamilyRun,
} from '../index';
import { notesBetween } from './t3';
import { OUTSIDE, OUTSIDE_STEP } from './t4-v2';

const SEEDS = 400;
const sci = toScientificPitch;
const inRange = (note: PitchedNote, pool: readonly PitchedNote[]) => pool.map(sci).includes(sci(note));

/** Every round of a level for many seeds and the first 4 rounds of a student. */
function rounds(substage: string, level: number): { round: number; seed: number; questions: V2Question[] }[] {
  const out = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    const round = seed % 4;
    out.push({ round, seed, questions: drawTrailRoundV2(substage, level, seed, round) });
  }
  return out;
}

const byFamily = (questions: readonly V2Question[], id: string) =>
  questions.filter((q) => q.family === id).map((q) => q.question);

/** The right answer of a question, as the student would send it. */
function rightAnswer(q: TrailQuestion) {
  if (q.kind === 'sequence') return { names: [...q.answer] };
  if ('correctIndex' in q) return { optionIndex: q.correctIndex };
  throw new Error(`no answer for ${q.kind}`);
}

/** Each place of the right answer floor or ceil of n/k, for questions with k options. */
function expectBalanced(questions: readonly TrailQuestion[]) {
  const byOptions = new Map<number, number[]>();
  for (const q of questions) {
    if (!('correctIndex' in q) || !('options' in q)) continue;
    const k = q.options.length;
    byOptions.set(k, [...(byOptions.get(k) ?? []), q.correctIndex]);
  }
  for (const [k, places] of byOptions) {
    for (let p = 0; p < k; p++) {
      const used = places.filter((x) => x === p).length;
      expect(used, `place ${p} of ${k}`).toBeGreaterThanOrEqual(Math.floor(places.length / k));
      expect(used, `place ${p} of ${k}`).toBeLessThanOrEqual(Math.ceil(places.length / k));
    }
  }
}

/** Shared checks: recipe, order, answers that grade ✓, balance, one objective. */
function expectLevel(substage: string, level: number, objective: string, recipe: Record<string, number>) {
  for (const { questions } of rounds(substage, level)) {
    expect(questions).toHaveLength(10);
    const counts: Record<string, number> = {};
    for (const q of questions) counts[q.family] = (counts[q.family] ?? 0) + 1;
    expect(counts).toEqual(recipe);
    expect(longestFamilyRun(questions.map((q) => ({ id: q.family })))).toBeLessThanOrEqual(3);
    for (const q of questions) {
      expect(q.objective).toBe(objective);
      const answer = rightAnswer(q.question);
      expect(answerFits(q.question, answer)).toBe(true);
      expect(gradeAnswer(q.question, answer).result).toBe('correct');
    }
    expectBalanced(questions.map((q) => q.question));
  }
}

function expectNames(q: StaffQuestion, pool: readonly PitchedNote[]) {
  expect(new Set(q.options).size).toBe(4);
  const right = q.neighbour ? diatonicShift(q.note, q.neighbour === 'above' ? 1 : -1) : q.note;
  expect(inRange(q.note, pool)).toBe(true);
  expect(inRange(right, pool)).toBe(true);
  expect(q.options[q.correctIndex]).toBe(right.note.letter);
  // in scale order: neighbours, low to high
  q.options.forEach((letter, i) => expect(letter).toBe(diatonicShift(right, i - q.correctIndex).note.letter));
}

/** Ache o erro of the sheet: 4 different notes and names, one wrong, its right name nowhere else. */
function expectSpot(q: SpotQuestion, pool: readonly PitchedNote[]) {
  expect(new Set(q.options.map((c) => sci(c.note))).size).toBe(4);
  expect(new Set(q.options.map((c) => c.note.note.letter)).size).toBe(4);
  expect(new Set(q.options.map((c) => c.letter)).size).toBe(4);
  const wrong = q.options.filter((c) => c.letter !== c.note.note.letter);
  expect(wrong).toHaveLength(1);
  expect(q.options[q.correctIndex]).toBe(wrong[0]);
  expect(q.options.some((c) => c.letter === wrong[0]!.note.note.letter)).toBe(false);
  for (const c of q.options) expect(inRange(c.note, pool)).toBe(true);
}

function expectSequence(q: SequenceQuestion, pool: readonly PitchedNote[]) {
  expect([3, 4]).toContain(q.notes.length);
  q.notes.forEach((n, i) => {
    expect(inRange(n, pool)).toBe(true);
    if (i > 0) expect(Math.abs(diatonicIndex(n) - diatonicIndex(q.notes[i - 1]!))).toBeLessThanOrEqual(1);
  });
  expect(q.answer).toEqual(q.notes.map((n) => n.note.letter));
  // the cards: the names of the melody, repeated as it repeats, and one more that is not in it
  const left = [...q.cards];
  for (const name of q.answer) left.splice(left.indexOf(name), 1);
  expect(left).toHaveLength(1);
  expect(q.answer).not.toContain(left[0]);
  expect(q.partialFromOne).toBe(true);
}

describe('T4 v2.0 · T4.1 A clave de fá (T4-O01)', () => {
  const pool = notesBetween('D3', 'G3');
  it('NOM 4, REF 2, CLV 2, VIZ 2: answers right, balanced, at most 3 in a row', () =>
    expectLevel('T4.1', 1, 'T4-O01', { NOM: 4, REF: 2, CLV: 2, VIZ: 2 }));

  it('names and neighbours inside Ré3–Sol3; Fá3 against its neighbour; one clef of each', () => {
    for (const { questions } of rounds('T4.1', 1)) {
      for (const q of byFamily(questions, 'NOM') as StaffQuestion[]) {
        expect(q.clefSign).toBe('bass');
        expectNames(q, pool);
      }
      const viz = byFamily(questions, 'VIZ') as StaffQuestion[];
      for (const q of viz) expectNames(q, pool);
      // one above and one below
      expect(viz.map((q) => q.neighbour).sort()).toEqual(['above', 'below']);
      for (const q of byFamily(questions, 'REF') as StaffTextQuestion[]) {
        expect(q.letter).toBe('F');
        const [a, b] = q.notes.map(sci);
        expect([a, b]).toContain('F3');
        expect(Math.abs(diatonicIndex(q.notes[0]!) - diatonicIndex(q.notes[1]!))).toBe(1);
      }
      const clefs = (byFamily(questions, 'CLV') as StaffTextQuestion[]).map((q) => {
        expect(q.clef).toBe(false);
        const right = q.options[q.correctIndex] as Clef;
        const step = diatonicIndex(q.notes[0]!) - diatonicIndex(noteAtStep(0, 'treble'));
        expect(step).toBeGreaterThanOrEqual(4);
        expect(step).toBeLessThanOrEqual(7);
        // the name tells one clef only
        expect(noteAtStep(step, right).note.letter).toBe(q.letter);
        expect(noteAtStep(step, right === 'bass' ? 'treble' : 'bass').note.letter).not.toBe(q.letter);
        return right;
      });
      expect(clefs.sort()).toEqual(['bass', 'treble']);
    }
  });
});

describe('T4 v2.0 · T4.2 As notas na clave de fá', () => {
  it('level 1 (T4-O02): NOM 4, VIZ 3, ERR 3 inside Dó3–Lá3', () => {
    expectLevel('T4.2', 1, 'T4-O02', { NOM: 4, VIZ: 3, ERR: 3 });
    const pool = notesBetween('C3', 'A3');
    for (const { questions } of rounds('T4.2', 1)) {
      for (const q of [...byFamily(questions, 'NOM'), ...byFamily(questions, 'VIZ')] as StaffQuestion[])
        expectNames(q, pool);
      for (const q of byFamily(questions, 'ERR') as SpotQuestion[]) expectSpot(q, pool);
    }
  });

  it('level 2 (T4-O03): NOM 4, REL 2, SEQ-N 2, ERR 2 inside Sol2–Lá3', () => {
    expectLevel('T4.2', 2, 'T4-O03', { NOM: 4, REL: 2, 'SEQ-N': 2, ERR: 2 });
    const pool = notesBetween('G2', 'A3');
    for (const { questions } of rounds('T4.2', 2)) {
      for (const q of byFamily(questions, 'REL') as StaffTextQuestion[]) {
        expect(q.notes).toHaveLength(3);
        for (const n of q.notes) expect(inRange(n, pool)).toBe(true);
        const moves = [1, 2].map((i) => Math.sign(diatonicIndex(q.notes[i]!) - diatonicIndex(q.notes[i - 1]!)));
        const name = (m: number) => (m > 0 ? 'up' : m < 0 ? 'down' : 'same');
        const right = `${name(moves[0]!)}${name(moves[1]!).replace(/^./, (c) => c.toUpperCase())}`;
        expect(q.options[q.correctIndex]).toBe(right);
        // 4 different moves, in the one order the options always have
        expect(new Set(q.options).size).toBe(4);
        expect(q.options).toEqual(MOVEMENTS.filter((m) => q.options.includes(m)));
      }
      const sequences = byFamily(questions, 'SEQ-N') as SequenceQuestion[];
      for (const q of sequences) expectSequence(q, pool);
      // one with a repeated note, one without
      const repeats = sequences.map((q) => q.notes.some((n, i) => i > 0 && sci(n) === sci(q.notes[i - 1]!)));
      expect(repeats.sort()).toEqual([false, true]);
      for (const q of byFamily(questions, 'ERR') as SpotQuestion[]) expectSpot(q, pool);
    }
  });

  it('a sequence with one name right in its place is ~ (version 2.0); none is ✗', () => {
    const q = drawTrailRoundV2('T4.2', 2, 1).find((x) => x.family === 'SEQ-N')!.question as SequenceQuestion;
    const wrongAt = (keep: number) =>
      q.answer.map((name, i) => (i < keep ? name : q.cards.find((c) => c !== name && !q.answer.includes(c))!));
    expect(gradeAnswer(q, { names: wrongAt(1) }).result).toBe('partial');
    expect(gradeAnswer(q, { names: wrongAt(0) }).result).toBe('wrong');
  });
});

describe.each([
  ['T4.3', 'T4-O04', 'treble', notesBetween('A3', 'D4'), notesBetween('G5', 'C6')],
  ['T4.4', 'T4-O05', 'bass', notesBetween('C2', 'F2'), notesBetween('B3', 'E4')],
] as const)('T4 v2.0 · %s (%s): outside the staff', (substage, objective, clef, below, above) => {
  const pool = [...below, ...above];
  const sideOf = (n: PitchedNote) => (inRange(n, above) ? 'above' : 'below');

  it('NOM 4, SUP 3, ERR 3; 5 targets above the staff and 5 below', () => {
    expectLevel(substage, 1, objective, { NOM: 4, SUP: 3, ERR: 3 });
    for (const { questions } of rounds(substage, 1)) {
      const targets = questions.map(({ question: q }) =>
        q.kind === 'spot'
          ? q.options[q.correctIndex]!.note
          : q.kind === 'staff'
            ? q.note
            : (q as StaffTextQuestion).notes[0]!,
      );
      for (const n of targets) expect(inRange(n, pool)).toBe(true);
      expect(targets.filter((n) => sideOf(n) === 'above')).toHaveLength(5);
      for (const q of byFamily(questions, 'NOM') as StaffQuestion[]) expectNames(q, pool);
      for (const q of byFamily(questions, 'ERR') as SpotQuestion[]) expectSpot(q, pool);
    }
  });

  it('SUP: the 4 places of its side; the place matches the note; 2 lines and 1 space, then 1 line and 2 spaces', () => {
    let last: string | undefined;
    for (let round = 0; round < 8; round++) {
      const sup = drawTrailRoundV2(substage, 1, 7, round).filter((q) => q.family === 'SUP');
      const places = sup.map(({ question }) => {
        const q = question as StaffTextQuestion;
        const side = sideOf(q.notes[0]!);
        expect(q.options).toEqual(OUTSIDE[side]);
        const place = q.options[q.correctIndex]!;
        const step = OUTSIDE_STEP[side][OUTSIDE[side].indexOf(place as never)]!;
        expect(sci(noteAtStep(step, clef))).toBe(sci(q.notes[0]!));
        return place;
      });
      const lines = places.filter((p) => p.includes('Line')).length;
      expect([1, 2]).toContain(lines);
      const mix = lines === 2 ? '2 lines' : '2 spaces';
      expect(mix).not.toBe(last);
      last = mix;
    }
  });

  it('Ache o erro: the wrong name is a neighbour or the name of the place on the other clef', () => {
    for (const { questions } of rounds(substage, 1)) {
      for (const q of byFamily(questions, 'ERR') as SpotQuestion[]) {
        const card = q.options[q.correctIndex]!;
        const plausible = [
          diatonicShift(card.note, -1).note.letter,
          diatonicShift(card.note, 1).note.letter,
          samePlaceInOtherClef(card.note, clef).note.letter,
        ];
        expect(plausible).toContain(card.letter);
      }
    }
  });
});

describe('T4 v2.0 · the right answers alternate their extra places between rounds', () => {
  it('T4.2 level 1: 10 questions with 4 options; over 2 rounds every place takes the extra once', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const used = [0, 0, 0, 0];
      for (const round of [2 * seed, 2 * seed + 1]) {
        for (const { question: q } of drawTrailRoundV2('T4.2', 1, seed, round)) {
          if ('correctIndex' in q) used[q.correctIndex]! += 1;
        }
      }
      expect(used).toEqual([5, 5, 5, 5]);
    }
  });
});
