import {
  type Clef,
  type PitchedNote,
  diatonicIndex,
  diatonicShift,
  midiOf,
  noteAtStep,
  staffPosition,
  samePlaceInOtherClef,
  toScientificPitch,
} from '@clube/theory';
import { describe, expect, it } from 'vitest';
import {
  type FindQuestion,
  type KeySequenceQuestion,
  type PairsQuestion,
  type PlaceQuestion,
  type SameNoteQuestion,
  type StaffSequenceQuestion,
  type SpotQuestion,
  type StaffQuestion,
  type StaffTextQuestion,
  type TrailQuestion,
  type V2Question,
  MOVEMENTS,
  answerFits,
  drawEvidencedRound,
  gradeAnswer,
  longestFamilyRun,
  midiOfPitchName,
} from '../index';
import { notesBetween } from './staff-notes';
import { OUTSIDE, OUTSIDE_STEP, T4_OBJECTIVE_COMPETENCIES } from './t4-v2';

const SEEDS = 400;
const sci = toScientificPitch;
const p = (name: string) => notesBetween(name, name)[0]!;
const inRange = (note: PitchedNote, pool: readonly PitchedNote[]) => pool.map(sci).includes(sci(note));

/** Every round of a level for many seeds and the first 4 rounds of a student. */
function rounds(substage: string, level: number): { round: number; seed: number; questions: V2Question[] }[] {
  const out = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    const round = seed % 4;
    out.push({ round, seed, questions: drawEvidencedRound(substage, level, seed, round) });
  }
  return out;
}

const byFamily = (questions: readonly V2Question[], id: string) =>
  questions.filter((q) => q.family === id).map((q) => q.question);

/** The right answer of a question, as the student would send it. */
function rightAnswer(q: TrailQuestion) {
  if (q.kind === 'sequence') return { names: [...q.answer] };
  if (q.kind === 'pairs') return { pairs: [...q.matches] };
  if (q.kind === 'place') return { step: q.targets[0]! };
  if (q.kind === 'find' || q.kind === 'keySequence') return { keys: [...q.targets] };
  if (q.kind === 'soundSequence') return { order: [...q.answer] };
  return { optionIndex: q.correctIndex };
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

function expectSequence(q: StaffSequenceQuestion, pool: readonly PitchedNote[]) {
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
      const sequences = byFamily(questions, 'SEQ-N') as StaffSequenceQuestion[];
      for (const q of sequences) expectSequence(q, pool);
      // one with a repeated note, one without
      const repeats = sequences.map((q) => q.notes.some((n, i) => i > 0 && sci(n) === sci(q.notes[i - 1]!)));
      expect(repeats.sort()).toEqual([false, true]);
      for (const q of byFamily(questions, 'ERR') as SpotQuestion[]) expectSpot(q, pool);
    }
  });

  it('a sequence with one name right in its place is ~ (version 2.0); none is ✗', () => {
    const q = drawEvidencedRound('T4.2', 2, 1).find((x) => x.family === 'SEQ-N')!.question as StaffSequenceQuestion;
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
      const sup = drawEvidencedRound(substage, 1, 7, round).filter((q) => q.family === 'SUP');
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
        for (const { question: q } of drawEvidencedRound('T4.2', 1, seed, round)) {
          if ('correctIndex' in q) used[q.correctIndex]! += 1;
        }
      }
      expect(used).toEqual([5, 5, 5, 5]);
    }
  });
});

const ON_BOTH = notesBetween('A3', 'E4');
const stepOn = (n: PitchedNote, clef: Clef) => staffPosition(n, clef).step;
const clefOf = (q: { clefSign?: Clef }): Clef => q.clefSign ?? 'treble';

