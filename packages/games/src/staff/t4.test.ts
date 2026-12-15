/** T4, the parts that are built: 1,000 rounds of every part and level. */
import {
  type Clef,
  diatonicShift,
  ledgerLineOf,
  midiOf,
  noteAtStep,
  parsePitchedNote,
  samePlaceInOtherClef,
  staffPosition,
  toScientificPitch as sci,
} from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { longestRun } from '../keyboard/rounds';
import {
  type PairsQuestion,
  type PlaceQuestion,
  type SpotQuestion,
  type TrailQuestion,
  T4_TYPES,
  drawReviewRound,
  drawTrailRound,
  isYesNo,
  gradeAnswer,
  answerFits,
  hasOptions,
  levelsOf,
  noteAsked,
  noteInClef,
  partSubject,
  publicQuestion,
  questionType,
  reviewTarget,
  rightAnswerKey,
} from '../index';

const LEVELS = Object.entries(T4_TYPES).flatMap(([id, levels]) => levels.map((_, i) => [id, i + 1] as const));
const SEEDS = Array.from({ length: 1000 }, (_, i) => i * 7919 + 1);
const drawn = new Map<string, TrailQuestion[][]>();
function rounds(part: string, level: number): TrailQuestion[][] {
  const key = `${part}:${level}`;
  if (!drawn.has(key)) {
    drawn.set(
      key,
      SEEDS.map((seed) => drawTrailRound(part, level, seed)),
    );
  }
  return drawn.get(key)!;
}

type StaffKind = Extract<TrailQuestion, { kind: 'staff' | 'staffText' | 'spot' }>;
const staffQuestions = (part: string, level: number) => rounds(part, level).flat() as StaffKind[];
const shown = (q: StaffKind) =>
  q.kind === 'staff' ? [q.note] : q.kind === 'spot' ? q.options.map((card) => card.note) : q.notes;
const isPairs = (q: TrailQuestion): q is PairsQuestion => q.kind === 'pairs';
const isSpot = (q: TrailQuestion): q is SpotQuestion => q.kind === 'spot';
const isClefQuestion = (q: TrailQuestion) => q.kind === 'staffText' && q.ask === 'whichClef';

describe('T4: the limits of a round', () => {
  it.each(LEVELS)('%s level %i keeps the limits of the sheet', (part, level) => {
    const types = T4_TYPES[part]![level - 1]!.length;
    for (const round of rounds(part, level)) {
      expect(round).toHaveLength(10);
      expect(new Set(round.map(questionType)).size).toBe(types);
      expect(longestRun(round.map(questionType))).toBeLessThanOrEqual(3);
      expect(longestRun(round.map(rightAnswerKey))).toBeLessThanOrEqual(3);
      expect(longestRun(round.map(noteAsked))).toBeLessThanOrEqual(2);
      expect(round.filter(isYesNo).length).toBeLessThanOrEqual(2);
      expect(round.filter(isClefQuestion).length).toBeLessThanOrEqual(3);
      expect(round.filter(isSpot).length).toBeLessThanOrEqual(3);
      expect(round.filter(isPairs).length).toBeLessThanOrEqual(4);
    }
  });

  it.each(LEVELS)('%s level %i: the right answer changes place', (part, level) => {
    const places = new Map<string, number[]>();
    for (const q of rounds(part, level).flat().filter(hasOptions)) {
      expect(new Set<unknown>(q.options).size).toBe(q.options.length);
      const key = `${questionType(q)}:${q.options.length}`;
      const counts = places.get(key) ?? q.options.map(() => 0);
      counts[q.correctIndex]!++;
      places.set(key, counts);
    }
    for (const [type, counts] of places) {
      const total = counts.reduce((a, b) => a + b, 0);
      for (const count of counts) expect(count / total, type).toBeLessThanOrEqual(counts.length > 2 ? 0.4 : 0.53);
    }
  });

  it.each([
    ['T4.1', 1, 'bass', 'D3 E3 F3 G3'],
    ['T4.2', 1, 'bass', 'A3 C3 D3 E3 F3 G3'],
    ['T4.2', 2, 'bass', 'A2 A3 B2 C3 D3 E3 F3 G2 G3'],
    ['T4.3', 1, 'treble', 'A3 A5 B3 B5 C4 C6 D4 G5'],
    ['T4.4', 1, 'bass', 'B3 C2 C4 D2 D4 E2 E4 F2'],
  ] as const)('%s level %i shows exactly the notes of the sheet, on its clef', (part, level, clef, notes) => {
    const questions = staffQuestions(part, level).filter((q) => !isClefQuestion(q));
    expect([...new Set(questions.flatMap(shown).map(sci))].sort().join(' ')).toBe(notes);
    for (const q of questions) expect(q.clefSign ?? 'treble').toBe(clef);
  });
});

