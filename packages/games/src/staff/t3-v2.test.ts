import { readFileSync } from 'node:fs';
import { type PitchedNote, diatonicIndex, midiOf, noteAtStep, staffPosition, toScientificPitch } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
  type FindQuestion,
  type ListenQuestion,
  type KeySequenceQuestion,
  type PlaceQuestion,
  type SequenceQuestion,
  type StaffQuestion,
  type StaffTextQuestion,
  type TrailQuestion,
  type V2Question,
  answerFits,
  drawTrailRoundV2,
  gradeAnswer,
  longestFamilyRun,
  stepsOfMovement,
} from '../index';
import {
  ALL_12,
  AROUND_SOL,
  INSIDE,
  REFERENCES,
  T36_N1,
  T34_N1,
  T35_N1,
  T3_OBJECTIVE_COMPETENCIES,
  T3_POSSIBLE_COMPETENCIES,
  T3_V2,
} from './t3-v2';

const SEEDS = 400;
const sci = toScientificPitch;
const index = (n: PitchedNote) => diatonicIndex(n);
const inPool = (n: PitchedNote, pool: readonly PitchedNote[]) => pool.map(sci).includes(sci(n));

/* eslint-disable @typescript-eslint/no-explicit-any -- the sheet's YAML */
const YAML = parse(
  readFileSync(
    new URL('../../../../docs/trilha/T3-pauta-e-clave-de-sol/revisao-v2.0/CONFIGURACAO.yaml', import.meta.url),
    'utf8',
  ),
) as any;
const SHEET_RECIPES: Record<string, Record<string, number>> = Object.fromEntries(
  (YAML.objectives as any[]).map((o) => [o.id, o.recipe]),
);
const SHEET_FAMILIES: Record<string, { competencies: string[]; game: string }> = YAML.families;
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Every round of a level for many seeds and the first 4 rounds of a student. */
function rounds(substage: string, level: number): V2Question[][] {
  return Array.from({ length: SEEDS }, (_, i) => drawTrailRoundV2(substage, level, i + 1, (i + 1) % 4));
}
const of = (questions: readonly V2Question[], family: string) =>
  questions.filter((q) => q.family === family).map((q) => q.question as StaffTextQuestion);

function rightAnswer(q: TrailQuestion) {
  if ('correctIndex' in q) return { optionIndex: q.correctIndex };
  if (q.kind === 'place') return { step: q.targets[0]! };
  if (q.kind === 'sequence') return { names: [...q.answer] };
  if (q.kind === 'find' || q.kind === 'keySequence') return { keys: [...q.targets] };
  throw new Error(`no right answer for ${q.kind}`);
}

/** Each place of the right answer floor or ceil of n/k within each family (sheet §7: per set of options). */
function expectBalanced(questions: readonly V2Question[]) {
  const byFamily = new Map<string, TrailQuestion[]>();
  for (const q of questions) byFamily.set(q.family, [...(byFamily.get(q.family) ?? []), q.question]);
  for (const [family, qs] of byFamily) {
    const places = qs.flatMap((q) => ('correctIndex' in q ? [q.correctIndex] : []));
    if (!('options' in qs[0]!)) continue;
    const k = (qs[0] as { options: readonly unknown[] }).options.length;
    for (let p = 0; p < k; p++) {
      const used = places.filter((x) => x === p).length;
      expect(used, `${family} place ${p}`).toBeGreaterThanOrEqual(Math.floor(places.length / k));
      expect(used, `${family} place ${p}`).toBeLessThanOrEqual(Math.ceil(places.length / k));
    }
  }
}

/** "LS" in a part; "O01.LS" in the review (its origin and its family, as the YAML writes it). */
const recipeKey = (family: string, origin?: string) => (origin ? `${origin.replace('T3-', '')}.${family}` : family);
const AUDITORY = ['AM', 'AF', 'AX', 'AR'];

/** Recipe of the sheet, answers that grade ✓, balance, at most 3 of a family in a row, the objective. */
function expectLevel(substage: string, level: number, objective: string) {
  for (const questions of rounds(substage, level)) {
    expect(questions).toHaveLength(10);
    const counts: Record<string, number> = {};
    for (const q of questions) {
      const key = recipeKey(q.family, q.origin);
      counts[key] = (counts[key] ?? 0) + 1;
    }
    expect(counts).toEqual(SHEET_RECIPES[objective]);
    expect(longestFamilyRun(questions.map((q) => ({ id: q.family })))).toBeLessThanOrEqual(3);
    for (const q of questions) {
      expect(q.objective).toBe(objective);
      expect(q.modality).toBe(AUDITORY.includes(q.family) ? 'auditory' : 'visual');
      const answer = rightAnswer(q.question);
      expect(answerFits(q.question, answer)).toBe(true);
      expect(gradeAnswer(q.question, answer).result).toBe('correct');
    }
    expectBalanced(questions);
  }
}

describe('T3 v2.0 · the sheet as data', () => {
  it('each family allows what the YAML allows, and plays the game of the sheet', () => {
    for (const [id, possible] of Object.entries(T3_POSSIBLE_COMPETENCIES)) {
      expect(possible, id).toEqual(SHEET_FAMILIES[id]!.competencies);
    }
  });

  it('every level built has the objective and the recipe of the YAML, in its part', () => {
    for (const [part, levels] of Object.entries(T3_V2)) {
      const objectives = (YAML.substages as { id: string; objectives: string[] }[]).find((s) => s.id === part)!;
      levels.forEach((spec, i) => {
        expect(spec.objective).toBe(objectives.objectives[i]);
        const recipe: Record<string, number> = {};
        for (const line of spec.recipe) recipe[recipeKey(line.id, line.origin)] = line.count;
        expect(recipe).toEqual(SHEET_RECIPES[spec.objective]);
        // the review keeps the competencies of each question's origin
        if (part === 'T3.8') expect(spec.objectiveCompetencies).toEqual([]);
        else expect(spec.objectiveCompetencies).toEqual(T3_OBJECTIVE_COMPETENCIES[spec.objective]);
      });
    }
  });
});