describe('T4 v2.0 · T4.5 As duas claves', () => {
  it('level 1 (T4-O06): PAR-N 4, NOM 4, CLV 2; pairs of 3 names on both clefs, half with one place', () => {
    expectLevel('T4.5', 1, 'T4-O06', { 'PAR-N': 4, NOM: 4, CLV: 2 });
    for (const { questions } of rounds('T4.5', 1)) {
      const boards = byFamily(questions, 'PAR-N') as PairsQuestion[];
      let samePlace = 0;
      for (const q of boards) {
        expect(q.cards).toHaveLength(3);
        const letters = q.cards.map((c) => c.note.note.letter);
        expect(new Set(letters).size).toBe(3);
        expect([...q.names].sort()).toEqual([...letters].sort());
        q.matches.forEach((m, i) => expect(q.names[m]).toBe(letters[i]));
        expect(new Set(q.cards.map(clefOf)).size).toBe(2);
        for (const c of q.cards) expect(stepOn(c.note, clefOf(c))).toBeGreaterThanOrEqual(-4);
        for (const c of q.cards) expect(stepOn(c.note, clefOf(c))).toBeLessThanOrEqual(12);
        const steps = (clef: Clef) => q.cards.filter((c) => clefOf(c) === clef).map((c) => stepOn(c.note, clef));
        if (steps('treble').some((st) => steps('bass').includes(st))) samePlace++;
      }
      expect(samePlace).toBeGreaterThanOrEqual(2);
      const noms = byFamily(questions, 'NOM') as StaffQuestion[];
      expect(noms.filter((q) => clefOf(q) === 'bass')).toHaveLength(2);
      for (const q of noms) {
        expect(stepOn(q.note, clefOf(q))).toBeGreaterThanOrEqual(-4);
        expect(stepOn(q.note, clefOf(q))).toBeLessThanOrEqual(12);
        expect(q.options[q.correctIndex]).toBe(q.note.note.letter);
      }
    }
  });

  it('level 2 (T4-O07): PAR-H 4, EQ 3, CMP-H 3; trios never twice; EQ and CMP-H by pitch', () => {
    expectLevel('T4.5', 2, 'T4-O07', { 'PAR-H': 4, EQ: 3, 'CMP-H': 3 });
    for (const { questions } of rounds('T4.5', 2)) {
      const trios = (byFamily(questions, 'PAR-H') as PairsQuestion[]).map((q) => {
        expect(q.cards.every((c) => clefOf(c) === 'treble')).toBe(true);
        expect(q.partners!.every((c) => clefOf(c) === 'bass')).toBe(true);
        q.matches.forEach((m, i) => expect(midiOf(q.partners![m]!.note)).toBe(midiOf(q.cards[i]!.note)));
        for (const c of q.cards) expect(inRange(c.note, ON_BOTH)).toBe(true);
        return q.cards
          .map((c) => sci(c.note))
          .sort()
          .join();
      });
      expect(new Set(trios).size).toBe(4);
      for (const q of byFamily(questions, 'EQ') as SameNoteQuestion[]) {
        expect(inRange(q.note, ON_BOTH)).toBe(true);
        expect(sci(q.options[q.correctIndex]!)).toBe(sci(q.note));
        const wrong = q.options[1 - q.correctIndex]!;
        expect([1, 7]).toContain(Math.abs(diatonicIndex(wrong) - diatonicIndex(q.note)));
        const optionsClef: Clef = clefOf(q) === 'treble' ? 'bass' : 'treble';
        expect(stepOn(wrong, optionsClef)).toBeGreaterThanOrEqual(-4);
        expect(stepOn(wrong, optionsClef)).toBeLessThanOrEqual(12);
      }
      const answers = (byFamily(questions, 'CMP-H') as StaffTextQuestion[]).map((q) => {
        const [a, b] = q.notes;
        const d = diatonicIndex(b!) - diatonicIndex(a!);
        const right = q.options[q.correctIndex];
        expect(right).toBe(d === 0 ? 'same' : d < 0 ? 'lower' : 'higher');
        if (d === 0) expect(inRange(a!, ON_BOTH)).toBe(true);
        const first = clefOf(q as { clefSign?: Clef });
        const second: Clef = first === 'treble' ? 'bass' : 'treble';
        for (const [n, clef] of [
          [a!, first],
          [b!, second],
        ] as const) {
          expect(stepOn(n, clef)).toBeGreaterThanOrEqual(-4);
          expect(stepOn(n, clef)).toBeLessThanOrEqual(12);
        }
        return right;
      });
      expect(answers.sort()).toEqual(['higher', 'lower', 'same']);
    }
  });

  it('EQ: from treble to bass and from bass to treble, the extra turning: 3 and 3 over 2 rounds', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const fromBass = [2 * seed, 2 * seed + 1].map(
        (round) =>
          drawEvidencedRound('T4.5', 2, seed, round).filter(
            (q) => q.family === 'EQ' && clefOf(q.question as SameNoteQuestion) === 'bass',
          ).length,
      );
      expect(fromBass.sort()).toEqual([1, 2]);
    }
  });

  it('CMP-H: the clef of Nota 1 tells nothing of the answer (every clef with every answer)', () => {
    const seen = new Set<string>();
    for (const { questions } of rounds('T4.5', 2)) {
      for (const q of byFamily(questions, 'CMP-H') as StaffTextQuestion[]) {
        seen.add(`${clefOf(q as { clefSign?: Clef })}:${String(q.options[q.correctIndex])}`);
        expect(Math.abs(diatonicIndex(q.notes[1]!) - diatonicIndex(q.notes[0]!))).toBeLessThanOrEqual(4);
      }
    }
    expect(seen.size).toBe(6);
  });

  it('Pares: 3 right ✓, 1 right ~, none ✗', () => {
    const q = drawEvidencedRound('T4.5', 2, 3).find((x) => x.family === 'PAR-H')!.question as PairsQuestion;
    const m = q.matches;
    expect(gradeAnswer(q, { pairs: [m[0]!, m[2]!, m[1]!] }).result).toBe('partial');
    expect(gradeAnswer(q, { pairs: [m[1]!, m[2]!, m[0]!] }).result).toBe('wrong');
  });
});

/** Ponha na pauta: never starting on a right place, 2 to 5 places from the nearest. */
function expectStart(q: PlaceQuestion) {
  const taps = Math.min(...q.targets.map((t) => Math.abs(t - q.start)));
  expect(taps).toBeGreaterThanOrEqual(2);
  expect(taps).toBeLessThanOrEqual(5);
  expect(q.start).toBeGreaterThanOrEqual(q.minStep);
  expect(q.start).toBeLessThanOrEqual(q.maxStep);
}

