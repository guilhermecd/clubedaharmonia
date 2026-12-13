import {
  type Note,
  diatonicDistance,
  diatonicIndex,
  nearestPitchedNote,
  note,
  parsePitchedNote,
  sameNote,
  samePitchedNote,
} from '@clube/theory';
import { describe, expect, it } from 'vitest';
import {
  INSIDE_ONLY_QUESTIONS,
  INSIDE_STAFF_NOTES,
  OUTSIDE_STAFF_NOTES,
  ROUND_LENGTH,
  STAGE_RANGE,
  type TrebleReadingQuestion,
  countCorrect,
  drawTrebleReadingRound,
  explainAnswer,
  isCorrectAnswer,
} from './treble-reading';

const p = parsePitchedNote;
const SEEDS = Array.from({ length: 300 }, (_, i) => i * 7919 + 1);
const inList = (list: readonly ReturnType<typeof p>[], n: ReturnType<typeof p>) =>
  list.some((x) => samePitchedNote(x, n));

function question(text: string, options: string[], correctIndex: number): TrebleReadingQuestion {
  return { index: 0, note: p(text), options: options.map((o) => note(o as Note['letter'])), correctIndex };
}

describe('drawing a Lightning T3 round', () => {
  it('draws 10 questions, the same ones for the same seed', () => {
    const round = drawTrebleReadingRound(42);
    expect(round).toHaveLength(ROUND_LENGTH);
    expect(drawTrebleReadingRound(42)).toEqual(round);
    expect(drawTrebleReadingRound(43)).not.toEqual(round);
  });

  it('uses only notes inside the staff in questions 1 to 6', () => {
    for (const seed of SEEDS) {
      for (const q of drawTrebleReadingRound(seed).slice(0, INSIDE_ONLY_QUESTIONS)) {
        expect(inList(INSIDE_STAFF_NOTES, q.note)).toBe(true);
      }
    }
  });

  it('lets C4, D4 and G5 in from question 7, and nothing else', () => {
    const late = SEEDS.flatMap((seed) => drawTrebleReadingRound(seed).slice(INSIDE_ONLY_QUESTIONS));
    for (const q of late) expect(inList([...INSIDE_STAFF_NOTES, ...OUTSIDE_STAFF_NOTES], q.note)).toBe(true);
    for (const outside of OUTSIDE_STAFF_NOTES) expect(late.some((q) => samePitchedNote(q.note, outside))).toBe(true);
  });

  it('never repeats the same note twice in a row', () => {
    for (const seed of SEEDS) {
      const round = drawTrebleReadingRound(seed);
      for (let i = 1; i < round.length; i++) {
        expect(samePitchedNote(round[i]!.note, round[i - 1]!.note)).toBe(false);
      }
    }
  });

  it('offers the right note and its scale neighbours, in scale order, even outside the staff', () => {
    for (const seed of SEEDS) {
      for (const q of drawTrebleReadingRound(seed)) {
        expect(q.options).toHaveLength(4);
        expect(sameNote(q.options[q.correctIndex]!, q.note.note)).toBe(true);
        const names = q.options.map((o) => o.letter);
        expect(new Set(names).size).toBe(4);
        const scale = 'CDEFGABCDEFGAB';
        expect(scale.includes(names.join(''))).toBe(true);
        expect(q.options.every((o) => o.accidental === 0)).toBe(true);
      }
    }
  });

  it('keeps every option inside the T3 range (C4 to G5), sliding the window at the ends', () => {
    const low = diatonicIndex(STAGE_RANGE.low);
    const high = diatonicIndex(STAGE_RANGE.high);
    for (const seed of SEEDS) {
      for (const q of drawTrebleReadingRound(seed)) {
        const start = diatonicIndex(q.note) - q.correctIndex;
        expect(start).toBeGreaterThanOrEqual(low);
        expect(start + 3).toBeLessThanOrEqual(high);
        // the chosen name, as the explanation places it, is that same note in range
        for (const option of q.options) {
          const placed = diatonicIndex(nearestPitchedNote(option, q.note));
          expect(placed).toBeGreaterThanOrEqual(low);
          expect(placed).toBeLessThanOrEqual(high);
        }
      }
    }
  });

  it('every note of the range gets options inside it: Dó4 and Ré4 → Dó Ré Mi Fá, Fá5 and Sol5 → Ré Mi Fá Sol', () => {
    const windows = new Map<string, Set<string>>();
    for (const seed of SEEDS) {
      for (const q of drawTrebleReadingRound(seed)) {
        const key = `${q.note.note.letter}${q.note.octave}`;
        const set = windows.get(key) ?? new Set<string>();
        set.add(q.options.map((o) => o.letter).join(''));
        windows.set(key, set);
      }
    }
    expect([...windows.keys()].sort()).toEqual(
      ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5'].sort(),
    );
    expect([...windows.get('C4')!]).toEqual(['CDEF']);
    expect([...windows.get('D4')!].every((w) => w === 'CDEF' || w === 'DEFG')).toBe(true);
    expect([...windows.get('G5')!]).toEqual(['DEFG']);
    expect([...windows.get('F5')!].every((w) => w === 'DEFG' || w === 'CDEF')).toBe(true);
  });

  it('puts the right answer in every one of the 4 places over many rounds', () => {
    const places = new Set(SEEDS.flatMap((seed) => drawTrebleReadingRound(seed).map((q) => q.correctIndex)));
    expect([...places].sort()).toEqual([0, 1, 2, 3]);
  });
});

describe('checking and explaining an answer', () => {
  const la = question('A4', ['F', 'G', 'A', 'B'], 2);

  it('counts a note by its name', () => {
    expect(isCorrectAnswer(la, note('A'))).toBe(true);
    expect(isCorrectAnswer(la, note('G'))).toBe(false);
    expect(isCorrectAnswer(la, note('A', 1))).toBe(false);
  });

  it('explains a right answer with the position: Lá is on the 2nd space', () => {
    expect(explainAnswer(la, note('A'))).toMatchObject({
      result: 'correct',
      position: { kind: 'space', region: 'inside', number: 2 },
    });
  });

  it('explains a mistake from the chosen note: Sol is on the 2nd line, Lá is the space just above', () => {
    const explanation = explainAnswer(la, note('G'));
    expect(explanation).toMatchObject({
      result: 'wrong',
      chosen: p('G4'),
      chosenPosition: { kind: 'line', region: 'inside', number: 2 },
      steps: 1,
    });
    expect(explainAnswer(la, note('F'))).toMatchObject({ steps: 2 });
    expect(explainAnswer(la, note('B'))).toMatchObject({ steps: -1 });
  });

  it('takes the chosen name in the octave closest to the right note, also outside the staff', () => {
    const doCentral = question('C4', ['A', 'B', 'C', 'D'], 2);
    const explanation = explainAnswer(doCentral, note('B'));
    expect(explanation).toMatchObject({ chosen: p('B3'), steps: 1, position: { region: 'below', kind: 'line' } });
    if (explanation.result === 'wrong') expect(diatonicDistance(explanation.chosen, doCentral.note)).toBe(1);
  });

  it('counts the right answers of a round', () => {
    const round = drawTrebleReadingRound(7);
    const allRight = round.map((q) => q.note.note);
    expect(countCorrect(round, allRight)).toBe(10);
    const someWrong = allRight.map((n, i) => (i < 3 ? round[i]!.options.find((o) => !sameNote(o, n)) : n));
    expect(countCorrect(round, someWrong)).toBe(7);
    expect(countCorrect(round, [])).toBe(0);
  });
});