describe('T3 v2.0 · competencies recorded by each question (table approved 18/12)', () => {
  const TABLE: Record<string, Record<string, string[]>> = {
    'T3-O01': { LS: ['C08'], LI: ['C08'], PS: ['C08'] },
    'T3-O02': { ES: ['C08'], LM: ['C08'], PS: ['C08'] },
    'T3-O03': { CP: ['C08', 'C01'], CT: ['C08', 'C01'], DR: ['C08', 'C02'] },
    'T3-O04': { CI: ['C08', 'C01'], CT: ['C08', 'C01'], TR: ['C08', 'C02'] },
    'T3-O05': { NM: ['C08', 'C06'], SG: ['C08'], VZ: ['C08', 'C06'] },
    'T3-O06': { NM: ['C08', 'C06'], SP: ['C08', 'C06'], PN: ['C09'] },
    'T3-O07': { NM: ['C08', 'C06'], SN: ['C08', 'C06'], PN: ['C09'] },
    'T3-O08': { NM: ['C08', 'C06'], CP: ['C08', 'C01'], PN: ['C09'] },
    'T3-O09': { NM: ['C08', 'C06'], RG: ['C08', 'C07'], PN: ['C09'] },
    'T3-O10': { TK: ['C08', 'C07'], TG: ['C08', 'C07'], TA: ['C08', 'C07'] },
    'T3-O11': { TK: ['C08', 'C07'], TC: ['C08', 'C07'], KP: ['C09', 'C07'] },
    'T3-O12': { TK: ['C08', 'C07'], TC: ['C08', 'C07'], SK: ['C08', 'C07', 'C02'] },
    'T3-O13': { AM: ['C08', 'C02'], AF: ['C08', 'C02'] },
    'T3-O14': { AX: ['C08', 'C02'], AR: ['C08', 'C01'] },
  };
  it.each([
    ['T3.1', 1, 'T3-O01', true],
    ['T3.1', 2, 'T3-O02', true],
    ['T3.2', 1, 'T3-O03', true],
    ['T3.2', 2, 'T3-O04', true],
    ['T3.3', 1, 'T3-O05', false],
    ['T3.4', 1, 'T3-O06', false],
    ['T3.4', 2, 'T3-O07', false],
    ['T3.5', 1, 'T3-O08', false],
    ['T3.5', 2, 'T3-O09', false],
    ['T3.6', 1, 'T3-O10', false],
    ['T3.6', 2, 'T3-O11', false],
    ['T3.6', 3, 'T3-O12', false],
    ['T3.7', 1, 'T3-O13', false],
    ['T3.7', 2, 'T3-O14', false],
  ] as const)('%s level %i (%s): the table, inside what the sheet allows; preparatory: %s', (part, level, o, prep) => {
    for (const questions of rounds(part, level).slice(0, 50)) {
      for (const q of questions) {
        expect(q.competencies).toEqual(TABLE[o]![q.family]);
        for (const c of q.competencies) expect(SHEET_FAMILIES[q.family]!.competencies).toContain(c);
        expect(q.preparatory).toBe(prep);
      }
    }
  });
});

describe('T3 v2.0 · T3.1 Linhas e espaços (O01, O02)', () => {
  it('O01: LS 4, LI 4, PS 2 of the YAML; answers right, balanced', () => expectLevel('T3.1', 1, 'T3-O01'));
  it('O02: ES 4, LM 4, PS 2', () => expectLevel('T3.1', 2, 'T3-O02'));

  it('no clef and nothing sounds; every note inside the staff', () => {
    for (const level of [1, 2]) {
      for (const questions of rounds('T3.1', level)) {
        for (const q of questions.map((x) => x.question as StaffTextQuestion)) {
          expect(q.clef).toBe(false);
          expect(q.silent).toBe(true);
          for (const n of q.notes) expect(inPool(n, INSIDE)).toBe(true);
        }
      }
    }
  });

  it('LS: 2 lines and 2 spaces a round; LI: 4 different lines, the right one among them', () => {
    for (const questions of rounds('T3.1', 1)) {
      const ls = of(questions, 'LS');
      expect(ls.filter((q) => q.options[q.correctIndex] === 'line')).toHaveLength(2);
      for (const q of of(questions, 'LI')) {
        expect(new Set(q.options).size).toBe(4);
        expect(q.options.every((o) => o.startsWith('line'))).toBe(true);
        expect(q.options[q.correctIndex]).toBe(`line${staffPosition(q.notes[0]!).number}`);
        expect([...q.options].sort()).toEqual(q.options);
      }
      // PS of O01 asks for a line; the other note is in another place
      for (const q of of(questions, 'PS')) {
        expect(q.place?.startsWith('line')).toBe(true);
        expect(index(q.notes[0]!)).not.toBe(index(q.notes[1]!));
        const right = q.notes[q.correctIndex]!;
        expect(`${staffPosition(right).kind}${staffPosition(right).number}`).toBe(q.place);
      }
    }
  });

  it('ES: the 4 spaces; LM: 4 different places with lines and spaces, from the bottom', () => {
    const lmRights = new Set<string>();
    for (const questions of rounds('T3.1', 2)) {
      for (const q of of(questions, 'ES')) {
        expect(q.options).toEqual(['space1', 'space2', 'space3', 'space4']);
        expect(q.options[q.correctIndex]).toBe(`space${staffPosition(q.notes[0]!).number}`);
      }
      for (const q of of(questions, 'LM')) {
        expect(new Set(q.options).size).toBe(4);
        expect(q.options.some((o) => o.startsWith('line'))).toBe(true);
        expect(q.options.some((o) => o.startsWith('space'))).toBe(true);
        const p = staffPosition(q.notes[0]!);
        expect(q.options[q.correctIndex]).toBe(`${p.kind}${p.number}`);
        lmRights.add(q.options[q.correctIndex]!);
      }
    }
    // every place of the staff is asked
    expect(lmRights.size).toBe(9);
  });
});

