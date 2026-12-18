import { readFileSync } from 'node:fs';
import { type PitchedNote, diatonicIndex, midiOf, staffPosition, toScientificPitch } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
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
import { AROUND_SOL, INSIDE, T3_OBJECTIVE_COMPETENCIES, T3_POSSIBLE_COMPETENCIES, T3_V2 } from './t3-v2';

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
  throw new Error(`no right answer for ${q.kind}`);
}

/** Each place of the right answer floor or ceil of n/k within each family (sheet §7: per set of options). */
function expectBalanced(questions: readonly V2Question[]) {
  const byFamily = new Map<string, TrailQuestion[]>();
  for (const q of questions) byFamily.set(q.family, [...(byFamily.get(q.family) ?? []), q.question]);
  for (const [family, qs] of byFamily) {
    const places = qs.flatMap((q) => ('correctIndex' in q ? [q.correctIndex] : []));
    const k = (qs[0] as { options: readonly unknown[] }).options.length;
    for (let p = 0; p < k; p++) {
      const used = places.filter((x) => x === p).length;
      expect(used, `${family} place ${p}`).toBeGreaterThanOrEqual(Math.floor(places.length / k));
      expect(used, `${family} place ${p}`).toBeLessThanOrEqual(Math.ceil(places.length / k));
    }
  }
}

/** Recipe of the sheet, answers that grade ✓, balance, at most 3 of a family in a row, the objective. */
function expectLevel(substage: string, level: number, objective: string) {
  for (const questions of rounds(substage, level)) {
    expect(questions).toHaveLength(10);
    const counts: Record<string, number> = {};
    for (const q of questions) counts[q.family] = (counts[q.family] ?? 0) + 1;
    expect(counts).toEqual(SHEET_RECIPES[objective]);
    expect(longestFamilyRun(questions.map((q) => ({ id: q.family })))).toBeLessThanOrEqual(3);
    for (const q of questions) {
      expect(q.objective).toBe(objective);
      expect(q.modality).toBe('visual');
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
        const recipe = Object.fromEntries(spec.recipe.map((line) => [line.id, line.count]));
        expect(recipe).toEqual(SHEET_RECIPES[spec.objective]);
        expect(spec.objectiveCompetencies).toEqual(T3_OBJECTIVE_COMPETENCIES[spec.objective]);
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
  };
  it.each([
    ['T3.1', 1, 'T3-O01', true],
    ['T3.1', 2, 'T3-O02', true],
    ['T3.2', 1, 'T3-O03', true],
    ['T3.2', 2, 'T3-O04', true],
    ['T3.3', 1, 'T3-O05', false],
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
      }
    }
    expect([...lengths].sort()).toEqual([3, 4]);
    expect(repeats).toBeGreaterThan(0);
  });
});

describe('T3 v2.0 · T3.3 A clave de sol (O05)', () => {
  it('NM 4, SG 3, VZ 3', () => expectLevel('T3.3', 1, 'T3-O05'));

  it('Fá4 to Si4 only; NM and VZ always offer Fá, Sol, Lá, Si; SG picks Sol4 out of two notes', () => {
    for (const questions of rounds('T3.3', 1)) {
      for (const { family, question } of questions) {
        if (family === 'SG') {
          const q = question as StaffTextQuestion;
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