/** Teclado → pauta: 8 white keys from a C of the sheet's stretches, a map when the Dó central is not on it. */
function expectKey(q: PlaceQuestion) {
  if (q.prompt.type !== 'key') throw new Error('not a key');
  const { keyboard } = q.prompt;
  const clef = clefOf(q);
  expect(keyboard.whiteKeys).toBe(8);
  expect(clef === 'bass' ? ['C2', 'C3', 'C4'] : ['C3', 'C4', 'C5']).toContain(sci(keyboard.first));
  const last = diatonicShift(keyboard.first, 7);
  const hasMiddleC = midiOf(keyboard.first) <= 60 && midiOf(last) >= 60;
  expect(Boolean(keyboard.minimap)).toBe(!hasMiddleC);
  const lit = keyboard.lit[0]!;
  expect(lit).toBeGreaterThanOrEqual(midiOf(keyboard.first));
  expect(lit).toBeLessThanOrEqual(midiOf(last));
  expect(midiOf(noteAtStep(q.targets[0]!, clef))).toBe(lit);
}

describe('T4 v2.0 · T4.6 Escreva a nota', () => {
  it('level 1 (T4-O08): PN 4, KP 3, PV 3 on the 9 places inside the staff', () => {
    expectLevel('T4.6', 1, 'T4-O08', { PN: 4, KP: 3, PV: 3 });
    for (const { questions } of rounds('T4.6', 1)) {
      for (const { question } of questions) {
        const q = question as PlaceQuestion;
        expect(q.kind).toBe('place');
        expect([q.minStep, q.maxStep]).toEqual([0, 8]);
        expectStart(q);
        for (const t of q.targets) expect(t >= 0 && t <= 8).toBe(true);
      }
      for (const q of byFamily(questions, 'PN') as PlaceQuestion[]) {
        if (q.prompt.type !== 'note') throw new Error('PN');
        const { letter } = q.prompt;
        // every place with the name
        const all = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((st) => noteAtStep(st, clefOf(q)).note.letter === letter);
        expect(q.targets).toEqual(all);
      }
      for (const q of byFamily(questions, 'KP') as PlaceQuestion[]) expectKey(q);
      for (const q of byFamily(questions, 'PV') as PlaceQuestion[]) {
        if (q.prompt.type !== 'step') throw new Error('PV');
        const ref = stepOn(q.prompt.reference, clefOf(q));
        expect(q.targets).toEqual([ref + (q.prompt.direction === 'up' ? 1 : -1)]);
        expect(ref >= 0 && ref <= 8).toBe(true);
      }
    }
  });

  it('level 2 (T4-O09): PNR 3, KP 3, TRA 4 on 17 places; TRA 2 to each clef, A3–E4', () => {
    expectLevel('T4.6', 2, 'T4-O09', { PNR: 3, KP: 3, TRA: 4 });
    for (const { questions } of rounds('T4.6', 2)) {
      for (const { question } of questions) {
        const q = question as PlaceQuestion;
        expect([q.minStep, q.maxStep]).toEqual([-4, 12]);
        expect(q.targets).toHaveLength(1);
        expectStart(q);
      }
      for (const q of byFamily(questions, 'PNR') as PlaceQuestion[]) {
        if (q.prompt.type !== 'note' || !q.prompt.side) throw new Error('PNR');
        const t = q.targets[0]!;
        expect(q.prompt.side === 'above' ? t >= 9 : t <= -1).toBe(true);
        expect(noteAtStep(t, clefOf(q)).note.letter).toBe(q.prompt.letter);
      }
      for (const q of byFamily(questions, 'KP') as PlaceQuestion[]) expectKey(q);
      const tra = byFamily(questions, 'TRA') as PlaceQuestion[];
      expect(tra.filter((q) => clefOf(q) === 'bass')).toHaveLength(2);
      for (const q of tra) {
        if (q.prompt.type !== 'otherClef') throw new Error('TRA');
        expect(inRange(q.prompt.reference, ON_BOTH)).toBe(true);
        expect(midiOf(noteAtStep(q.targets[0]!, clefOf(q)))).toBe(midiOf(q.prompt.reference));
      }
    }
  });

  it('the start comes from above and from below the right place', () => {
    const sides = new Set<string>();
    for (const { questions } of rounds('T4.6', 2).slice(0, 20)) {
      for (const { question } of questions) {
        const q = question as PlaceQuestion;
        sides.add(q.start > q.targets[0]! ? 'above' : 'below');
      }
    }
    expect([...sides].sort()).toEqual(['above', 'below']);
  });

  it('exact place ✓; same name in another octave ~ when the place is exact; other name ✗', () => {
    const q = drawEvidencedRound('T4.6', 2, 5).find((x) => x.family === 'TRA')!.question as PlaceQuestion;
    const t = q.targets[0]!;
    const octave = t + 7 <= 12 ? t + 7 : t - 7;
    expect(gradeAnswer(q, { step: octave }).result).toBe('partial');
    expect(gradeAnswer(q, { step: t + 1 <= 12 ? t + 1 : t - 1 }).result).toBe('wrong');
  });
});