describe('T3 v2.0 · T3.2 Mais agudo na pauta (O03, O04)', () => {
  it('O03: CP 4, CT 3, DR 3', () => expectLevel('T3.2', 1, 'T3-O03'));
  it('O04: CI 4, TR 3, CT 3', () => expectLevel('T3.2', 2, 'T3-O04'));

  it('treble clef and sound after the answer; no name asked', () => {
    for (const level of [1, 2]) {
      for (const questions of rounds('T3.2', level)) {
        for (const q of questions.map((x) => x.question as StaffTextQuestion)) {
          expect(q.clef).toBe(true);
          expect(q.silent).toBeUndefined();
          expect(q.letter).toBeUndefined();
          expect(q.clefSign).toBeUndefined();
          for (const n of q.notes) expect(inPool(n, INSIDE)).toBe(true);
        }
      }
    }
  });

  it('O03: pairs 4 places apart or more; CP mixes its three questions; the right answers agree with the notes', () => {
    const asks = new Set<string>();
    for (const questions of rounds('T3.2', 1)) {
      for (const q of questions.map((x) => x.question as StaffTextQuestion)) {
        const [a, b] = q.notes as [PitchedNote, PitchedNote];
        expect(Math.abs(index(b) - index(a))).toBeGreaterThanOrEqual(4);
        const right = q.options[q.correctIndex];
        if (q.ask === 'higher') expect(q.notes[right === 'note1' ? 0 : 1]).toBe(index(a) > index(b) ? a : b);
        if (q.ask === 'lower') expect(q.notes[right === 'note1' ? 0 : 1]).toBe(index(a) < index(b) ? a : b);
        if (q.ask === 'compare') expect(right).toBe(index(b) > index(a) ? 'higher' : 'lower');
        if (q.ask === 'direction') expect(right).toBe(index(b) > index(a) ? 'ascending' : 'descending');
        if (q.ask === 'keyOrder') expect(right).toBe(index(a) < index(b) ? 'note1Left' : 'note1Right');
        asks.add(q.ask);
      }
      // a pair at most once a round
      const pairs = questions.map((x) => (x.question as StaffTextQuestion).notes.map(sci).sort().join('-'));
      expect(new Set(pairs).size).toBe(10);
    }
    expect([...asks].sort()).toEqual(['compare', 'direction', 'higher', 'keyOrder', 'lower']);
  });

  it('CT: the same keyboard in both options, with the keys of the two notes, low first', () => {
    for (const level of [1, 2]) {
      for (const questions of rounds('T3.2', level)) {
        for (const q of of(questions, 'CT')) {
          expect(q.options).toEqual(['note1Left', 'note1Right']);
          const [low, high] = [...q.notes].sort((x, y) => index(x) - index(y));
          expect(q.keyboard?.lit).toEqual([midiOf(low!), midiOf(high!)]);
          expect(q.keyboard?.first).toEqual(expect.objectContaining({ octave: 4 }));
          expect(q.keyboard?.whiteKeys).toBe(12);
        }
      }
    }
  });

  it('O04: CI neighbours or equal ("Igual" only for equal notes), equal in every round; CT neighbours', () => {
    for (const questions of rounds('T3.2', 2)) {
      const ci = of(questions, 'CI');
      for (const q of ci) {
        const move = index(q.notes[1]!) - index(q.notes[0]!);
        expect(q.options).toEqual(['lower', 'same', 'higher']);
        expect(q.correctIndex).toBe(move + 1);
      }
      expect(ci.some((q) => q.options[q.correctIndex] === 'same')).toBe(true);
      for (const q of of(questions, 'CT')) expect(Math.abs(index(q.notes[1]!) - index(q.notes[0]!))).toBe(1);
    }
  });

  it('TR: 3 or 4 notes, neighbours or repeated, 4 different movements, the right one as the notes move', () => {
    const lengths = new Set<number>();
    let repeats = 0;
    let tooFar = 0;
    for (const questions of rounds('T3.2', 2)) {
      for (const q of of(questions, 'TR')) {
        expect(q.ask).toBe('movement');
        lengths.add(q.notes.length);
        const moves = q.notes.slice(1).map((n, i) => index(n) - index(q.notes[i]!));
        expect(moves.every((m) => Math.abs(m) <= 1)).toBe(true);
        expect(moves.some((m) => m !== 0)).toBe(true);
        if (moves.includes(0)) repeats++;
        expect(new Set(q.options).size).toBe(4);
        expect(stepsOfMovement(q.options[q.correctIndex]!)).toEqual(moves);
        for (const o of q.options) expect(stepsOfMovement(o)).toHaveLength(q.notes.length - 1);
        // at least one distractor differs from the answer in one move only
        const right = stepsOfMovement(q.options[q.correctIndex]!);
        const apart = (o: string) => stepsOfMovement(o).filter((m, i) => m !== right[i]).length;
        expect(q.options.filter((_, i) => i !== q.correctIndex).some((o) => apart(o) === 1)).toBe(true);
        tooFar += q.options.filter((o) => apart(o) >= 2).length > 0 ? 1 : 0;
      }
    }
    expect([...lengths].sort()).toEqual([3, 4]);
    expect(repeats).toBeGreaterThan(0);
    // not every distractor is near: some differ in more moves
    expect(tooFar).toBeGreaterThan(0);
  });
});

describe('T3 v2.0 · T3.3 A clave de sol (O05)', () => {
  it('NM 4, SG 3, VZ 3', () => expectLevel('T3.3', 1, 'T3-O05'));

  it('Fá4 to Si4 only; NM and VZ always offer Fá, Sol, Lá, Si; SG picks Sol4 out of two notes', () => {
    for (const questions of rounds('T3.3', 1)) {
      for (const { family, question } of questions) {
        if (family === 'SG') {
          const q = question as StaffTextQuestion;
          if (q.ask === 'clefLine') {
            expect(q.notes).toHaveLength(0);
            expect(q.options[q.correctIndex]).toBe('line2');
            expect(new Set(q.options).size).toBe(2);
            expect(q.options.every((o) => /^line[1-5]$/.test(o))).toBe(true);
            continue;
          }
          expect(q.ask).toBe('whichNote');
          expect(q.letter).toBe('G');
          expect(sci(q.notes[q.correctIndex]!)).toBe('G4');
          for (const n of q.notes) expect(inPool(n, AROUND_SOL)).toBe(true);
          continue;
        }
        const q = question as StaffQuestion;
        expect(q.options).toEqual(['F', 'G', 'A', 'B']);
        expect(inPool(q.note, AROUND_SOL)).toBe(true);
        if (family === 'NM') expect(q.note.note.letter).toBe(q.options[q.correctIndex]);
        if (family === 'VZ') {
          const step = q.neighbour === 'above' ? 1 : -1;
          const right = AROUND_SOL.find((n) => index(n) === index(q.note) + step)!;
          expect(right.note.letter).toBe(q.options[q.correctIndex]);
        }
      }
    }
  });
});

