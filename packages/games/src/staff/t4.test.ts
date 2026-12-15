/** T4, the parts that are built: 1,000 rounds of every part and level. */
import {
  type Clef,
  type Letter,
  diatonicShift,
  ledgerLineOf,
  midiOf,
  noteAtStep,
  parsePitchedNote,
  samePlaceInOtherClef,
  staffPosition,
  stemOf,
  toScientificPitch as sci,
} from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { longestRun } from '../keyboard/rounds';
import {
  type PairsQuestion,
  type FindQuestion,
  type PlaceQuestion,
  type SequenceQuestion,
  type SpotQuestion,
  type StemCard,
  type TrailQuestion,
  PRACTICE_GAMES,
  T4,
  T4_TYPES,
  drawMixedRound,
  gameOf,
  partsWithGame,
  drawReviewRound,
  drawTrailRound,
  isYesNo,
  gradeAnswer,
  answerFits,
  hasOptions,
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
const isSequence = (q: TrailQuestion): q is SequenceQuestion => q.kind === 'sequence';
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
      expect(round.filter((q) => q.kind === 'stemSpot').length).toBeLessThanOrEqual(4);
      expect(round.filter(isPairs).length).toBeLessThanOrEqual(4);
      expect(round.filter(isSequence).length).toBeLessThanOrEqual(3);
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

describe('T4.5 level 2, the same note on both clefs', () => {
  const all = rounds('T4.5', 2);
  const inRange = ['A3', 'B3', 'C4', 'D4', 'E4'];

  it('Pares: 3 notes on the treble clef and the same 3 on the bass clef; no trio twice in a round', () => {
    const trios = new Set<string>();
    for (const round of all) {
      const boards = round.filter(isPairs);
      const seen = boards.map((q) =>
        q.cards
          .map((card) => sci(card.note))
          .sort()
          .join(),
      );
      expect(new Set(seen).size).toBe(boards.length);
      for (const trio of seen) trios.add(trio);
      for (const q of boards) {
        expect(q.names).toEqual([]);
        q.cards.forEach((card, i) => {
          const partner = q.partners![q.matches[i]!]!;
          expect([card.clefSign, partner.clefSign]).toEqual([undefined, 'bass']);
          expect(sci(partner.note)).toBe(sci(card.note));
          expect(inRange).toContain(sci(card.note));
        });
        expect(gradeAnswer(q, { pairs: q.matches }).result).toBe('correct');
        expect(answerFits(q, { pairs: [0, 0, 1] })).toBe(false);
      }
    }
    expect(trios.size).toBe(10);
  });

  it('"Qual pauta mostra a mesma nota?": the other one has the same name in another octave, or is a neighbour', () => {
    const kinds = new Map<number, number>();
    const questions = all.flat().filter((q) => q.kind === 'sameNote');
    for (const q of questions) {
      expect(inRange).toContain(sci(q.note));
      expect(sci(q.options[q.correctIndex]!)).toBe(sci(q.note));
      const steps = staffPosition(q.options[1 - q.correctIndex]!, 'bass').step - staffPosition(q.note, 'bass').step;
      kinds.set(steps, (kinds.get(steps) ?? 0) + 1);
      expect(reviewTarget(q, 2)).toBe(`staff:${sci(q.note)}`);
    }
    expect([...kinds.keys()].sort((a, b) => a - b)).toEqual([-7, -1, 1]);
    expect(kinds.get(-7)! / questions.length).toBeGreaterThan(0.45);
    expect(kinds.get(-7)! / questions.length).toBeLessThan(0.55);
  });

  it('"Igual, mais grave ou mais aguda": the 3 answers in even amounts, the Nota 1 on either clef', () => {
    const counts: Record<string, number> = { same: 0, higher: 0, lower: 0 };
    const clefs = new Set<string>();
    for (const round of all) {
      const asked = round.filter((q) => q.kind === 'staffText').map((q) => q.options[q.correctIndex]!);
      // never the same answer again before the other two
      expect(new Set(asked.slice(0, 3)).size).toBe(Math.min(3, asked.length));
    }
    for (const q of all.flat()) {
      if (q.kind !== 'staffText') continue;
      expect(q.ask).toBe('compareClefs');
      clefs.add(q.clefSign ?? 'treble');
      const [first, second] = q.notes.map(midiOf) as [number, number];
      const answer = first === second ? 'same' : second > first ? 'higher' : 'lower';
      expect(q.options[q.correctIndex]).toBe(answer);
      for (const note of q.notes) expect(inRange).toContain(sci(note));
      counts[answer]!++;
      expect(reviewTarget(q, 2)).toBe('staff:L2');
    }
    const total = counts.same! + counts.higher! + counts.lower!;
    for (const count of Object.values(counts)) expect(Math.abs(count / total - 1 / 3)).toBeLessThan(0.02);
    expect(clefs.size).toBe(2);
  });
});

describe('T4.8 Hastes', () => {
  const questions = rounds('T4.8', 1).flat();
  /** What is wrong in a stem: the way it goes, or its side; never both. */
  const mistake = ({ note, stem }: StemCard) => {
    const good = stemOf(note, 'treble');
    const sideOfWay = stem.direction === 'up' ? 'right' : 'left';
    return [stem.direction !== good.direction && 'way', stem.side !== sideOfWay && 'side'].filter(Boolean).join('+');
  };
  const fitsDrawing = ({ note, stem }: StemCard) => {
    const { step } = staffPosition(note);
    return stem.direction === 'up' ? step <= 8 : step >= 0;
  };

  it('is on the treble clef, from Dó4 to Lá5, and never asks about the 3rd line', () => {
    const asked = new Set(
      questions.flatMap((q) =>
        q.kind === 'stemSpot'
          ? q.options.map((card) => sci(card.note))
          : q.kind === 'staffText'
            ? q.notes.map(sci)
            : [],
      ),
    );
    expect([...asked].sort().join(' ')).toBe('A4 A5 C4 C5 D4 D5 E4 E5 F4 F5 G4 G5');
    for (const q of questions) expect('clefSign' in q).toBe(false);
  });

  it('Ache o erro: 4 different notes, stems up and down among the right ones, one mistake of one kind', () => {
    const kinds = { way: 0, side: 0 };
    for (const q of questions) {
      if (q.kind !== 'stemSpot') continue;
      expect(new Set(q.options.map((card) => sci(card.note))).size).toBe(4);
      const mistakes = q.options.map(mistake);
      expect(mistakes.filter(Boolean)).toHaveLength(1);
      kinds[mistakes[q.correctIndex] as 'way' | 'side']++;
      const others = q.options.filter((_, i) => i !== q.correctIndex);
      expect(new Set(others.map((card) => card.stem.direction)).size).toBe(2);
      expect(q.options.every(fitsDrawing)).toBe(true);
      expect(publicQuestion(q)).not.toHaveProperty('correctIndex');
    }
    expect(Math.abs(kinds.way / (kinds.way + kinds.side) - 0.5)).toBeLessThan(0.03);
  });

  it('the other questions follow the rule of the stems', () => {
    for (const q of questions) {
      if (q.kind !== 'staffText') continue;
      const answer = q.options[q.correctIndex]!;
      const good = stemOf(q.notes[0]!, 'treble');
      if (q.ask === 'stemDirection') expect(answer).toBe(good.direction);
      if (q.ask === 'stemSide') expect([q.direction, answer]).toEqual([good.direction, good.side]);
      if (q.ask === 'whichStem') {
        const mistakes = q.notes.map((note, i) => mistake({ note, stem: q.stems![i]! }));
        expect(mistakes.filter(Boolean)).toHaveLength(1);
        expect(mistakes[answer === 'note1' ? 0 : 1]).toBe('');
        expect(q.notes.every((note, i) => fitsDrawing({ note, stem: q.stems![i]! }))).toBe(true);
      }
    }
  });

  it('in the Revisão the subject is the part, asked again with any of its questions', () => {
    for (const q of questions.slice(0, 200)) expect(reviewTarget(q, 1)).toBe('staff:L1');
    const [again] = drawReviewRound([{ substage: 'T4.8', target: 'staff:L1', question: questions[0]! }], 5);
    expect(['stemSpot', 'staffText']).toContain(again!.question.kind);
  });
});

describe('T4.7 Leia e toque', () => {
  const finds = (level: number) =>
    rounds('T4.7', level)
      .flat()
      .filter((q): q is FindQuestion => q.kind === 'find');
  const sequences = (level: number) => rounds('T4.7', level).flat().filter(isSequence);
  const promptOf = (q: FindQuestion) => q.prompt as Extract<FindQuestion['prompt'], { type: 'staff' | 'staffPair' }>;
  const keysOf = ({ keyboard: k }: FindQuestion) =>
    Array.from({ length: k.whiteKeys }, (_, i) => sci(diatonicShift(k.first, i)));
  const asked = (level: number, clef: Clef) => [
    ...new Set(
      finds(level)
        .filter((q) => (promptOf(q).clefSign ?? 'treble') === clef)
        .map((q) => noteAsked(q)!),
    ),
  ];
  const namesBetween = (low: string, high: string) => {
    const from = parsePitchedNote(low);
    const out = [from];
    while (sci(out.at(-1)!) !== high) out.push(diatonicShift(from, out.length));
    return out.map(sci);
  };

  it('level 1: bass clef from Sol2 to Fá3, 8 white keys, and both Fás are right', () => {
    expect(asked(1, 'treble')).toEqual([]);
    expect(asked(1, 'bass').sort()).toEqual(namesBetween('G2', 'F3').sort());
    const [low, high] = ['F2', 'F3'].map((n) => midiOf(parsePitchedNote(n))) as [number, number];
    for (const q of finds(1)) {
      expect(keysOf(q)).toEqual(namesBetween('F2', 'F3'));
      expect(q.targets[0]).toBe(midiOf(parsePitchedNote(noteAsked(q)!)));
      if (noteAsked(q) !== 'F3') {
        expect(q.targets).toHaveLength(1);
        continue;
      }
      expect(q.targets).toEqual([high, low]);
      expect(gradeAnswer(q, { keys: [high] })).toEqual({ result: 'correct', correctKeys: [high] });
      expect(gradeAnswer(q, { keys: [low] })).toEqual({ result: 'correct', correctKeys: [low] });
      expect(gradeAnswer(q, { keys: [low + 2] })).toEqual({ result: 'wrong', correctKeys: [high, low] });
    }
  });

  it('level 2: two octaves with the Dó central on each clef, and the octave counts', () => {
    expect(asked(2, 'bass').sort()).toEqual(namesBetween('F2', 'E4').sort());
    expect(asked(2, 'treble').sort()).toEqual(namesBetween('B3', 'B5').sort());
    for (const q of finds(2)) {
      const bass = promptOf(q).clefSign === 'bass';
      const keys = keysOf(q);
      expect(keys).toEqual(bass ? namesBetween('F2', 'F4') : namesBetween('B3', 'B5'));
      expect(keys).toHaveLength(15);
      expect(keys).toContain('C4');
      expect(q.targets).toEqual([midiOf(parsePitchedNote(noteAsked(q)!))]);
      const octave = q.targets[0]! + (bass ? 12 : -12);
      expect(gradeAnswer(q, { keys: [octave] }).result).toBe('wrong');
    }
    for (const round of rounds('T4.7', 2)) {
      const clefs = round.map(
        (q) => (q.kind === 'find' ? promptOf(q).clefSign : isSequence(q) && q.clefSign) || 'treble',
      );
      expect(clefs.filter((c) => c === 'bass')).toHaveLength(5);
      expect(longestRun(clefs)).toBeLessThanOrEqual(3);
    }
  });

  it('two notes: the one asked for is the lower or the higher, at least a third apart', () => {
    for (const q of [...finds(1), ...finds(2)]) {
      const prompt = promptOf(q);
      if (prompt.type !== 'staffPair') continue;
      const steps = prompt.notes.map((n) => staffPosition(n, prompt.clefSign).step);
      const right = prompt.direction === 'up' ? Math.max(...steps) : Math.min(...steps);
      expect(sci(prompt.notes[steps.indexOf(right)]!)).toBe(noteAsked(q));
      expect(Math.abs(steps[0]! - steps[1]!)).toBeGreaterThanOrEqual(2);
      expect(publicQuestion(q)).not.toHaveProperty('targets');
    }
  });

  it('Monte a sequência: 3 neighbours, then 4 with small leaps; no name twice and 1 that does not fit', () => {
    for (const level of [1, 2]) {
      const places = new Map<string, number>();
      for (const q of sequences(level)) {
        const steps = q.notes.map((n) => staffPosition(n, q.clefSign).step);
        const leaps = steps.slice(1).map((s, i) => s - steps[i]!);
        expect(q.notes).toHaveLength(level === 1 ? 3 : 4);
        if (level === 1) {
          expect(q.clefSign).toBe('bass');
          expect(['1,1', '-1,-1']).toContain(leaps.join());
        } else {
          expect(Math.max(...leaps.map(Math.abs))).toBe(2);
        }
        expect(q.answer).toEqual(q.notes.map((n) => n.note.letter));
        expect(q.cards).toHaveLength(q.notes.length + 1);
        expect(new Set(q.cards).size).toBe(q.cards.length);
        expect(q.cards).toEqual(expect.arrayContaining([...q.answer]));
        expect(q.cards.slice(0, -1)).not.toEqual(q.answer);
        expect(publicQuestion(q)).not.toHaveProperty('answer');
        const at = `${q.cards.indexOf(q.answer[0]!)}`;
        places.set(at, (places.get(at) ?? 0) + 1);
      }
      for (const count of places.values()) expect(count / sequences(level).length).toBeLessThanOrEqual(0.4);
    }
    for (const level of [1, 2]) {
      for (const round of rounds('T4.7', level)) {
        const runs = round.filter(isSequence).map((q) => q.notes.map(sci).join());
        expect(new Set(runs).size).toBe(runs.length);
      }
    }
  });

  it('half of the places or more is almost; the Revisão keeps the first note missed, and asks only about it', () => {
    const [q3, q4] = [sequences(1)[0]!, sequences(2)[0]!];
    const withWrong = (q: SequenceQuestion, wrong: number) => {
      // turning the first names around leaves every one of them out of place
      const first = q.answer.slice(0, wrong);
      return { names: [...first.slice(1), ...first.slice(0, 1), ...q.answer.slice(wrong)] };
    };
    expect(gradeAnswer(q3, { names: q3.answer })).toEqual({ result: 'correct', correctNames: q3.answer });
    expect(gradeAnswer(q3, withWrong(q3, 2)).result).toBe('wrong');
    expect(gradeAnswer(q3, withWrong(q3, 3)).result).toBe('wrong');
    expect(gradeAnswer(q4, withWrong(q4, 2)).result).toBe('partial');
    expect(gradeAnswer(q4, withWrong(q4, 3)).result).toBe('wrong');
    const extra = q3.cards.find((name) => !q3.answer.includes(name))!;
    const oneWrong = { names: [q3.answer[0]!, extra, q3.answer[2]!] };
    expect(gradeAnswer(q3, oneWrong).result).toBe('partial');
    const target = reviewTarget(q3, 1, oneWrong);
    expect(target).toBe(`staff:bass:${sci(q3.notes[1]!)}`);
    const [again] = drawReviewRound([{ substage: 'T4.7', target, question: q3 }], 3);
    expect(again!.question.kind).toBe('find');
    expect(reviewTarget(again!.question, 1)).toBe(target);
  });

  it('an answer takes each card once and fills every place', () => {
    const q = sequences(1)[0]!;
    const [a, b, c] = q.answer as [Letter, Letter, Letter];
    const outside = (['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const).find((name) => !q.cards.includes(name))!;
    expect(answerFits(q, { names: [c, a, b] })).toBe(true);
    for (const names of [
      [a, b],
      [a, a, b],
      [a, b, c, a],
      [a, b, outside],
    ]) {
      expect(answerFits(q, { names })).toBe(false);
    }
    expect(answerFits(q, { optionIndex: 0 })).toBe(false);
  });
});

describe('T4.9 Revisão', () => {
  it.each([1, 2])('level %i: 3 games or more, at most 3 of each long one, and the limits of every round', (level) => {
    const games = new Set<string>();
    for (let seed = 1; seed <= 1000; seed++) {
      const round = drawTrailRound('T4.9', level, seed * 7919);
      const ofRound = round.map(gameOf);
      expect(round).toHaveLength(10);
      expect(new Set(ofRound).size).toBeGreaterThanOrEqual(3);
      for (const long of ['spot', 'pairs', 'sequence']) {
        expect(ofRound.filter((g) => g === long).length).toBeLessThanOrEqual(3);
      }
      expect(longestRun(round.map(questionType))).toBeLessThanOrEqual(3);
      expect(longestRun(round.map(rightAnswerKey))).toBeLessThanOrEqual(3);
      expect(longestRun(round.map(noteAsked))).toBeLessThanOrEqual(2);
      expect(round.filter(isYesNo).length).toBeLessThanOrEqual(2);
      expect(round.filter(isClefQuestion).length).toBeLessThanOrEqual(3);
      ofRound.forEach((g) => games.add(g));
    }
    const all =
      level === 1 ? ['lightning', 'pairs', 'spot'] : ['find', 'lightning', 'pairs', 'place', 'sequence', 'spot'];
    expect([...games].sort()).toEqual(all);
  });
});

describe('Treino livre of one game of the T4', () => {
  // the stage as it will be once it opens
  const open = { ...T4, substages: T4.substages.map((s) => ({ ...s, assetsReady: true })) };

  it('finds the parts of each game, the main one or not', () => {
    const parts = Object.fromEntries(PRACTICE_GAMES.map((game) => [game, partsWithGame(open, game).join(' ')]));
    expect(parts).toEqual({
      find: 'T4.7',
      lightning: 'T4.1 T4.2 T4.3 T4.4 T4.5 T4.8',
      listen: '',
      spot: 'T4.2 T4.3 T4.4 T4.8',
      pairs: 'T4.5',
      place: 'T4.6',
      sequence: 'T4.7',
    });
  });

  it.each(['find', 'lightning', 'spot', 'pairs', 'place', 'sequence'] as const)('%s: 10 questions of it', (game) => {
    const parts = partsWithGame(open, game);
    const levels = (id: string) => T4.substages.find((s) => s.id === id)!.levels;
    for (let seed = 1; seed <= 100; seed++) {
      for (const chosen of [parts.slice(0, 1), parts]) {
        for (const last of [false, true]) {
          const round = drawMixedRound(
            chosen.map((substage) => ({ substage, level: last ? levels(substage) : 1 })),
            seed,
            game,
          );
          expect(round).toHaveLength(10);
          expect(new Set(round.map((r) => gameOf(r.question)))).toEqual(new Set([game]));
          expect(round.filter((r) => isYesNo(r.question)).length).toBeLessThanOrEqual(2);
          expect(round.filter((r) => isClefQuestion(r.question)).length).toBeLessThanOrEqual(3);
        }
      }
    }
  });
});