describe('T4 v2.0 · competencies of the objective and of each question (table approved 18/12)', () => {
  const C06 = ['C08', 'C06'];
  it.each([
    ['T4.1', 1, ['C08', 'C06'], { NOM: C06, REF: C06, CLV: ['C08'], VIZ: C06 }],
    ['T4.2', 1, ['C08', 'C06'], { NOM: C06, VIZ: C06, ERR: C06 }],
    ['T4.2', 2, ['C08', 'C02', 'C06'], { NOM: C06, REL: ['C08', 'C02'], 'SEQ-N': C06, ERR: C06 }],
    ['T4.3', 1, ['C08', 'C06'], { NOM: C06, SUP: ['C08'], ERR: C06 }],
    ['T4.4', 1, ['C08', 'C06'], { NOM: C06, SUP: ['C08'], ERR: C06 }],
    ['T4.5', 1, ['C08', 'C06'], { 'PAR-N': C06, NOM: C06, CLV: ['C08'] }],
    ['T4.5', 2, ['C07', 'C08'], { 'PAR-H': ['C07', 'C08'], EQ: ['C07', 'C08'], 'CMP-H': ['C07', 'C08'] }],
    ['T4.6', 1, ['C09', 'C08', 'C07'], { PN: ['C09'], KP: ['C09', 'C07'], PV: ['C09'] }],
    ['T4.6', 2, ['C09', 'C08', 'C07'], { PNR: ['C09', 'C07'], KP: ['C09', 'C07'], TRA: ['C09', 'C08', 'C07'] }],
    ['T4.7', 1, ['C08', 'C07', 'C06', 'C02'], { LOC: ['C08', 'C07'], 'CMP-I': ['C08', 'C07'] }],
    ['T4.7', 2, ['C08', 'C07', 'C06', 'C02'], { LOC: ['C08', 'C07'], 'CMP-I': ['C08', 'C07'] }],
  ] as const)('%s level %i: the objective keeps %j; each family evidences its own', (part, level, objective, byId) => {
    for (const seed of [9, 10, 11]) {
      for (const q of drawEvidencedRound(part, level, seed)) {
        expect(q.objectiveCompetencies).toEqual(objective);
        expect(q.modality).toBe('visual');
        if (q.family === 'SEQ') {
          // by name C06; on the keys, the exact key and the movement seen (C02 visual)
          const keys = q.question.kind === 'keySequence';
          expect(q.competencies).toEqual(keys ? ['C08', 'C07', 'C02'] : ['C08', 'C06']);
        } else {
          expect(q.competencies).toEqual((byId as Record<string, readonly string[]>)[q.family]);
        }
      }
    }
  });
});

/** The keys of a keyboard on screen, low to high. */
const keysOn = (k: { first: PitchedNote; whiteKeys: number }) =>
  Array.from({ length: k.whiteKeys }, (_, i) => midiOf(diatonicShift(k.first, i)));