describe('T3 v2.0 · SG asks both ways, the extra one alternating by round', () => {
  it('3 SG a round: 2 of one way and 1 of the other, the way with 2 changing with the round', () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      for (const round of [0, 1]) {
        const ways = drawTrailRoundV2('T3.3', 1, seed, round)
          .filter((q) => q.family === 'SG')
          .map((q) => (q.question as StaffTextQuestion).ask);
        const lines = ways.filter((w) => w === 'clefLine').length;
        expect(lines).toBe(round === 0 ? 1 : 2);
      }
    }
  });
});

describe('T3 v2.0 · T3.4 As notas da pauta (O06, O07)', () => {
  it('O06: NM 6, SP 2, PN 2', () => expectLevel('T3.4', 1, 'T3-O06'));
  it('O07: NM 6, SN 2, PN 2', () => expectLevel('T3.4', 2, 'T3-O07'));

  it('NM: the note in the reach, 4 different names in scale order (never two Dó)', () => {
    let consecutive = 0;
    let total = 0;
    for (const [level, pool] of [
      [1, T34_N1],
      [2, INSIDE],
    ] as const) {
      for (const questions of rounds('T3.4', level)) {
        for (const q of questions.filter((x) => x.family === 'NM').map((x) => x.question as StaffQuestion)) {
          expect(inPool(q.note, pool)).toBe(true);
          expect(new Set(q.options).size).toBe(4);
          expect(q.options[q.correctIndex]).toBe(q.note.note.letter);
          // a neighbour of the right name and one farther, in the order of the scale going round
          const at = (l: string) => 'CDEFGAB'.indexOf(l);
          const apart = (l: string) =>
            Math.min(Math.abs(at(l) - at(q.note.note.letter)), 7 - Math.abs(at(l) - at(q.note.note.letter)));
          const others = q.options.filter((_, i) => i !== q.correctIndex);
          expect(others.some((l) => apart(l) === 1)).toBe(true);
          expect(others.some((l) => apart(l) > 1)).toBe(true);
          const turns = q.options.filter((l, i) => at(q.options[(i + 1) % 4]!) < at(l)).length;
          expect(turns).toBe(1);
          if (q.options.every((l, i) => i === 0 || (at(l) - at(q.options[i - 1]!) + 7) % 7 === 1)) consecutive++;
          total++;
        }
      }
    }
    // not always 4 names in a row
    expect(consecutive).toBeLessThan(total / 3);
  });

  it('SP: two notes with different names, the one asked is the only one with its name', () => {
    for (const questions of rounds('T3.4', 1)) {
      for (const q of of(questions, 'SP')) {
        expect(q.ask).toBe('whichNote');
        expect(q.notes.filter((n) => n.note.letter === q.letter)).toHaveLength(1);
        expect(q.notes[q.correctIndex]!.note.letter).toBe(q.letter);
        for (const n of q.notes) expect(inPool(n, T34_N1)).toBe(true);
      }
    }
  });

  it('SN: 3–4 notes inside the staff, the 7 names as a bank used again, one melody repeating a note', () => {
    const lengths = new Set<number>();
    const leaps = new Set<number>();
    const contours = new Set<string>();
    for (const questions of rounds('T3.4', 2)) {
      const sn = questions.filter((x) => x.family === 'SN').map((x) => x.question as SequenceQuestion);
      for (const q of sn) {
        expect([3, 4]).toContain(q.notes.length);
        expect(q.cards).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
        expect(q.reusableCards).toBe(true);
        expect(q.partialFromOne).toBe(true);
        expect(q.answer).toEqual(q.notes.map((n) => n.note.letter));
        q.notes.forEach((n, i) => {
          expect(inPool(n, INSIDE)).toBe(true);
          if (i > 0) expect(Math.abs(index(n) - index(q.notes[i - 1]!))).toBeLessThanOrEqual(2);
        });
        // a name used twice is a right answer: the cards are not used up
        expect(answerFits(q, { names: [...q.answer] })).toBe(true);
      }
      const repeating = sn.filter((q) => q.notes.some((n, i) => i > 0 && index(n) === index(q.notes[i - 1]!)));
      expect(repeating).toHaveLength(1);
      for (const q of sn) {
        lengths.add(q.notes.length);
        contours.add(
          q.notes
            .slice(1)
            .map((n, i) => Math.sign(index(n) - index(q.notes[i]!)))
            .join(),
        );
        for (const [i, n] of q.notes.slice(1).entries()) leaps.add(Math.abs(index(n) - index(q.notes[i]!)));
      }
    }
    // 3 and 4 notes, repeated notes, neighbours and thirds, many contours
    expect([...lengths].sort()).toEqual([3, 4]);
    expect([...leaps].sort()).toEqual([0, 1, 2]);
    expect(contours.size).toBeGreaterThan(20);
  });
});

/** Shared checks of Ponha na pauta: the reach, the start, the right places. */
function expectPlace(q: PlaceQuestion, pool: readonly PitchedNote[]) {
  const steps = pool.map((n) => staffPosition(n).step);
  expect(q.clefSign).toBeUndefined();
  expect([q.minStep, q.maxStep]).toEqual([steps[0], steps.at(-1)]);
  expect(steps).toContain(q.start);
  expect(q.targets).not.toContain(q.start);
  expect(q.prompt.type).toBe('note');
  const { prompt } = q;
  if (prompt.type !== 'note') return;
  const named = steps.filter((s) => noteAtStep(s, 'treble').note.letter === prompt.letter);
  if (prompt.register === 'middleC') expect(q.targets).toEqual([-2]);
  else if (prompt.register === 'lower') expect(q.targets).toEqual([named[0]]);
  else if (prompt.register === 'higher') expect(q.targets).toEqual([named.at(-1)]);
  // a name alone: every place with that name
  else expect(q.targets).toEqual(named);
}

/**
 * The places each level's PN asks for: O06 all 7; O07 Mi and Fá (twice on the staff); O08 Dó4 to
 * Sol4; O09 the names the staff has twice and the Dó central (Lá4 and Si4 only once: no PN).
 */
const TARGET_STEPS: Record<string, number[]> = {
  'T3.4.1': [0, 1, 2, 3, 4, 5, 6],
  'T3.4.2': [0, 1, 7, 8],
  'T3.5.1': [-2, -1, 0, 1, 2],
  'T3.5.2': [-2, -1, 0, 1, 2, 5, 6, 7, 8, 9],
};