describe('T4: each kind of question', () => {
  it.each(['T4.3', 'T4.4'])('%s: half above the staff, half below', (part) => {
    for (const round of rounds(part, 1)) {
      const above = (round as StaffKind[]).filter((q) => {
        return staffPosition(parsePitchedNote(noteAsked(q)!), q.clefSign).region === 'above';
      });
      expect(above).toHaveLength(5);
    }
  });

  it('"Em que linha suplementar…?" is only about notes on a ledger line', () => {
    const asked = ['T4.3', 'T4.4'].flatMap((part) =>
      staffQuestions(part, 1).filter((q) => q.kind === 'staffText' && q.ask === 'whichLedger'),
    );
    expect([...new Set(asked.flatMap(shown).map(sci))].sort()).toEqual(['A3', 'A5', 'C2', 'C4', 'C6', 'E2', 'E4']);
    for (const q of asked) {
      const { side, number } = ledgerLineOf(shown(q)[0]!, q.clefSign ?? 'treble')!;
      expect(q.options[q.correctIndex]).toBe(`${side}${number}`);
    }
  });

  it.each([
    ['T4.2', 1],
    ['T4.2', 2],
    ['T4.3', 1],
    ['T4.4', 1],
  ] as const)('Ache o erro, %s level %i: exactly 1 error, a likely one, and nothing to compare', (part, level) => {
    const questions = staffQuestions(part, level).filter(isSpot);
    expect(questions.length).toBeGreaterThan(1000);
    for (const q of questions) {
      const wrong = q.options.filter((card) => card.letter !== card.note.note.letter);
      expect(wrong).toEqual([q.options[q.correctIndex]]);
      const { note, letter } = wrong[0]!;
      const names = [-1, 1].map((steps) => diatonicShift(note, steps).note.letter);
      names.push(samePlaceInOtherClef(note, q.clefSign ?? 'treble').note.letter);
      expect(names).toContain(letter);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options.map((card) => sci(card.note))).size).toBe(4);
      expect(new Set(q.options.map((card) => card.letter)).size).toBe(4);
      expect(q.options.map((card) => card.letter)).not.toContain(note.note.letter);
      expect(publicQuestion(q)).not.toHaveProperty('correctIndex');
      expect(gradeAnswer(q, { optionIndex: q.correctIndex }).result).toBe('correct');
      expect(gradeAnswer(q, { optionIndex: (q.correctIndex + 1) % 4 }).result).toBe('wrong');
      // the Revisão asks about the note of the wrong card
      expect(reviewTarget(q, level)).toBe(`staff:${q.clefSign ? 'bass:' : ''}${sci(note)}`);
    }
  });

  it('bass clef names: the treble clef name is an option in most questions', () => {
    const names = staffQuestions('T4.2', 2).filter((q) => q.kind === 'staff');
    const withTreble = names.filter((q) => {
      const treble = samePlaceInOtherClef(q.note, 'bass').note.letter;
      return q.options.includes(treble);
    });
    expect(withTreble.length / names.length).toBeGreaterThan(0.7);
  });

  it('"Qual é a clave?": the name fits one clef only, and the device cannot read the answer', () => {
    const questions = staffQuestions('T4.1', 1).filter(isClefQuestion) as Extract<StaffKind, { kind: 'staffText' }>[];
    expect(new Set(questions.map((q) => q.options[q.correctIndex]))).toEqual(new Set(['treble', 'bass']));
    for (const q of questions) {
      const right = q.options[q.correctIndex] as Clef;
      expect(noteInClef(q, right).note.letter).toBe(q.letter);
      expect(noteInClef(q, right === 'bass' ? 'treble' : 'bass').note.letter).not.toBe(q.letter);
      const { step } = staffPosition(q.notes[0]!);
      expect(step >= 4 && step <= 7).toBe(true);
      // no clef, no bass octave: only the name
      expect(publicQuestion(q)).not.toHaveProperty('clefSign');
      expect(publicQuestion(q)).not.toHaveProperty('correctIndex');
      expect(q.notes[0]!.octave).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('T4: the Revisão', () => {
  it('the same name on the two clefs are two subjects, and the old ones stay treble', () => {
    const targets = (part: string) => new Set(staffQuestions(part, 1).map((q) => reviewTarget(q, 1)));
    expect(targets('T4.1')).toEqual(
      new Set(['staff:bass:D3', 'staff:bass:E3', 'staff:bass:F3', 'staff:bass:G3', 'staff:L1']),
    );
    expect(targets('T4.4').has('staff:bass:C4')).toBe(true);
    expect(targets('T4.3').has('staff:C4')).toBe(true);
    expect(partSubject('staff:bass:C4')).toBeUndefined();
  });

  it('asks again about the same subject', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const items = [
        ...drawTrailRound('T4.1', 1, seed).slice(0, 5),
        ...drawTrailRound('T4.4', 1, seed).slice(0, 5),
      ].map((question, i) => ({ substage: i < 5 ? 'T4.1' : 'T4.4', target: reviewTarget(question, 1), question }));
      const again = drawReviewRound(items, seed);
      expect(again.map((q) => reviewTarget(q.question, q.level))).toEqual(items.map((i) => i.target));
    }
  });
});

describe('T4.5 Pares, the note and its name', () => {
  const boards = rounds('T4.5', 1).flat().filter(isPairs);

  it('has only level 1 until the teachers answer about level 2', () => {
    expect(levelsOf('T4.5')).toBe(1);
  });

  it('3 notes on the two clefs, inside the staff or the Dó central, with 3 different names', () => {
    const places = new Set<string>();
    for (const q of boards) {
      expect(q.cards).toHaveLength(3);
      expect(new Set(q.cards.map((card) => card.clefSign ?? 'treble')).size).toBe(2);
      expect(new Set(q.names).size).toBe(3);
      q.cards.forEach((card, i) => {
        expect(q.names[q.matches[i]!]).toBe(card.note.note.letter);
        expect(staffPosition(card.note, card.clefSign).region === 'inside' || sci(card.note) === 'C4').toBe(true);
        places.add(`${card.clefSign ?? 'treble'}:${sci(card.note)}`);
      });
      expect(publicQuestion(q)).not.toHaveProperty('matches');
    }
    expect(places.size).toBe(20);
  });

  it('half of the boards have the same place on both clefs; a name is never always on the same row', () => {
    const steps = (q: PairsQuestion) => q.cards.map((card) => staffPosition(card.note, card.clefSign).step);
    const same = boards.filter((q) => new Set(steps(q)).size < 3).length / boards.length;
    expect(same).toBeGreaterThan(0.5);
    expect(same).toBeLessThan(0.7);
    for (const row of [0, 1, 2]) {
      const first = boards.filter((q) => q.matches[0] === row).length / boards.length;
      expect(first).toBeLessThan(0.4);
    }
  });

  it('3 pairs are right, 1 is almost, none is wrong; the Revisão keeps the first note missed', () => {
    const q = boards[0]!;
    const [a, b, c] = q.matches as [number, number, number];
    expect(gradeAnswer(q, { pairs: q.matches })).toEqual({ result: 'correct', correctPairs: q.matches });
    expect(gradeAnswer(q, { pairs: [a, c, b] }).result).toBe('partial');
    expect(gradeAnswer(q, { pairs: [b, c, a] }).result).toBe('wrong');
    const { note, clefSign } = q.cards[1]!;
    expect(reviewTarget(q, 1, { pairs: [a, c, b] })).toBe(`staff:${clefSign ? 'bass:' : ''}${sci(note)}`);
    expect(answerFits(q, { pairs: [0, 1, 2] })).toBe(true);
    for (const pairs of [
      [0, 1],
      [0, 0, 1],
      [1, 2, 3],
    ])
      expect(answerFits(q, { pairs })).toBe(false);
    expect(answerFits(q, { optionIndex: 0 })).toBe(false);
  });

  it('the Revisão asks about the one note that was missed, not about a whole board again', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const question = boards[seed * 7]!;
      const answer = { pairs: [...question.matches.slice(1), question.matches[0]!] };
      const target = reviewTarget(question, 1, answer);
      const [again] = drawReviewRound([{ substage: 'T4.5', target, question }], seed);
      expect(again!.question.kind).not.toBe('pairs');
      expect(reviewTarget(again!.question, 1)).toBe(target);
    }
  });
});