describe('T4 v2.0 · T4.7 Leia e toque', () => {
  const STRETCHES: Record<Clef, string[]> = { bass: ['C2', 'C3'], treble: ['C3', 'C4'] };

  it.each([
    [1, 'T4-O10', { LOC: 5, 'CMP-I': 2, SEQ: 3 }],
    [2, 'T4-O11', { LOC: 4, 'CMP-I': 3, SEQ: 3 }],
  ] as const)(
    'level %i (%s): recipe; 1 nominal and 2 keyboard sequences; every note on the keys shown',
    (level, objective, recipe) => {
      expectLevel('T4.7', level, objective, recipe);
      const pool: Record<Clef, readonly PitchedNote[]> =
        level === 1
          ? { bass: notesBetween('G2', 'F3'), treble: [] }
          : { bass: notesBetween('C2', 'E4'), treble: notesBetween('A3', 'C6') };
      for (const { questions } of rounds('T4.7', level)) {
        for (const q of [...byFamily(questions, 'LOC'), ...byFamily(questions, 'CMP-I')] as FindQuestion[]) {
          const clef = clefOf(q.prompt as { clefSign?: Clef });
          const { keyboard } = q;
          if (level === 1) {
            expect(clef).toBe('bass');
            expect([sci(keyboard.first), keyboard.whiteKeys, keyboard.minimap]).toEqual(['F2', 8, true]);
          } else {
            expect(keyboard.whiteKeys).toBe(15);
            expect(STRETCHES[clef]).toContain(sci(keyboard.first));
            expect(keyboard.minimap).toBeUndefined();
          }
          expect(q.octaveIsPartial).toBe(true);
          expect(q.targets).toHaveLength(1);
          expect(keysOn(keyboard)).toContain(q.targets[0]);
          const notes =
            q.prompt.type === 'staffPair' ? q.prompt.notes : q.prompt.type === 'staff' ? [q.prompt.note] : [];
          for (const n of notes) expect(inRange(n, pool[clef])).toBe(true);
          for (const n of notes) expect(keysOn(keyboard)).toContain(midiOf(n));
          if (q.prompt.type === 'staffPair') {
            const [a, b] = q.prompt.notes;
            expect(sci(a!)).not.toBe(sci(b!));
            const low = midiOf(a!) < midiOf(b!) ? a! : b!;
            const high = low === a ? b! : a!;
            expect(q.targets[0]).toBe(midiOf(q.prompt.direction === 'up' ? high : low));
          }
        }
        const seqs = byFamily(questions, 'SEQ');
        expect(seqs.filter((q) => q.kind === 'sequence')).toHaveLength(1);
        expect(seqs.filter((q) => q.kind === 'keySequence')).toHaveLength(2);
        for (const q of seqs as (StaffSequenceQuestion | KeySequenceQuestion)[]) {
          const clef = clefOf(q);
          expect([3, 4]).toContain(q.notes.length);
          q.notes.forEach((n, i) => {
            expect(inRange(n, pool[clef])).toBe(true);
            if (i > 0) {
              const leap = Math.abs(diatonicIndex(n) - diatonicIndex(q.notes[i - 1]!));
              expect(leap).toBeLessThanOrEqual(level === 1 ? 1 : 2);
            }
          });
          if (q.kind === 'keySequence') {
            expect(q.targets).toEqual(q.notes.map(midiOf));
            for (const key of q.targets) expect(keysOn(q.keyboard)).toContain(key);
          } else {
            expect(q.partialFromOne).toBe(true);
          }
        }
      }
    },
  );

  it('CMP-I: two distinct notes at any distance, neighbours too', () => {
    const gaps = new Set<number>();
    for (let seed = 1; seed <= 200; seed++) {
      for (const level of [1, 2]) {
        for (const q of byFamily(drawEvidencedRound('T4.7', level, seed), 'CMP-I') as FindQuestion[]) {
          if (q.prompt.type !== 'staffPair') throw new Error('CMP-I without a pair');
          const [a, b] = q.prompt.notes.map(diatonicIndex);
          expect(a).not.toBe(b);
          gaps.add(Math.abs(a! - b!));
        }
      }
    }
    expect(gaps.has(1)).toBe(true);
    expect(Math.max(...gaps)).toBeGreaterThanOrEqual(4);
  });

  it('LOC and CMP-I: the exact key ✓, the same name in another octave ~, another name ✗', () => {
    for (const level of [1, 2]) {
      const q = drawEvidencedRound('T4.7', level, 4).find((x) => x.family === 'LOC')!.question as FindQuestion;
      const target = q.targets[0]!;
      const keys = keysOn(q.keyboard);
      const octave = keys.find((k) => k !== target && (k - target) % 12 === 0);
      if (octave !== undefined) expect(gradeAnswer(q, { keys: [octave] }).result).toBe('partial');
      const other = keys.find((k) => (k - target) % 12 !== 0)!;
      expect(gradeAnswer(q, { keys: [other] }).result).toBe('wrong');
    }
  });

  it('keyboard sequence: all exact ✓; one right name (any octave) ~; none ✗; a key may repeat', () => {
    let repeated = false;
    for (let seed = 1; seed <= 60; seed++) {
      const q = drawEvidencedRound('T4.7', 1, seed).find((x) => x.question.kind === 'keySequence')!
        .question as KeySequenceQuestion;
      if (new Set(q.targets).size < q.targets.length) repeated = true;
      const keys = keysOn(q.keyboard);
      const away = (key: number) => keys.find((k) => (k - key) % 12 !== 0 && !q.targets.includes(k)) ?? keys[0]!;
      expect(gradeAnswer(q, { keys: [...q.targets] }).result).toBe('correct');
      expect(gradeAnswer(q, { keys: [q.targets[0]!, ...q.targets.slice(1).map(away)] }).result).toBe('partial');
      const none = q.targets.map(
        (key) => keys.find((k) => (k - key) % 12 !== 0 && q.targets.every((t) => (t - k) % 12 !== 0)) ?? away(key),
      );
      expect(gradeAnswer(q, { keys: none }).result).toBe('wrong');
    }
    expect(repeated).toBe(true);
  });
});