describe('T3 v2.0 · Ponha na pauta (O06–O09)', () => {
  it.each([
    ['T3.4', 1, T34_N1, 0, ['name', 'name']],
    ['T3.4', 2, INSIDE, 0, ['name', 'register']],
    ['T3.5', 1, T35_N1, -2, ['middleC', 'name', 'name']],
    ['T3.5', 2, ALL_12, -2, ['middleC', 'name', 'register']],
  ] as const)('%s level %i: the reach, a start never right, and the ways of asking', (part, level, pool, low, ways) => {
    const from = new Set<string>();
    const targetSteps = new Set<number>();
    let several = 0;
    for (const questions of rounds(part, level)) {
      const pns = questions.filter((x) => x.family === 'PN').map((x) => x.question as PlaceQuestion);
      for (const q of pns) {
        expectPlace(q, pool);
        // only the Dó central needs a ledger line
        expect(q.minStep).toBe(low);
        from.add(q.start > q.targets[0]! ? 'above' : 'below');
        for (const step of q.targets) targetSteps.add(step);
        if (q.targets.length > 1) several++;
      }
      const asked = pns.map((q) => (q.prompt.type === 'note' ? (q.prompt.register ?? 'name') : '')).sort();
      expect(asked.map((a) => (a === 'lower' || a === 'higher' ? 'register' : a)).sort()).toEqual([...ways].sort());
    }
    expect([...from].sort()).toEqual(['above', 'below']);
    // every place the level may ask for comes up over the rounds
    expect([...targetSteps].sort((a, b) => a - b)).toEqual(TARGET_STEPS[`${part}.${level}`]);
    // a name alone that the staff has twice: both places are right
    if (part === 'T3.4' && level === 2) expect(several).toBe(SEEDS);
    if (part === 'T3.5' && level === 2) expect(several).toBe(SEEDS);
  });

  it('the name in another octave is ~ (it does not count), another name ✗', () => {
    for (const questions of rounds('T3.5', 2).slice(0, 100)) {
      for (const q of questions.filter((x) => x.family === 'PN').map((x) => x.question as PlaceQuestion)) {
        const { prompt } = q;
        if (q.targets.length > 1 || prompt.type !== 'note') continue;
        const other = Array.from({ length: q.maxStep - q.minStep + 1 }, (_, i) => q.minStep + i).find(
          (s) => !q.targets.includes(s) && noteAtStep(s, 'treble').note.letter === prompt.letter,
        );
        if (other !== undefined) expect(gradeAnswer(q, { step: other }).result).toBe('partial');
        const wrong = q.targets[0]! + 1 <= q.maxStep ? q.targets[0]! + 1 : q.targets[0]! - 1;
        expect(gradeAnswer(q, { step: wrong }).result).toBe('wrong');
      }
    }
  });
});

describe('T3 v2.0 · T3.5 Dó central (O08, O09)', () => {
  it('O08: NM 5, CP 2, PN 3', () => expectLevel('T3.5', 1, 'T3-O08'));
  it('O09: NM 5, RG 2, PN 3', () => expectLevel('T3.5', 2, 'T3-O09'));

  it('O08: names of Dó4–Sol4; CP inside it, neighbours too (no distance of O03)', () => {
    let neighbours = 0;
    for (const questions of rounds('T3.5', 1)) {
      for (const q of questions.filter((x) => x.family === 'NM').map((x) => x.question as StaffQuestion)) {
        expect(inPool(q.note, T35_N1)).toBe(true);
      }
      for (const q of of(questions, 'CP')) {
        for (const n of q.notes) expect(inPool(n, T35_N1)).toBe(true);
        if (Math.abs(index(q.notes[1]!) - index(q.notes[0]!)) === 1) neighbours++;
      }
    }
    expect(neighbours).toBeGreaterThan(0);
  });

  it('O09: RG two notes of one name an octave apart, the one asked by its register; both registers asked', () => {
    const registers = new Set<string>();
    for (const questions of rounds('T3.5', 2)) {
      for (const q of of(questions, 'RG')) {
        expect(q.ask).toBe('whichRegister');
        const [a, b] = q.notes as [PitchedNote, PitchedNote];
        expect(a.note.letter).toBe(q.letter);
        expect(b.note.letter).toBe(q.letter);
        expect(Math.abs(index(a) - index(b))).toBe(7);
        const right = q.notes[q.correctIndex]!;
        const other = q.notes[1 - q.correctIndex]!;
        expect(q.register === 'higher' ? index(right) > index(other) : index(right) < index(other)).toBe(true);
        for (const n of q.notes) expect(inPool(n, ALL_12)).toBe(true);
        registers.add(q.register!);
      }
    }
    expect([...registers].sort()).toEqual(['higher', 'lower']);
  });
});