describe('T4.6 Ponha na pauta', () => {
  const questions = (level: number) => rounds('T4.6', level).flat() as PlaceQuestion[];
  const clefIn = (q: PlaceQuestion) => q.clefSign ?? 'treble';

  it.each([1, 2])('level %i: starts 2 to 5 taps from the answer, never on it, and stays on the staff', (level) => {
    for (const q of questions(level)) {
      const taps = Math.min(...q.targets.map((step) => Math.abs(step - q.start)));
      expect(taps >= 2 && taps <= 5).toBe(true);
      expect([q.minStep, q.maxStep]).toEqual(level === 1 ? [0, 8] : [-4, 12]);
      for (const step of [q.start, ...q.targets]) expect(step >= q.minStep && step <= q.maxStep).toBe(true);
      expect(publicQuestion(q)).not.toHaveProperty('targets');
    }
  });

  it.each([1, 2])('level %i: half of the questions on each clef, never 4 in a row on the same', (level) => {
    for (const round of rounds('T4.6', level) as PlaceQuestion[][]) {
      expect(round.filter((q) => q.clefSign).length).toBe(5);
      expect(longestRun(round.map(clefIn))).toBeLessThanOrEqual(3);
    }
  });

  it('the key asked for is on the keyboard, which has the Dó central', () => {
    const asked = new Map<string, Set<string>>();
    for (const level of [1, 2]) {
      for (const q of questions(level)) {
        if (q.prompt.type !== 'key') continue;
        const { first, whiteKeys, lit } = q.prompt.keyboard;
        const keys = Array.from({ length: whiteKeys }, (_, i) => sci(diatonicShift(first, i)));
        const note = noteAtStep(q.targets[0]!, clefIn(q));
        expect(whiteKeys).toBe(8);
        expect(keys).toContain('C4');
        expect(keys).toContain(sci(note));
        expect(lit).toEqual([midiOf(note)]);
        const key = `${clefIn(q)}${level}`;
        asked.set(key, (asked.get(key) ?? new Set()).add(sci(note)));
      }
    }
    const list = (key: string) => [...asked.get(key)!].sort().join(' ');
    expect(list('treble1')).toBe('A4 B4 E4 F4 G4');
    expect(list('treble2')).toBe('A4 B3 B4 C4 D4 E4 F4 G4');
    expect(list('bass1')).toBe('A3 E3 F3 G3');
    expect(list('bass2')).toBe('A3 B3 C4 D4 E3 E4 F3 G3');
  });

  it('"Ponha o Lá" takes both octaves; with "em cima da pauta", only that one', () => {
    for (const level of [1, 2]) {
      for (const q of questions(level)) {
        if (q.prompt.type !== 'note') continue;
        const { letter, side } = q.prompt;
        const inRange = Array.from({ length: q.maxStep - q.minStep + 1 }, (_, i) => q.minStep + i);
        const named = inRange.filter((step) => noteAtStep(step, clefIn(q)).note.letter === letter);
        const right = named.filter((step) => !side || (side === 'above' ? step > 8 : step < 0));
        expect(side === undefined).toBe(level === 1);
        expect(q.targets).toEqual(right);
        for (const step of inRange) {
          const expected = right.includes(step) ? 'correct' : named.includes(step) ? 'partial' : 'wrong';
          expect(gradeAnswer(q, { step }).result).toBe(expected);
        }
      }
    }
  });

  it('"logo acima desta" is the next place; "na outra clave" is the same note, from Lá3 to Mi4', () => {
    const others = new Set<string>();
    for (const q of [...questions(1), ...questions(2)]) {
      const note = noteAtStep(q.targets[0]!, clefIn(q));
      if (q.prompt.type === 'step') {
        expect(sci(diatonicShift(q.prompt.reference, q.prompt.direction === 'up' ? 1 : -1))).toBe(sci(note));
        expect(staffPosition(q.prompt.reference, clefIn(q)).region).toBe('inside');
      }
      if (q.prompt.type === 'otherClef') {
        expect(sci(q.prompt.reference)).toBe(sci(note));
        others.add(`${clefIn(q)}:${sci(note)}`);
      }
    }
    expect(others.size).toBe(10);
  });

  it('an answer outside the staff shown does not fit', () => {
    const q = questions(1)[0]!;
    expect(answerFits(q, { step: 8 })).toBe(true);
    expect(answerFits(q, { step: 9 })).toBe(false);
    expect(answerFits(q, { optionIndex: 0 })).toBe(false);
  });
});