describe('T4 v2.0 · T4.8 Ouça nas duas claves', () => {
  type Listen = Extract<TrailQuestion, { kind: 'listen' }>;
  const heights = (notes: readonly PitchedNote[]) => notes.map(midiOf);
  const melodyOf = (q: Listen, sound = 0) => q.sounds[sound]!.events.map((e) => e.pitch!);
  const staffNotes = (q: Listen) =>
    q.options.map((o) => (o.kind === 'staff' ? { clef: o.clefSign!, notes: o.value } : undefined)!);
  const rounds = Array.from(
    { length: 300 },
    (_, seed) => [seed, drawEvidencedRound('T4.8', 1, seed, seed % 2)] as const,
  );
  /** The same steps by neighbours or repetitions, 3–4 notes, never one note only. */
  const walks = (notes: readonly PitchedNote[]) => {
    expect([3, 4]).toContain(notes.length);
    for (let i = 1; i < notes.length; i++) {
      expect(Math.abs(diatonicIndex(notes[i]!) - diatonicIndex(notes[i - 1]!))).toBeLessThanOrEqual(1);
    }
    expect(new Set(heights(notes)).size).toBeGreaterThan(1);
  };
  /** Where two melodies part: the first note that differs. */
  const partsAt = (a: readonly PitchedNote[], b: readonly PitchedNote[]) =>
    heights(a).findIndex((m, i) => m !== midiOf(b[i]!));
  const inRange = (notes: readonly PitchedNote[], low: string, high: string) =>
    notes.every((n) => midiOf(n) >= midiOf(p(low)) && midiOf(n) <= midiOf(p(high)));

  it('AP 4 / PA 3 / AR 3, every one by ear, competencies by what each asks', () => {
    for (const [, round] of rounds) {
      const count = (id: string) => round.filter((q) => q.family === id).length;
      expect([count('AP'), count('PA'), count('AR')]).toEqual([4, 3, 3]);
      for (const q of round) {
        expect(q.objective).toBe('T4-O12');
        expect(q.objectiveCompetencies).toEqual(['C01', 'C02', 'C08', 'C07']);
        expect(q.modality).toBe('auditory');
        const listen = q.question as Listen;
        if (q.family === 'AR') expect(q.competencies).toEqual(['C01']);
        if (q.family === 'PA') expect(q.competencies).toEqual(['C08', 'C02']);
        // two clefs alone are not a register to tell apart: no C07 (decision of 18/12)
        if (q.family === 'AP') expect(q.competencies).toEqual(['C08', 'C02']);
        expect(listen.kind).toBe('listen');
      }
    }
  });

  it('AP: one on each clef, two on two clefs (Lá3–Mi4) with the answer once on each; same start and length, other heights', () => {
    for (const [, round] of rounds) {
      const aps = round.filter((q) => q.family === 'AP').map((q) => q.question as Listen);
      const kinds = aps.map((q) => {
        const [a, b] = staffNotes(q);
        const right = staffNotes(q)[q.correctIndex]!;
        // the sound is the right staff
        expect(melodyOf(q)).toEqual(right.notes.map(toScientificPitch));
        expect(a!.notes.length).toBe(b!.notes.length);
        expect(midiOf(a!.notes[0]!)).toBe(midiOf(b!.notes[0]!));
        expect(heights(a!.notes)).not.toEqual(heights(b!.notes));
        walks(a!.notes);
        walks(b!.notes);
        if (a!.clef !== b!.clef) {
          expect(inRange([...a!.notes, ...b!.notes], 'A3', 'E4')).toBe(true);
          return `mixed-${right.clef}`;
        }
        expect(inRange(a!.notes, a!.clef === 'bass' ? 'G2' : 'C4', a!.clef === 'bass' ? 'C4' : 'G5')).toBe(true);
        return a!.clef;
      });
      expect(kinds.sort()).toEqual(['bass', 'mixed-bass', 'mixed-treble', 'treble']);
      // two part on the 3rd note (two first notes the same), one of them meeting again on the last
      const splits = aps.map((q) => {
        const [a, b] = staffNotes(q);
        return { at: partsAt(a!.notes, b!.notes), sameEnd: midiOf(a!.notes.at(-1)!) === midiOf(b!.notes.at(-1)!) };
      });
      expect(splits.filter((s) => s.at >= 2).length).toBeGreaterThanOrEqual(2);
      expect(splits.filter((s) => s.at >= 2 && s.sameEnd).length).toBeGreaterThanOrEqual(1);
      expect(splits.some((s) => s.at === 1)).toBe(true);
    }
  });

  it('PA: a staff never sounded, two sounds of the same start and length; clefs 2–1, the extra alternating by round', () => {
    const extra: Clef[] = [];
    for (const [seed, round] of rounds) {
      const pas = round.filter((q) => q.family === 'PA').map((q) => q.question as Listen);
      for (const q of pas) {
        expect(q.sounds).toHaveLength(2);
        expect(q.written!.map(toScientificPitch)).toEqual(melodyOf(q, q.correctIndex));
        const [a, b] = [0, 1].map((i) => q.sounds[i]!.events.map((e) => midiOfPitchName(e.pitch!)));
        expect(a![0]).toBe(b![0]);
        expect(a).toHaveLength(b!.length);
        expect(a).not.toEqual(b);
        walks(q.written!);
        // same length and force: no accent tells which
        for (const s of q.sounds) for (const e of s.events) expect([e.duration, e.gain]).toEqual([0.57, 0.8]);
      }
      const trebles = pas.filter((q) => q.clefSign === 'treble').length;
      expect([1, 2]).toContain(trebles);
      if (seed < 4) extra.push(trebles === 2 ? 'treble' : 'bass');
    }
    expect(extra[0]).not.toBe(extra[1]);
  });

  it('AR: a written neighbour or the same note; one lower, one equal, one higher; only the reference shown', () => {
    for (const [, round] of rounds) {
      const ars = round.filter((q) => q.family === 'AR').map((q) => q.question as Listen);
      expect(ars.map((q) => q.correctIndex).sort()).toEqual([0, 1, 2]);
      for (const q of ars) {
        const [reference, second] = q.written!;
        expect(q.shown).toBe(1);
        expect(diatonicIndex(second!) - diatonicIndex(reference!)).toBe(q.correctIndex - 1);
        expect(melodyOf(q)).toEqual([reference, second].map((n) => toScientificPitch(n!)));
        expect(q.options.map((o) => o.value)).toEqual(['secondLower', 'equal', 'secondHigher']);
      }
    }
  });

  it('nothing below Sol2: the low sounds wait for the check on phones', () => {
    for (const [, round] of rounds) {
      for (const q of round) {
        for (const s of (q.question as Listen).sounds) {
          for (const e of s.events) expect(midiOfPitchName(e.pitch!)).toBeGreaterThanOrEqual(midiOf(p('G2')));
        }
      }
    }
  });

  it('the answers: right ✓, the other ✗', () => {
    for (const q of drawEvidencedRound('T4.8', 1, 4).map((v) => v.question as Listen)) {
      expect(gradeAnswer(q, { optionIndex: q.correctIndex }).result).toBe('correct');
      expect(gradeAnswer(q, { optionIndex: (q.correctIndex + 1) % q.options.length }).result).toBe('wrong');
    }
  });
});