describe('T3 v2.0 · T3.6 Leia e toque (O10–O12)', () => {
  it('O10: TK 6, TG 2, TA 2', () => expectLevel('T3.6', 1, 'T3-O10'));
  it('O11: TK 4, TC 3, KP 3', () => expectLevel('T3.6', 2, 'T3-O11'));
  it('O12: TK 5, TC 2, SK 3', () => expectLevel('T3.6', 3, 'T3-O12'));

  const LEVELS = [
    [1, T36_N1, 8],
    [2, INSIDE, 15],
    [3, ALL_12, 15],
  ] as const;
  const referenceMidis = REFERENCES.map(midiOf);

  it.each(LEVELS)(
    'level %i: the keyboard from the Dó4, a reference never asked for, taps chosen before "Pronto"',
    (level, pool, whiteKeys) => {
      const references = new Set<number>();
      // the reference does not follow the note: one note, more than one reference
      const byNote = new Map<string, Set<number>>();
      for (const questions of rounds('T3.6', level)) {
        for (const { family, question } of questions) {
          const keyboard =
            question.kind === 'place' && question.prompt.type === 'key'
              ? question.prompt.keyboard
              : (question as FindQuestion | KeySequenceQuestion).keyboard;
          expect(sci(keyboard.first)).toBe('C4');
          expect(keyboard.whiteKeys).toBe(whiteKeys);
          expect(keyboard.labels).toBe(false);
          expect(referenceMidis).toContain(keyboard.reference);
          references.add(keyboard.reference!);
          let asked: PitchedNote[];
          if (question.kind === 'find') {
            expect(question).toMatchObject({ taps: 1, confirm: true, octaveIsPartial: true });
            const p = question.prompt;
            asked = p.type === 'staff' ? [p.note] : p.type === 'staffPair' ? [...p.notes] : [];
            expect(asked.length).toBeGreaterThan(0);
          } else if (question.kind === 'keySequence') {
            expect(question.silentTaps).toBe(true);
            asked = [...question.notes];
          } else {
            expect(family).toBe('KP');
            asked = [noteAtStep((question as PlaceQuestion).targets[0]!, 'treble')];
          }
          // the notes asked come from the reach of the level (the extra keys are never asked for)
          for (const n of asked) expect(inPool(n, pool)).toBe(true);
          expect(asked.map(midiOf)).not.toContain(keyboard.reference);
          if (family === 'TK') {
            const key = sci(asked[0]!);
            byNote.set(key, (byNote.get(key) ?? new Set()).add(keyboard.reference!));
          }
        }
      }
      // the Dó central, the Sol of the 2nd line and the Dó of the 3rd space, varied
      expect([...references].sort()).toEqual([...referenceMidis].sort());
      const free = [...byNote.entries()].filter(([note]) => !REFERENCES.map(sci).includes(note));
      for (const [, refs] of free) expect(refs.size).toBeGreaterThan(1);
    },
  );

  it('TK: the exact key ✓, the name in another octave ~, another key or a black key ✗', () => {
    for (const questions of rounds('T3.6', 3).slice(0, 100)) {
      for (const q of questions.filter((x) => x.family === 'TK').map((x) => x.question as FindQuestion)) {
        const [key] = q.targets as [number];
        expect(gradeAnswer(q, { keys: [key] }).result).toBe('correct');
        const octave = key + 12 <= 84 ? key + 12 : key - 12;
        expect(gradeAnswer(q, { keys: [octave] }).result).toBe('partial');
        expect(gradeAnswer(q, { keys: [key + 1 === 65 || key + 1 === 72 ? key - 1 : key + 1] }).result).toBe('wrong');
      }
    }
  });

  it('TG the lower, TA the higher, TC both evenly (the extra alternating); two names, no pair twice', () => {
    for (const [level, family] of [
      [1, 'TG'],
      [1, 'TA'],
      [2, 'TC'],
      [3, 'TC'],
    ] as const) {
      for (const [r, questions] of rounds('T3.6', level).entries()) {
        const qs = questions.filter((x) => x.family === family).map((x) => x.question as FindQuestion);
        const pairs = new Set<string>();
        const ways = { up: 0, down: 0 };
        for (const q of qs) {
          if (q.prompt.type !== 'staffPair') throw new Error('a pair');
          const [a, b] = q.prompt.notes as [PitchedNote, PitchedNote];
          expect(a.note.letter).not.toBe(b.note.letter);
          const [low, high] = index(a) < index(b) ? [a, b] : [b, a];
          expect(q.targets).toEqual([midiOf(q.prompt.direction === 'up' ? high : low)]);
          pairs.add(`${sci(low)}-${sci(high)}`);
          ways[q.prompt.direction]++;
          // the other note of the two is ✗, never ~
          const other = q.prompt.direction === 'up' ? low : high;
          expect(gradeAnswer(q, { keys: [midiOf(other)] }).result).toBe('wrong');
        }
        expect(pairs.size).toBe(qs.length);
        if (family === 'TG') expect(ways).toEqual({ up: 0, down: 2 });
        if (family === 'TA') expect(ways).toEqual({ up: 2, down: 0 });
        if (family === 'TC' && level === 2) {
          // round r of the student: (seed + 1) % 4
          const round = (r + 1) % 4;
          expect(ways.down).toBe(round % 2 === 0 ? 2 : 1);
        }
        if (family === 'TC' && level === 3) expect(ways).toEqual({ up: 1, down: 1 });
      }
    }
  });

  it('KP: the lit key, its exact place in Mi4–Fá5; the start never right, from above and from below', () => {
    const from = new Set<string>();
    const lit = new Set<number>();
    for (const questions of rounds('T3.6', 2)) {
      for (const q of questions.filter((x) => x.family === 'KP').map((x) => x.question as PlaceQuestion)) {
        if (q.prompt.type !== 'key') throw new Error('a key');
        const [key] = q.prompt.keyboard.lit as [number];
        lit.add(key);
        expect(q.targets).toHaveLength(1);
        expect(midiOf(noteAtStep(q.targets[0]!, 'treble'))).toBe(key);
        expect([q.minStep, q.maxStep]).toEqual([0, 8]);
        expect(q.targets).not.toContain(q.start);
        from.add(q.start > q.targets[0]! ? 'above' : 'below');
        // the same name in the other octave is ~
        const other = q.targets[0]! + 7 <= 8 ? q.targets[0]! + 7 : q.targets[0]! - 7;
        if (other >= 0) expect(gradeAnswer(q, { step: other }).result).toBe('partial');
      }
    }
    expect([...from].sort()).toEqual(['above', 'below']);
    expect(lit.size).toBe(9);
  });

  it('SK: 3–4 exact keys of Dó4–Sol5 in order; lengths and repeats 2–1 a round, the extra alternating, not tied', () => {
    const pairings = new Set<string>();
    for (const [r, questions] of rounds('T3.6', 3).entries()) {
      const sk = questions.filter((x) => x.family === 'SK').map((x) => x.question as KeySequenceQuestion);
      expect(sk).toHaveLength(3);
      const round = (r + 1) % 4;
      const lengths = sk.map((q) => q.notes.length);
      const repeating = sk.map((q) => q.notes.some((n, i) => i > 0 && index(n) === index(q.notes[i - 1]!)));
      expect(lengths.filter((l) => l === 3)).toHaveLength(round % 2 === 0 ? 2 : 1);
      expect(repeating.filter(Boolean)).toHaveLength(round % 2 === 0 ? 2 : 1);
      sk.forEach((q, i) => {
        pairings.add(`${lengths[i]}:${repeating[i]}`);
        expect(q.targets).toEqual(q.notes.map(midiOf));
        expect(new Set(q.notes.map((n) => index(n))).size).toBeGreaterThan(1);
        q.notes.forEach((n, j) => {
          if (j > 0) expect(Math.abs(index(n) - index(q.notes[j - 1]!))).toBeLessThanOrEqual(2);
        });
        // a key again, right after itself, is a fit answer; names right in another octave: ~
        expect(answerFits(q, { keys: [...q.targets] })).toBe(true);
        const octave = q.targets.map((k) => (k + 12 <= 84 ? k + 12 : k - 12));
        expect(gradeAnswer(q, { keys: octave }).result).toBe('partial');
      });
    }
    expect([...pairings].sort()).toEqual(['3:false', '3:true', '4:false', '4:true']);
  });
});