describe('T4 v2.0 · T4.8: no clue and enough variety (decision 5 of 18/12)', () => {
  type Listen = Extract<TrailQuestion, { kind: 'listen' }>;
  const all = Array.from({ length: 400 }, (_, seed) => drawEvidencedRound('T4.8', 1, seed, seed % 4)).flat();
  const of = (id: string) => all.filter((q) => q.family === id).map((q) => q.question as Listen);
  const heightsOf = (o: Listen['options'][number]) => (o.kind === 'staff' ? o.value.map(midiOf) : []);
  const shape = (m: readonly number[]) =>
    m
      .slice(1)
      .map((x, i) => Math.sign(x - m[i]!))
      .join(',');
  const share = (values: readonly unknown[], value: unknown) =>
    values.filter((v) => v === value).length / values.length;

  it('the right answer is on each place about as often', () => {
    for (const id of ['AP', 'PA']) {
      const places = of(id).map((q) => q.correctIndex);
      expect(share(places, 0)).toBeGreaterThan(0.4);
      expect(share(places, 1)).toBeGreaterThan(0.4);
    }
    const ar = of('AR').map((q) => q.correctIndex);
    for (const place of [0, 1, 2]) expect(share(ar, place)).toBeCloseTo(1 / 3, 1);
  });

  it('the right melody and the other one are drawn alike: no length, start, top or bottom tells them apart', () => {
    const aps = of('AP');
    const right = aps.map((q) => heightsOf(q.options[q.correctIndex]!));
    const other = aps.map((q) => heightsOf(q.options[1 - q.correctIndex]!));
    const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    // the right one is not higher, lower or more moving than the other, on average
    expect(Math.abs(mean(right.map((m) => mean(m))) - mean(other.map((m) => mean(m))))).toBeLessThan(0.5);
    const moves = (m: readonly number[]) => new Set(m).size;
    expect(Math.abs(mean(right.map(moves)) - mean(other.map(moves)))).toBeLessThan(0.2);
    // which one goes up first is not a clue either
    const upFirst = (m: readonly number[]) => (m.find((x) => x !== m[0]) ?? m[0]!) > m[0]!;
    expect(Math.abs(share(right.map(upFirst), true) - share(other.map(upFirst), true))).toBeLessThan(0.1);
  });

  it('many contours, both directions where the melodies part, and the parting on the 2nd and on the 3rd note', () => {
    const melodies = [
      ...of('AP').map((q) => heightsOf(q.options[q.correctIndex]!)),
      ...of('PA').map((q) => q.written!.map(midiOf)),
    ];
    expect(new Set(melodies.map(shape)).size).toBeGreaterThanOrEqual(20);
    const partings = of('AP').map((q) => {
      const [a, b] = q.options.map(heightsOf);
      const at = a!.findIndex((m, i) => m !== b![i]);
      return { at, way: Math.sign(a![at]! - a![at - 1]!) };
    });
    expect(new Set(partings.map((p) => p.at))).toEqual(new Set([1, 2]));
    expect(new Set(partings.map((p) => p.way))).toEqual(new Set([-1, 0, 1]));
  });

  it('nothing but the notes differs between the sounds: same instrument, length and force', () => {
    for (const q of all.map((v) => v.question as Listen)) {
      for (const s of q.sounds) {
        for (const e of s.events) expect([e.instrument, e.gain]).toEqual(['piano', 0.8]);
      }
      if (q.prompt !== 'secondToWritten') {
        const lengths = q.sounds.map((s) => s.events.length);
        expect(new Set(lengths).size).toBe(1);
      }
    }
  });
});