describe('T3 v2.0 · T3.7 Ouça na pauta (O13, O14)', () => {
  it('O13: AM 6, AF 4', () => expectLevel('T3.7', 1, 'T3-O13'));
  it('O14: AX 6, AR 4', () => expectLevel('T3.7', 2, 'T3-O14'));

  const melodyOf = (o: ListenQuestion['options'][number]) => (o as { value: readonly PitchedNote[] }).value;
  const movesOf = (m: readonly PitchedNote[]) => m.slice(1).map((n, i) => index(n) - index(m[i]!));
  const listens = (level: 1 | 2, family: string) =>
    rounds('T3.7', level).map((qs) => qs.filter((q) => q.family === family).map((q) => q.question as ListenQuestion));
  /** The sound: piano, every note the same length, force and spacing; its notes in order. */
  function expectEvenSound(q: ListenQuestion, notes: readonly PitchedNote[]) {
    expect(q.sounds).toHaveLength(1);
    const { events } = q.sounds[0]!;
    expect(events.map((e) => e.pitch)).toEqual(notes.map(sci));
    events.forEach((e, i) => {
      expect(e).toMatchObject({ instrument: 'piano', duration: events[0]!.duration, gain: events[0]!.gain });
      expect(e.at).toBeCloseTo(i * (events[1]?.at ?? 0));
    });
    expect(q).toMatchObject({ mustHear: true, replayAfterAnswer: true });
  }
  /** How often a way to choose without listening is right: it must be close to a coin. */
  const coin = (hits: number, total: number) => {
    expect(hits / total).toBeGreaterThan(0.35);
    expect(hits / total).toBeLessThan(0.65);
  };

  it('AM: 3–4 notes to neighbours, never the same twice in a row; same start and length; parting on the 2nd, 3rd and 4th', () => {
    const parts = new Map<string, number>();
    let higherEnd = 0;
    let ends = 0;
    let moreUp = 0;
    let total = 0;
    for (const round of listens(1, 'AM')) {
      for (const q of round) {
        expect(q.prompt).toBe('staffMelody');
        const [a, b] = q.options.map(melodyOf) as [PitchedNote[], PitchedNote[]];
        const right = melodyOf(q.options[q.correctIndex]!);
        expectEvenSound(q, right);
        expect(a.length).toBe(b.length);
        expect([3, 4]).toContain(a.length);
        expect(sci(a[0]!)).toBe(sci(b[0]!));
        for (const m of [a, b]) {
          for (const step of movesOf(m)) expect(Math.abs(step)).toBe(1);
          for (const n of m) expect(inPool(n, ALL_12)).toBe(true);
        }
        const at = a.findIndex((n, i) => sci(n) !== sci(b[i]!));
        expect(at).toBeGreaterThan(0);
        parts.set(`${a.length}:${at}`, (parts.get(`${a.length}:${at}`) ?? 0) + 1);
        // ways to choose without listening
        const other = melodyOf(q.options[1 - q.correctIndex]!);
        if (index(right.at(-1)!) !== index(other.at(-1)!)) {
          ends++;
          higherEnd += index(right.at(-1)!) > index(other.at(-1)!) ? 1 : 0;
        }
        const ups = (m: readonly PitchedNote[]) => movesOf(m).filter((x) => x > 0).length;
        if (ups(right) !== ups(other)) {
          total++;
          moreUp += ups(right) > ups(other) ? 1 : 0;
        }
      }
    }
    expect([...parts.keys()].sort()).toEqual(['3:1', '3:2', '4:1', '4:2', '4:3']);
    coin(higherEnd, ends);
    coin(moreUp, total);
  });

  it('AF: only the first note before the answer; two last notes the melody could reach, lower first', () => {
    let nearer = 0;
    let onFirst = 0;
    let rightOnFirst = 0;
    let higher = 0;
    let total = 0;
    const lengths = new Set<number>();
    for (const round of listens(1, 'AF')) {
      for (const q of round) {
        expect(q).toMatchObject({ prompt: 'lastNote', shown: 1 });
        const melody = q.written!;
        expectEvenSound(q, melody);
        lengths.add(melody.length);
        for (const step of movesOf(melody)) expect(Math.abs(step)).toBe(1);
        const [low, high] = q.options.map((o) => melodyOf(o)[0]!) as [PitchedNote, PitchedNote];
        expect(index(low)).toBeLessThan(index(high));
        const right = melodyOf(q.options[q.correctIndex]!)[0]!;
        const other = melodyOf(q.options[1 - q.correctIndex]!)[0]!;
        expect(sci(right)).toBe(sci(melody.at(-1)!));
        // the other one could be the end of a melody of this length too (same distance parity)
        expect((index(other) - index(melody[0]!) + melody.length - 1) % 2).toBe(0);
        expect(Math.abs(index(other) - index(melody[0]!))).toBeLessThanOrEqual(melody.length - 1);
        const d = (n: PitchedNote) => Math.abs(index(n) - index(melody[0]!));
        expect(d(right)).not.toBe(d(other));
        nearer += d(right) < d(other) ? 1 : 0;
        // "the note the melody started on" is no answer either
        if (d(right) === 0 || d(other) === 0) {
          onFirst++;
          rightOnFirst += d(right) === 0 ? 1 : 0;
        }
        higher += q.correctIndex;
        total++;
      }
    }
    expect([...lengths].sort()).toEqual([3, 4]);
    coin(higher, total);
    coin(nearer, total);
    coin(rightOnFirst, onFirst);
  });

  it('AX: 4–5 notes, neighbours or the same; at least 3 of 6 share 2 notes or more, 2 of these the last note; repeats and turns in every round', () => {
    let higherEnd = 0;
    let ends = 0;
    let withRepeat = 0;
    let total = 0;
    for (const round of listens(2, 'AX')) {
      let prefix = 0;
      let prefixEnd = 0;
      for (const q of round) {
        const [a, b] = q.options.map(melodyOf) as [PitchedNote[], PitchedNote[]];
        const right = melodyOf(q.options[q.correctIndex]!);
        const other = melodyOf(q.options[1 - q.correctIndex]!);
        expectEvenSound(q, right);
        expect(a.length).toBe(b.length);
        expect([4, 5]).toContain(a.length);
        expect(sci(a[0]!)).toBe(sci(b[0]!));
        expect(a.map(sci)).not.toEqual(b.map(sci));
        for (const m of [a, b]) {
          for (const step of movesOf(m)) expect(Math.abs(step)).toBeLessThanOrEqual(1);
          // never the same note three times in a row
          expect(movesOf(m).some((x, i) => x === 0 && movesOf(m)[i + 1] === 0)).toBe(false);
        }
        const common = a.findIndex((n, i) => sci(n) !== sci(b[i]!));
        if (common >= 2) {
          prefix++;
          if (sci(a.at(-1)!) === sci(b.at(-1)!)) prefixEnd++;
        }
        if (index(right.at(-1)!) !== index(other.at(-1)!)) {
          ends++;
          higherEnd += index(right.at(-1)!) > index(other.at(-1)!) ? 1 : 0;
        }
        // only one of the two has a repeated note: is it the right one?
        if (movesOf(right).includes(0) !== movesOf(other).includes(0)) {
          total++;
          withRepeat += movesOf(right).includes(0) ? 1 : 0;
        }
      }
      expect(prefix).toBeGreaterThanOrEqual(3);
      expect(prefixEnd).toBeGreaterThanOrEqual(2);
    }
    coin(higherEnd, ends);
    // "the one with a repeated note" is no clue either
    coin(withRepeat, total);
  });

  it('AR: the first note and a neighbour or the same; 3 staves low to high; 2–1–1 a round, the extra alternating', () => {
    for (const [r, round] of listens(2, 'AR').entries()) {
      const counts = [0, 0, 0];
      for (const q of round) {
        expect(q.prompt).toBe('nextNote');
        const staves = q.options.map(melodyOf);
        const [first] = staves[0]! as [PitchedNote];
        staves.forEach((s, i) => {
          expect(sci(s[0]!)).toBe(sci(first));
          expect(index(s[1]!) - index(first)).toBe(i - 1);
        });
        expectEvenSound(q, staves[q.correctIndex]!);
        counts[q.correctIndex]!++;
      }
      expect([...counts].sort()).toEqual([1, 1, 2]);
      // the extra changes with the student's round
      void r;
    }
    const extraOf = (seed: number, round: number) => {
      const qs = drawTrailRoundV2('T3.7', 2, seed, round).filter((q) => q.family === 'AR');
      const counts = [0, 0, 0];
      for (const q of qs) counts[(q.question as ListenQuestion).correctIndex]!++;
      return counts.indexOf(2);
    };
    const extras = new Set([0, 1, 2, 3].map((round) => extraOf(7, round)));
    expect(extras.size).toBeGreaterThan(1);
  });
});