describe('T4 v2.0 · T4.9 Revisão', () => {
  const COVERAGE = {
    1: {
      'T4-O01': 1,
      'T4-O02': 1,
      'T4-O03': 1,
      'T4-O04': 1,
      'T4-O05': 1,
      'T4-O07': 1,
      'T4-O08': 1,
      'T4-O10': 1,
      'T4-O12': 2,
    },
    2: {
      'T4-O01': 1,
      'T4-O03': 1,
      'T4-O04': 1,
      'T4-O05': 1,
      'T4-O06': 1,
      'T4-O07': 1,
      'T4-O09': 1,
      'T4-O11': 1,
      'T4-O12': 2,
    },
  } as const;
  /** Part of each objective, for the R13/R14 coverage by part. */
  const PART: Record<string, string> = {
    'T4-O01': 'T4.1',
    'T4-O02': 'T4.2',
    'T4-O03': 'T4.2',
    'T4-O04': 'T4.3',
    'T4-O05': 'T4.4',
    'T4-O06': 'T4.5',
    'T4-O07': 'T4.5',
    'T4-O08': 'T4.6',
    'T4-O09': 'T4.6',
    'T4-O10': 'T4.7',
    'T4-O11': 'T4.7',
    'T4-O12': 'T4.8',
  };
  /** What each family evidences, the same as in its own part (table of 18/12). */
  const EVIDENCE: Record<string, readonly string[]> = {
    CLV: ['C08'],
    NOM: ['C08', 'C06'],
    'SEQ-N': ['C08', 'C06'],
    SUP: ['C08'],
    EQ: ['C07', 'C08'],
    KP: ['C09', 'C07'],
    LOC: ['C08', 'C07'],
    AP: ['C08', 'C02'],
    PA: ['C08', 'C02'],
    AR: ['C01'],
    REF: ['C08', 'C06'],
    ERR: ['C08', 'C06'],
    'PAR-N': ['C08', 'C06'],
    TRA: ['C09', 'C08', 'C07'],
    SEQ: ['C08', 'C07', 'C02'],
  };

  it('each objective lists the competencies its level has', () => {
    for (const [part, levels] of [
      ['T4.1', 1],
      ['T4.2', 2],
      ['T4.3', 1],
      ['T4.4', 1],
      ['T4.5', 2],
      ['T4.6', 2],
      ['T4.7', 2],
      ['T4.8', 1],
    ] as const) {
      for (let level = 1; level <= levels; level++) {
        const q = drawEvidencedRound(part, level, 1)[0]!;
        expect(T4_OBJECTIVE_COMPETENCIES[q.objective]).toEqual(q.objectiveCompetencies);
      }
    }
  });

  it.each([1, 2] as const)(
    'level %i: the coverage of the sheet; each question keeps the review, its origin, its competencies and modality',
    (level) => {
      const objective = level === 1 ? 'T4-O13' : 'T4-O14';
      const coverage = { 1: [1, 2, 1, 1, 1, 1, 1, 2], 2: [1, 1, 1, 1, 2, 1, 1, 2] }[level];
      for (let seed = 0; seed < 300; seed++) {
        const round = drawEvidencedRound('T4.9', level, seed, seed % 3);
        expect(round).toHaveLength(10);
        const byOrigin: Record<string, number> = {};
        for (const q of round) byOrigin[q.origin!] = (byOrigin[q.origin!] ?? 0) + 1;
        expect(byOrigin).toEqual(COVERAGE[level]);
        const byPart = ['T4.1', 'T4.2', 'T4.3', 'T4.4', 'T4.5', 'T4.6', 'T4.7', 'T4.8'].map(
          (part) => round.filter((q) => PART[q.origin!] === part).length,
        );
        expect(byPart).toEqual(coverage);
        for (const q of round) {
          expect(q.objective).toBe(objective);
          expect(q.objectiveCompetencies).toEqual(T4_OBJECTIVE_COMPETENCIES[q.origin!]);
          expect(q.competencies).toEqual(EVIDENCE[q.family]);
          expect(q.modality).toBe(['AP', 'PA', 'AR'].includes(q.family) ? 'auditory' : 'visual');
          // no stems in T4 2.0
          expect(q.question.kind).not.toBe('stemSpot' as string);
          // O13 names the sequence; O14 plays it on the keys
          if (q.family === 'SEQ-N') expect(q.question.kind).toBe('sequence');
          if (q.family === 'SEQ') expect(q.question.kind).toBe('keySequence');
          const right = rightAnswer(q.question);
          expect(answerFits(q.question, right)).toBe(true);
          expect(gradeAnswer(q.question, right).result).toBe('correct');
        }
      }
    },
  );

  it('the ledger-line questions come from both sides over the rounds', () => {
    const sides = new Set<string>();
    for (let seed = 0; seed < 60; seed++) {
      for (const level of [1, 2]) {
        for (const q of drawEvidencedRound('T4.9', level, seed).filter((v) => v.family === 'SUP')) {
          const note = (q.question as StaffTextQuestion).notes[0]!;
          sides.add(staffPosition(note, (q.question as StaffTextQuestion).clefSign ?? 'treble').region);
        }
      }
    }
    expect(sides).toEqual(new Set(['above', 'below']));
  });
});