describe('T3 v2.0 · T3.8 Revisão (O15, O16)', () => {
  it('O15: the YAML recipe, 10 questions, answers right, balanced', () => expectLevel('T3.8', 1, 'T3-O15'));
  it('O16: the YAML recipe', () => expectLevel('T3.8', 2, 'T3-O16'));

  // the parts in order and how many questions each has (sheet §7)
  const PART_OF: Record<string, string> = Object.fromEntries(
    (YAML.objectives as { id: string; part: string }[]).map((o) => [o.id, o.part]),
  );
  it.each([
    [1, [1, 1, 1, 2, 2, 1, 2]],
    [2, [1, 1, 1, 1, 2, 2, 2]],
  ] as const)('level %i covers T3.1–T3.7 with %j questions, two of them to listen to', (level, perPart) => {
    for (const questions of rounds('T3.8', level)) {
      const counts = ['T3.1', 'T3.2', 'T3.3', 'T3.4', 'T3.5', 'T3.6', 'T3.7'].map(
        (part) => questions.filter((q) => PART_OF[q.origin!] === part).length,
      );
      expect(counts).toEqual(perPart);
      expect(questions.filter((q) => q.modality === 'auditory')).toHaveLength(2);
    }
  });

  it('each question keeps the review, its origin, what it records there, its modality and the preparatory C08', () => {
    for (const level of [1, 2] as const) {
      for (const questions of rounds('T3.8', level).slice(0, 100)) {
        for (const q of questions) {
          expect(q.objective).toBe(level === 1 ? 'T3-O15' : 'T3-O16');
          expect(q.origin).toMatch(/^T3-O(0\d|1[0-4])$/);
          // the competencies of the family in its own part (approved table), and the origin's list
          expect(q.objectiveCompetencies).toEqual(T3_OBJECTIVE_COMPETENCIES[q.origin!]);
          for (const c of q.competencies) expect(SHEET_FAMILIES[q.family]!.competencies).toContain(c);
          expect(q.preparatory).toBe(['T3-O01', 'T3-O02', 'T3-O03', 'T3-O04'].includes(q.origin!));
        }
      }
    }
  });

  it('what each review question records is what the same family records in its part', () => {
    const inPart: Record<string, readonly string[]> = {};
    for (const [part, levels] of Object.entries(T3_V2)) {
      if (part === 'T3.8') continue;
      levels.forEach((spec, i) => {
        for (const q of drawTrailRoundV2(part, i + 1, 3, 0)) inPart[`${spec.objective}:${q.family}`] = q.competencies;
      });
    }
    for (const level of [1, 2] as const) {
      for (const questions of rounds('T3.8', level).slice(0, 50)) {
        for (const q of questions) expect(q.competencies).toEqual(inPart[`${q.origin}:${q.family}`]);
      }
    }
  });

  it('nothing new: every written or played note of the review is a natural of Dó4–Sol5; every key asked too', () => {
    const notes: PitchedNote[] = [];
    const walk = (x: unknown): void => {
      if (Array.isArray(x)) return x.forEach(walk);
      if (!x || typeof x !== 'object') return;
      if ('octave' in x && 'note' in x) return void notes.push(x as PitchedNote);
      Object.values(x).forEach(walk);
    };
    let checked = 0;
    for (const level of [1, 2] as const) {
      for (const questions of rounds('T3.8', level).slice(0, 100)) {
        for (const q of questions) {
          notes.length = 0;
          walk(q.question);
          for (const n of notes) expect(inPool(n, ALL_12), sci(n)).toBe(true);
          checked += notes.length;
          const { question } = q;
          if (question.kind === 'find' || question.kind === 'keySequence') {
            for (const key of question.targets) expect(ALL_12.map(midiOf)).toContain(key);
          }
          if (question.kind === 'listen') {
            for (const e of question.sounds.flatMap((s) => s.events)) expect(ALL_12.map(sci)).toContain(e.pitch);
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });
});
