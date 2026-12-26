import { readFileSync } from 'node:fs';
import { isBlackKey, keyboard, midiOf, parsePitchedNote, whiteKeyNote } from '@clube/theory';
import { beforeAll, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
  type FindQuestion,
  type KeyChoiceQuestion,
  type ListenQuestion,
  type LevelSpec,
  type NameQuestion,
  type HeardSequenceQuestion,
  type NamesSequenceQuestion,
  type TrailQuestion,
  type V2Question,
  answerFits,
  drawLevel,
  drawEvidencedRound,
  gradeAnswer,
  longestFamilyRun,
} from '../index';
import { longestRun } from './rounds';
import {
  G3_PLACES,
  T2_FAMILY_COMPETENCIES,
  T2_OBJECTIVE_COMPETENCIES,
  T2_PREPARATORY_FAMILIES,
  T2_V2,
  crossesEdge,
  t2Sound,
  targetName,
} from './t2-v2';

const SEEDS = 400;

/* eslint-disable @typescript-eslint/no-explicit-any -- the sheet's YAML */
const YAML = parse(
  readFileSync(new URL('../../../../docs/trilha/T2-notas-no-teclado/CONFIGURACAO.yaml', import.meta.url), 'utf8'),
) as any;
interface SheetLevel {
  level: number;
  objectiveId: string;
  competence: string;
  recipe: Record<string, number>;
  familyOriginOverrides?: Record<string, string>;
}
const SHEET_PARTS = YAML.substages as { id: string; levels: number; levelSpecs: SheetLevel[] }[];
const SHEET_FAMILIES = YAML.families as Record<string, { game: string }>;
const SHEET_RULES = YAML.rules as { fixedTargetNameException: string[]; keyboardRangeMidi: [number, number] };
/* eslint-enable @typescript-eslint/no-explicit-any */

const sheetLevel = (objective: string) =>
  SHEET_PARTS.flatMap((p) => p.levelSpecs).find((l) => l.objectiveId === objective)!;

const drawn = new Map<string, readonly V2Question[][]>();
/**
 * Every round of a level for many seeds and the first 4 rounds of a student. A draw depends only
 * on its seed, so each level is drawn once for the whole file (drawing it again in every test
 * made the T2.7 tests take 4 to 6 s each, near the 5 s limit).
 */
const rounds = (part: string, level: number): readonly V2Question[][] => {
  const key = `${part} ${level}`;
  let all = drawn.get(key);
  if (!all) {
    all = Array.from({ length: SEEDS }, (_, i) => drawEvidencedRound(part, level, i + 1, (i + 1) % 4));
    drawn.set(key, all);
  }
  return all;
};

const of = <Q extends TrailQuestion>(questions: readonly V2Question[], family: string) =>
  questions.filter((q) => q.family === family).map((q) => q.question as Q);

function rightAnswer(q: TrailQuestion) {
  if ('correctIndex' in q) return { optionIndex: q.correctIndex };
  if (q.kind === 'find') return { keys: q.multiSelect ? [...q.targets] : [q.targets[0]!] };
  if (q.kind === 'sequence') return { names: q.answer };
  throw new Error(`no right answer for ${q.kind}`);
}

const whitesOf = (q: { keyboard: { first: Parameters<typeof keyboard>[0]; whiteKeys: number } }) =>
  keyboard(q.keyboard.first, q.keyboard.whiteKeys).flatMap((k) => (k.color === 'white' ? [k.midi] : []));
const letterOf = (midi: number) => whiteKeyNote(midi)?.note.letter;

/** The parts built in this phase so far (4A). */
const BUILT = Object.keys(T2_V2);

describe('T2 v2.0 · checked against the YAML (CONFIGURACAO.yaml)', () => {
  it('every level built has the objective, the recipe and the families of the YAML, in its part', () => {
    for (const part of BUILT) {
      const sheet = SHEET_PARTS.find((p) => p.id === part)!;
      expect(T2_V2[part]).toHaveLength(sheet.levels);
      T2_V2[part]!.forEach((spec, i) => {
        const yaml = sheet.levelSpecs[i]!;
        expect(spec.objective).toBe(yaml.objectiveId);
        const recipe = Object.fromEntries(spec.recipe.map((line) => [line.id, line.count]));
        expect(recipe).toEqual(yaml.recipe);
        for (const line of spec.recipe) {
          expect(line.family.game, line.id).toBe(SHEET_FAMILIES[line.id]!.game);
          // N3 of T2.4 keeps the objective of origin the YAML gives it
          expect(line.origin, `${spec.objective} ${line.id}`).toBe(yaml.familyOriginOverrides?.[line.id]);
        }
      });
    }
  });

  it("each objective keeps the YAML's competency, and only the YAML's exceptions lift the same-name rule", () => {
    for (const levels of Object.values(T2_V2)) {
      for (const spec of levels) {
        // "transversal" (O17, O18): no competency of its own; each question keeps its origin's
        const competence = sheetLevel(spec.objective).competence;
        expect(spec.objectiveCompetencies).toEqual(competence === 'transversal' ? [] : [competence]);
        expect(Boolean(spec.fixedTargetName), spec.objective).toBe(
          SHEET_RULES.fixedTargetNameException.includes(spec.objective),
        );
      }
    }
  });

  it('at most 2 yes-or-no questions, as the YAML rules', () => {
    for (const levels of Object.values(T2_V2)) {
      for (const spec of levels) {
        const yesNo = spec.recipe.filter((l) => l.family.yesNo).reduce((n, l) => n + l.count, 0);
        expect(yesNo).toBeLessThanOrEqual(2);
        for (const line of spec.recipe) expect(Boolean(line.yesNo)).toBe(Boolean(line.family.yesNo));
      }
    }
  });
});

describe('T2 v2.0 · checked against the decisions of 18/12/2026 (fase-4-t2.md §1)', () => {
  it('each family records the competencies of the approved table, and nothing else', () => {
    for (const part of BUILT) {
      for (const questions of rounds(part, 1).slice(0, 50)) {
        for (const q of questions) {
          expect(q.competencies).toEqual(T2_FAMILY_COMPETENCIES[q.family]);
          // T2.7 is heard; everything else, seen (the sound of a feedback is no evidence)
          expect(q.modality).toBe(q.family.startsWith('A') ? 'auditory' : 'visual');
          // G1–G3 are preparatory evidence of C06, documented: never marked with T3's C08 flag
          expect(q.preparatory).toBe(false);
          expect(q.objectiveCompetencies).toEqual(T2_OBJECTIVE_COMPETENCIES[q.origin ?? q.objective]);
        }
      }
    }
    expect(T2_PREPARATORY_FAMILIES).toEqual(['G1', 'G2', 'G3']);
  });
});

/** The rules every round of a level keeps. */
function expectRounds(part: string, level: number) {
  for (const questions of rounds(part, level)) {
    expect(questions).toHaveLength(10);
    expect(longestFamilyRun(questions.map((q) => ({ id: q.family })))).toBeLessThanOrEqual(3);
    // the same name asked at most twice in a row, but in O02 (all about the Dó)
    if (part !== 'T2.2') expect(longestRun(questions.map((q) => targetName(q.question)))).toBeLessThanOrEqual(2);
    for (const q of questions) {
      const answer = rightAnswer(q.question);
      expect(answerFits(q.question, answer)).toBe(true);
      expect(gradeAnswer(q.question, answer).result).toBe('correct');
      const shown =
        q.question.kind === 'name' && q.question.stimulus.type === 'key'
          ? { keyboard: q.question.stimulus.keyboard }
          : 'keyboard' in q.question
            ? q.question
            : undefined;
      if (shown?.keyboard) {
        const view = shown.keyboard;
        // T2.6 and its R1/R3 in the review: 15 white keys (startNames15); the rest, 8
        expect(view.whiteKeys).toBe(part === 'T2.6' || (part === 'T2.8' && q.family.startsWith('R')) ? 15 : 8);
        expect(view.labels).toBe(false);
        const whites = whitesOf({ keyboard: view });
        // inside Dó3–Si5 (keyboardRangeMidi)
        expect(whites[0]!).toBeGreaterThanOrEqual(SHEET_RULES.keyboardRangeMidi[0]);
        expect(whites.at(-1)!).toBeLessThanOrEqual(SHEET_RULES.keyboardRangeMidi[1]);
        // a stretch starts on Dó, Mi, Fá or Si and ends on the same name: no group cut
        expect(['C', 'E', 'F', 'B']).toContain(view.first.note.letter);
        expect(letterOf(whites.at(-1)!)).toBe(view.first.note.letter);
      }
    }
  }
}

describe('T2.1 · Teclas brancas e pretas (O01)', () => {
  it('keeps the recipe, the balance and the stretches in every round', () => expectRounds('T2.1', 1));

  it('G1: any key of the whole group asked, both sizes in a round; G2: the lit group has the answer', () => {
    for (const questions of rounds('T2.1', 1)) {
      const g1 = of<FindQuestion>(questions, 'G1');
      expect(new Set(g1.map((q) => (q.prompt as { size: number }).size))).toEqual(new Set([2, 3]));
      for (const q of g1) {
        const { size } = q.prompt as { size: 2 | 3 };
        expect(q.targets).toHaveLength(size);
        expect(q.targets.every(isBlackKey)).toBe(true);
        for (const k of q.targets) expect(gradeAnswer(q, { keys: [k] }).result).toBe('correct');
        expect(gradeAnswer(q, { keys: [whitesOf(q)[0]!] }).result).toBe('wrong');
      }
      const g2 = of<KeyChoiceQuestion>(questions, 'G2');
      for (const q of g2) {
        expect(q.options).toEqual(['2', '3']);
        expect(q.keyboard.lit.every(isBlackKey)).toBe(true);
        expect(String(q.keyboard.lit.length)).toBe(q.options[q.correctIndex]);
      }
      // 3 questions with 2 options: 2–1
      const places = g2.map((q) => q.correctIndex);
      expect(Math.abs(places.filter((p) => p === 0).length - places.filter((p) => p === 1).length)).toBe(1);
    }
  });

  it('G2: the extra place of the right answer alternates from round to round', () => {
    const more2 = (round: number) =>
      Array.from({ length: 50 }, (_, s) => drawEvidencedRound('T2.1', 1, s + 1, round)).filter(
        (qs) => of<KeyChoiceQuestion>(qs, 'G2').filter((q) => q.correctIndex === 0).length === 2,
      ).length;
    expect(more2(0) === 50 || more2(0) === 0).toBe(true);
    expect(more2(0) + more2(1)).toBe(50);
  });

  it('G3: a white key by a whole group, 2 sides and 2 inner keys a round, all 7 places used', () => {
    const asked = new Set<string>();
    for (const questions of rounds('T2.1', 1)) {
      const g3 = of<FindQuestion>(questions, 'G3');
      expect(g3.filter((q) => q.prompt.type === 'inside')).toHaveLength(2);
      expect(g3.filter((q) => q.prompt.type === 'neighbor')).toHaveLength(2);
      for (const q of g3) {
        asked.add(JSON.stringify(q.prompt));
        const [key] = q.targets;
        expect(isBlackKey(key!)).toBe(false);
        expect(whitesOf(q)).toContain(key);
        // the white key is next to its group, inside the keyboard
        const neighbours = [key! - 1, key! + 1].filter(isBlackKey);
        expect(neighbours.length).toBeGreaterThan(0);
      }
    }
    expect(asked.size).toBe(G3_PLACES.length);
  });

  it('G3: the place asked names the white key of the keyboard (Dó, Ré, Mi, Fá, Sol, Lá, Si by place)', () => {
    const expected: Record<string, string> = {
      '{"type":"neighbor","side":"left","size":2}': 'C',
      '{"type":"inside","size":2}': 'D',
      '{"type":"neighbor","side":"right","size":2}': 'E',
      '{"type":"neighbor","side":"left","size":3}': 'F',
      '{"type":"inside","size":3,"gap":1}': 'G',
      '{"type":"inside","size":3,"gap":2}': 'A',
      '{"type":"neighbor","side":"right","size":3}': 'B',
    };
    for (const questions of rounds('T2.1', 1).slice(0, 100)) {
      for (const q of of<FindQuestion>(questions, 'G3')) {
        expect(letterOf(q.targets[0]!)).toBe(expected[JSON.stringify(q.prompt)]);
      }
    }
  });

  it('stretches start on Dó, Mi, Fá and Si, in octaves 3 and 4', () => {
    const starts = new Set<string>();
    for (const questions of rounds('T2.1', 1)) {
      for (const q of questions) {
        const { first } = (q.question as FindQuestion).keyboard;
        starts.add(`${first.note.letter}${first.octave}`);
      }
    }
    expect([...starts].sort()).toEqual(['B3', 'B4', 'C3', 'C4', 'E3', 'E4', 'F3', 'F4']);
  });
});

describe('T2.2 · Ache o Dó (O02)', () => {
  it('keeps the recipe, the balance and the stretches in every round', () => expectRounds('T2.2', 1));

  it('every stretch starts on Mi, Fá or Si and has one Dó; D1 asks for it', () => {
    const places = new Map<number, number>();
    for (const questions of rounds('T2.2', 1)) {
      for (const q of questions) {
        const view = (q.question as FindQuestion).keyboard;
        expect(['E', 'F', 'B']).toContain(view.first.note.letter);
        expect(whitesOf(q.question as FindQuestion).filter((k) => letterOf(k) === 'C')).toHaveLength(1);
      }
      for (const q of of<FindQuestion>(questions, 'D1')) {
        expect(q.prompt).toEqual({ type: 'note', letter: 'C' });
        expect(letterOf(q.targets[0]!)).toBe('C');
        expect(q.naturalOnly).toBe(true);
        const at = whitesOf(q).indexOf(q.targets[0]!);
        places.set(at, (places.get(at) ?? 0) + 1);
      }
    }
    // the Dó moves on the screen: the 3 places it can have (Mi: 6th, Fá: 5th, Si: 2nd key), evenly
    expect([...places.keys()].sort()).toEqual([1, 4, 5]);
    const counts = [...places.values()];
    expect(Math.max(...counts) / Math.min(...counts)).toBeLessThan(1.2);
  });

  it('D2: the white key right before or after the Dó, both ways in a round', () => {
    for (const questions of rounds('T2.2', 1)) {
      const d2 = of<FindQuestion>(questions, 'D2');
      expect(d2.filter((q) => (q.prompt as { direction: string }).direction === 'up')).toHaveLength(2);
      for (const q of d2) {
        const whites = whitesOf(q);
        const c = whites.find((k) => letterOf(k) === 'C')!;
        const up = (q.prompt as { direction: string }).direction === 'up';
        expect(q.targets).toEqual([whites[whites.indexOf(c) + (up ? 1 : -1)]]);
        expect(q.naturalOnly).toBe(true);
      }
    }
  });

  it('D3: one yes and one no in every round; a "no" lights the Ré, the Si or the Fá', () => {
    for (const questions of rounds('T2.2', 1)) {
      const d3 = of<KeyChoiceQuestion>(questions, 'D3');
      expect(d3.map((q) => q.options[q.correctIndex]).sort()).toEqual(['no', 'yes']);
      for (const q of d3) {
        expect(q.letter).toBe('C');
        const lit = letterOf(q.keyboard.lit[0]!);
        expect(lit === 'C').toBe(q.options[q.correctIndex] === 'yes');
        if (lit !== 'C') expect(['D', 'F', 'B']).toContain(lit);
      }
    }
  });

  it('a black key tapped where the Dó is asked is wrong', () => {
    const [q] = of<FindQuestion>(drawEvidencedRound('T2.2', 1, 5), 'D1');
    const black = keyboard(q!.keyboard.first, 8).find((k) => k.color === 'black')!.midi;
    expect(gradeAnswer(q!, { keys: [black] }).result).toBe('wrong');
  });

  it('the exception of the fixed name is O02 only: without it, its round cannot be drawn', () => {
    const spec = T2_V2['T2.2']![0]!;
    const without: LevelSpec = { ...spec, fixedTargetName: false };
    expect(() => drawLevel(without, 1)).toThrow(/No round of T2-O02/);
    expect(T2_V2['T2.1']![0]!.fixedTargetName).toBeUndefined();
  });
});

const AROUND_2 = ['C', 'D', 'E'];
const AROUND_3 = ['F', 'G', 'A', 'B'];
const ALL_7 = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NAMES = 'CDEFGAB';
const step = (letter: string, by: number) => NAMES[(NAMES.indexOf(letter) + by + 7) % 7]!;

/** Every white key of a keyboard named `letter`. */
const named = (view: FindQuestion['keyboard'], letter: string) =>
  whitesOf({ keyboard: view }).filter((k) => letterOf(k) === letter);

describe('T2.3 · Toque a nota (O03–O05)', () => {
  const LEVELS = [
    [1, 'T2-O03', AROUND_2, AROUND_2],
    [2, 'T2-O04', AROUND_3, ALL_7],
    [3, 'T2-O05', ALL_7, ALL_7],
  ] as const;

  for (const [level, objective, letters, known] of LEVELS) {
    it(`${objective}: keeps the recipe, the balance and the stretches in every round`, () =>
      expectRounds('T2.3', level));

    it(`${objective}: every name of the level asked, only those; the names it refers to already taught`, () => {
      const asked = new Set<string>();
      for (const questions of rounds('T2.3', level)) {
        for (const q of questions) {
          const name = targetName(q.question)!;
          expect(letters).toContain(name);
          asked.add(name);
          const view = (q.question as FindQuestion | KeyChoiceQuestion).keyboard;
          // never a stretch starting on the name asked: one place, its group whole beside it
          expect(view.first.note.letter).not.toBe(name);
          expect(named(view, name)).toHaveLength(1);
        }
        for (const q of of<FindQuestion>(questions, 'L1')) {
          expect(q.prompt.type).toBe('note');
          // every key with the name is right
          expect(q.targets).toEqual(named(q.keyboard, targetName(q)!));
          expect(q.naturalOnly).toBe(true);
        }
        for (const q of of<FindQuestion>(questions, 'L2')) {
          const name = letterOf(q.targets[0]!)!;
          const p = q.prompt;
          if (p.type === 'between') {
            expect([p.low, p.high]).toEqual([step(name, -1), step(name, 1)]);
            expect(known).toContain(p.low);
            expect(known).toContain(p.high);
          } else if (p.type === 'step') {
            expect(p.letter).toBe(step(name, p.direction === 'up' ? -1 : 1));
            expect(known).toContain(p.letter);
          } else throw new Error(`L2 asks by a relation, not ${p.type}`);
          expect(q.targets).toEqual(named(q.keyboard, name));
          expect(q.naturalOnly).toBe(true);
        }
        for (const q of of<KeyChoiceQuestion>(questions, 'L3')) expectWhichKey(q);
      }
      expect([...asked].sort()).toEqual([...letters].sort());
    });
  }

  it('L2 uses both kinds of relation, and both ways of "logo antes/depois"', () => {
    const kinds = new Set<string>();
    for (const questions of rounds('T2.3', 3)) {
      for (const q of of<FindQuestion>(questions, 'L2')) {
        kinds.add(q.prompt.type === 'step' ? `step-${q.prompt.direction}` : q.prompt.type);
      }
    }
    expect([...kinds].sort()).toEqual(['between', 'step-down', 'step-up']);
  });

  it('every key named as asked is right when a stretch has it twice', () => {
    // Fá3–Fá4 has two Fás: "Toque o Fá" takes either
    const q: FindQuestion = {
      kind: 'find',
      index: 0,
      keyboard: { first: { note: { letter: 'F', accidental: 0 }, octave: 3 }, whiteKeys: 8, labels: false, lit: [] },
      prompt: { type: 'note', letter: 'F' },
      taps: 1,
      targets: [53, 65],
      naturalOnly: true,
    };
    expect(gradeAnswer(q, { keys: [53] }).result).toBe('correct');
    expect(gradeAnswer(q, { keys: [65] }).result).toBe('correct');
    expect(gradeAnswer(q, { keys: [55] }).result).toBe('wrong');
  });
});

/** Two white keys lit, different names, one of them the name asked, at most 3 apart; "Tecla 1" on the left. */
function expectWhichKey(q: KeyChoiceQuestion) {
  expect(q.ask).toBe('whichKey');
  expect(q.options).toEqual(['key1', 'key2']);
  const [a, b] = q.keyboard.lit;
  expect(a!).toBeLessThan(b!);
  const names = [letterOf(a!), letterOf(b!)];
  expect(names.filter((n) => n === q.letter)).toHaveLength(1);
  expect(names[q.correctIndex]).toBe(q.letter);
  const whites = whitesOf(q);
  expect(whites.indexOf(b!) - whites.indexOf(a!)).toBeLessThanOrEqual(3);
}

describe('T2.4 · Que nota é esta? (O06–O08)', () => {
  const LEVELS = [
    [1, 'T2-O06', AROUND_2, 'T2-O03'],
    [2, 'T2-O07', AROUND_3, 'T2-O04'],
    [3, 'T2-O08', ALL_7, 'T2-O05'],
  ] as const;

  for (const [level, objective, letters, origin] of LEVELS) {
    it(`${objective}: keeps the recipe, the balance and the stretches in every round`, () =>
      expectRounds('T2.4', level));

    it(`${objective}: N1 names a lit key; N2 one yes and one no; N3 is localization of ${origin}`, () => {
      const answers = new Set<string>();
      for (const questions of rounds('T2.4', level)) {
        for (const q of of<NameQuestion>(questions, 'N1')) {
          const name = q.options[q.correctIndex]!;
          answers.add(name);
          if (level === 1) expect(q.options).toEqual(['C', 'D', 'E']);
          if (level === 2) expect(q.options).toEqual(['F', 'G', 'A', 'B']);
          if (level === 3) {
            // 4 different names: in a row around the lit one, or two pairs alike by the groups
            expect(new Set(q.options).size).toBe(4);
            const inRow = [0, 1, 2, 3].every((i) => q.options[i] === step(q.options[0]!, i));
            expect(inRow || isSamePlace(q.options, name)).toBe(true);
          }
          const view = (q.stimulus as { keyboard: FindQuestion['keyboard'] }).keyboard;
          expect(view.lit).toHaveLength(1);
          expect(letterOf(view.lit[0]!)).toBe(name);
          expect(view.labels).toBe(false);
        }
        // each place of the answer floor or ceil of 6/k
        const places = of<NameQuestion>(questions, 'N1').map((q) => q.correctIndex);
        const k = letters.length === 3 ? 3 : 4;
        for (let p = 0; p < k; p++) {
          expect(places.filter((x) => x === p).length).toBeGreaterThanOrEqual(Math.floor(6 / k));
          expect(places.filter((x) => x === p).length).toBeLessThanOrEqual(Math.ceil(6 / k));
        }
        const n2 = of<KeyChoiceQuestion>(questions, 'N2');
        expect(n2.map((q) => q.options[q.correctIndex]).sort()).toEqual(['no', 'yes']);
        for (const q of n2) {
          const lit = letterOf(q.keyboard.lit[0]!)!;
          expect(letters).toContain(q.letter);
          expect(letters).toContain(lit);
          expect(lit === q.letter).toBe(q.options[q.correctIndex] === 'yes');
        }
        const n3 = questions.filter((q) => q.family === 'N3');
        for (const q of n3) {
          expect(q.origin).toBe(origin);
          expect(q.objective).toBe(objective);
          expect(q.competencies).toEqual(['C06']);
          expectWhichKey(q.question as KeyChoiceQuestion);
          expect(letters).toContain((q.question as KeyChoiceQuestion).letter);
        }
        expect(questions.filter((q) => q.origin !== undefined)).toEqual(n3);
      }
      expect([...answers].sort()).toEqual([...letters].sort());
    });
  }

  it('O08: the lit name at every place of the 4 options, never always in the middle', () => {
    const places = new Set<number>();
    for (const questions of rounds('T2.4', 3).slice(0, 50)) {
      for (const q of of<NameQuestion>(questions, 'N1')) places.add(q.correctIndex);
    }
    expect([...places].sort()).toEqual([0, 1, 2, 3]);
  });
});

describe('T2.3 and T2.4 · the answer moves on the screen', () => {
  it('the same name is found at different places of the 8 keys', () => {
    const placesOf = new Map<string, Set<number>>();
    for (const questions of rounds('T2.3', 3)) {
      for (const q of of<FindQuestion>(questions, 'L1')) {
        const name = targetName(q)!;
        const at = whitesOf(q).indexOf(q.targets[0]!);
        placesOf.set(name, (placesOf.get(name) ?? new Set()).add(at));
      }
    }
    for (const [name, places] of placesOf) expect(places.size, name).toBeGreaterThanOrEqual(2);
  });
});

/** The look-alike of a name by the other group of black keys (decision of 19/12/2026). */
const SAME_PLACE: Record<string, string[]> = {
  C: ['F'],
  F: ['C'],
  E: ['B'],
  B: ['E'],
  D: ['G', 'A'],
  G: ['D'],
  A: ['D'],
};

/** The lit name, a look-alike, and the neighbour of each on the same side. */
function isSamePlace(options: readonly string[], lit: string): boolean {
  return SAME_PLACE[lit]!.some((alike) =>
    [1, -1].some((side) => {
      const want = [lit, step(lit, side), alike, step(alike, side)];
      return want.every((l) => options.includes(l));
    }),
  );
}

describe('T2.4 O08 · two kinds of options (decision of 19/12/2026)', () => {
  it('3 N1 with neighbours and 3 with names alike by the groups in every round, the answer at every place', () => {
    const placesByKind = { row: new Set<number>(), alike: new Set<number>() };
    for (const questions of rounds('T2.4', 3)) {
      const kinds = of<NameQuestion>(questions, 'N1').map((q) => {
        const row = [0, 1, 2, 3].every((i) => q.options[i] === step(q.options[0]!, i));
        placesByKind[row ? 'row' : 'alike'].add(q.correctIndex);
        // the options, in the order of the names going round: never revealing by their order
        const at = (l: string) => NAMES.indexOf(l);
        const turns = q.options.filter((l, i) => i > 0 && at(l) < at(q.options[i - 1]!)).length;
        expect(turns).toBeLessThanOrEqual(1);
        return row ? 'row' : 'alike';
      });
      expect(kinds.filter((k) => k === 'row')).toHaveLength(3);
    }
    expect([...placesByKind.row].sort()).toEqual([0, 1, 2, 3]);
    expect([...placesByKind.alike].sort()).toEqual([0, 1, 2, 3]);
  });

  it('every name is answered with names alike by the groups (the 7 covered)', () => {
    const lit = new Set<string>();
    for (const questions of rounds('T2.4', 3)) {
      for (const q of of<NameQuestion>(questions, 'N1')) {
        const name = q.options[q.correctIndex]!;
        if (isSamePlace(q.options, name)) lit.add(name);
      }
    }
    expect([...lit].sort()).toEqual([...ALL_7].sort());
  });
});

/** The answer of a text question, read from its stimulus: the order of the names, going round. */
function textAnswer(q: NameQuestion): string {
  const st = q.stimulus;
  if (st.type === 'before') return step(st.letter, -1);
  if (st.type === 'after') return step(st.letter, 1);
  if (st.type === 'between') return step(st.low, 1);
  if (st.type === 'gap') {
    const at = st.sequence.indexOf(null);
    const by = st.direction === 'down' ? -1 : 1;
    return at > 0 ? step(st.sequence[at - 1]!, by) : step(st.sequence[at + 1]!, -by);
  }
  throw new Error('a text question');
}

describe('T2.5 · Antes e depois (O09–O11)', () => {
  for (const level of [1, 2, 3]) {
    it(`level ${level}: keeps the recipe and the balance in every round; no keyboard before the answer`, () => {
      expectRounds('T2.5', level);
      for (const questions of rounds('T2.5', level).slice(0, 50)) {
        for (const { question } of questions) {
          expect('keyboard' in question).toBe(false);
          if (question.kind === 'name') {
            expect(question.stimulus.type).not.toBe('key');
            expect(new Set(question.options).size).toBe(4);
            // a single answer, the one the names give
            expect(question.options[question.correctIndex]).toBe(textAnswer(question));
          }
        }
      }
    });
  }

  it('O09 options: 4 names in a row inside Dó…Si (never the Si next to the Dó), the answer at every place', () => {
    const places = new Set<number>();
    const answers = new Set<string>();
    for (const questions of rounds('T2.5', 1)) {
      for (const { question } of questions) {
        const q = question as NameQuestion;
        expect(q.options).toEqual(ALL_7.slice(ALL_7.indexOf(q.options[0]!), ALL_7.indexOf(q.options[0]!) + 4));
        places.add(q.correctIndex);
        answers.add(q.options[q.correctIndex]!);
      }
      // balanced places of the answer, as in every level
      const at = questions.map((q) => (q.question as NameQuestion).correctIndex);
      for (let p = 0; p < 4; p++) expect(at.filter((x) => x === p).length).toBeLessThanOrEqual(3);
    }
    expect([...places].sort()).toEqual([0, 1, 2, 3]);
    expect([...answers].sort()).toEqual([...ALL_7].sort());
  });

  it('O09 never passes the Si–Dó: not in the given names, the answers or a "between"', () => {
    for (const questions of rounds('T2.5', 1)) {
      for (const q of of<NameQuestion>(questions, 'V1')) {
        expect(q.stimulus).toMatchObject({ type: 'before', inOrder: true });
        expect((q.stimulus as { letter: string }).letter).not.toBe('C');
      }
      for (const q of of<NameQuestion>(questions, 'V2')) {
        expect(q.stimulus).toMatchObject({ type: 'after', inOrder: true });
        expect((q.stimulus as { letter: string }).letter).not.toBe('B');
      }
      for (const q of of<NameQuestion>(questions, 'V3')) {
        expect(q.stimulus).toMatchObject({ type: 'between', direction: 'up' });
        expect(['B', 'C']).not.toContain(q.options[q.correctIndex]);
      }
    }
  });

  it('O10 crosses both ways in every round: Dó→Si (before the Dó), Si→Dó (after the Si), a "between" over it', () => {
    for (const questions of rounds('T2.5', 2)) {
      const before = of<NameQuestion>(questions, 'V1').map((q) => (q.stimulus as { letter: string }).letter);
      const after = of<NameQuestion>(questions, 'V2').map((q) => (q.stimulus as { letter: string }).letter);
      expect(before.filter((l) => l === 'C')).toHaveLength(1);
      expect(after.filter((l) => l === 'B')).toHaveLength(1);
      const v3 = of<NameQuestion>(questions, 'V3');
      expect(v3.map((q) => (q.stimulus as { direction: string }).direction).sort()).toEqual(['down', 'up']);
      expect(v3.filter((q) => ['B', 'C'].includes(q.options[q.correctIndex]!))).toHaveLength(1);
    }
  });

  it('O11 V4: 3–5 names, a gap inside, the way said; lengths, ways and crossings vary', () => {
    const seen = new Set<string>();
    const starts = new Set<string>();
    for (const questions of rounds('T2.5', 3)) {
      const v4 = of<NameQuestion>(questions, 'V4');
      let crossing = 0;
      for (const q of v4) {
        const st = q.stimulus as { type: 'gap'; sequence: (string | null)[]; direction: 'up' | 'down' };
        expect(st.type).toBe('gap');
        const gap = st.sequence.indexOf(null);
        expect(gap).toBeGreaterThan(0);
        expect(gap).toBeLessThan(st.sequence.length - 1);
        expect(st.sequence.filter((l) => l === null)).toHaveLength(1);
        const by = st.direction === 'up' ? 1 : -1;
        const run = st.sequence.map((l, i) => l ?? step(st.sequence[i - 1]!, by));
        for (let i = 1; i < run.length; i++) expect(run[i]).toBe(step(run[i - 1]!, by));
        if (crossesEdge(run as never, by)) crossing++;
        seen.add(`${run.length}-${st.direction}`);
        starts.add(run[0]!);
      }
      expect(crossing).toBe(2);
    }
    expect(seen.size).toBe(6);
    expect([...starts].sort()).toEqual([...ALL_7].sort());
  });

  it('O11 V5: the first name given, the others in order with no skip, one card that fits nowhere', () => {
    const seen = new Set<string>();
    for (const questions of rounds('T2.5', 3)) {
      const v5 = of<NamesSequenceQuestion>(questions, 'V5');
      expect(v5).toHaveLength(3);
      for (const q of v5) {
        const by = q.direction === 'up' ? 1 : -1;
        expect(q.given).toBe(q.answer[0]);
        expect(q.answer.length).toBeGreaterThanOrEqual(3);
        expect(q.answer.length).toBeLessThanOrEqual(5);
        for (let i = 1; i < q.answer.length; i++) expect(q.answer[i]).toBe(step(q.answer[i - 1]!, by));
        // the cards: the names after the given one, and one more, all different, the given one not among them
        expect(q.cards).toHaveLength(q.answer.length);
        expect(new Set(q.cards).size).toBe(q.cards.length);
        expect(q.cards).not.toContain(q.given);
        const odd = q.cards.filter((c) => !q.answer.includes(c));
        expect(odd).toHaveLength(1);
        expect([step(q.answer.at(-1)!, by), step(q.answer[0]!, -by)]).toContain(odd[0]);
        // the sounds: the names, by step, in Dó4–Si5
        expect(q.notes.map((n) => n.note.letter)).toEqual(q.answer);
        for (const n of q.notes) {
          expect(n.octave * 12 + 12 + 'C D EF G A B'.indexOf(n.note.letter)).toBeGreaterThanOrEqual(60);
          expect(n.octave).toBeLessThanOrEqual(5);
        }
        seen.add(`${q.answer.length}-${q.direction}-${crossesEdge(q.answer as never, by)}`);
      }
    }
    expect(seen.size).toBe(12);
  });

  it('V5 grade: ✓ all the places after the given one, ~ some, ✗ none; the given name never counts', () => {
    const q: NamesSequenceQuestion = {
      kind: 'sequence',
      index: 0,
      notes: [],
      cards: ['B', 'C', 'D', 'E'],
      answer: ['A', 'B', 'C', 'D'],
      partialFromOne: true,
      given: 'A',
      direction: 'up',
    };
    const fit = { ...q, notes: q.answer.map((l) => ({ note: { letter: l, accidental: 0 }, octave: 4 })) } as never;
    expect(gradeAnswer(fit, { names: ['A', 'B', 'C', 'D'] }).result).toBe('correct');
    expect(gradeAnswer(fit, { names: ['A', 'B', 'D', 'C'] }).result).toBe('partial');
    // only the given name in its place: nothing right
    expect(gradeAnswer(fit, { names: ['A', 'C', 'D', 'E'] }).result).toBe('wrong');
    expect(answerFits(fit, { names: ['A', 'B', 'C', 'D'] })).toBe(true);
    // the given name stays first; a card is used once
    expect(answerFits(fit, { names: ['B', 'A', 'C', 'D'] })).toBe(false);
    expect(answerFits(fit, { names: ['A', 'B', 'B', 'D'] })).toBe(false);
  });

  it('putting the cards in the order of the names from the Dó does not get the montage right', () => {
    let right = 0;
    let all = 0;
    for (const questions of rounds('T2.5', 3)) {
      for (const q of of<NamesSequenceQuestion>(questions, 'V5')) {
        const sorted = [...q.cards].sort((a, b) => NAMES.indexOf(a) - NAMES.indexOf(b)).slice(0, q.answer.length - 1);
        all++;
        if (gradeAnswer(q, { names: [q.given, ...sorted] }).result === 'correct') right++;
      }
    }
    // far from systematic: about one in five, the runs that go up from inside the line by chance
    expect(right / all).toBeLessThan(0.25);
  });

  it('records C06, by eye; the given name of V5 is no evidence of its own', () => {
    for (const level of [1, 2, 3]) {
      for (const q of rounds('T2.5', level)[0]!) {
        expect(q.competencies).toEqual(['C06']);
        expect(q.modality).toBe('visual');
      }
    }
  });
});

describe('T2.6 · Os nomes se repetem (O12, O13)', () => {
  const STARTS = ['C3', 'E3', 'F3', 'B3'];
  const keysNamed = (view: FindQuestion['keyboard'], letter: string) =>
    whitesOf({ keyboard: view }).filter((k) => letterOf(k) === letter);

  for (const level of [1, 2]) {
    it(`level ${level}: keeps the recipe and the balance; 15 white keys from Dó3, Mi3, Fá3 or Si3, no names`, () => {
      expectRounds('T2.6', level);
      for (const questions of rounds('T2.6', level).slice(0, 100)) {
        for (const { question } of questions) {
          const view = (question as FindQuestion | KeyChoiceQuestion).keyboard;
          expect(STARTS).toContain(`${view.first.note.letter}${view.first.octave}`);
          expect(view.whiteKeys).toBe(15);
          expect(view.labels).toBe(false);
        }
      }
    });
  }

  it('R1: the next key with the name, exactly 7 white keys away, the way asked; only ways that have one', () => {
    for (const level of [1, 2]) {
      const seen = new Set<string>();
      for (const questions of rounds('T2.6', level)) {
        for (const q of of<FindQuestion>(questions, 'R1')) {
          const p = q.prompt as { type: string; letter: string; direction: 'up' | 'down'; nearest?: boolean };
          expect(p).toMatchObject({ type: 'octave', nearest: true });
          const [ref] = q.keyboard.lit;
          expect(letterOf(ref!)).toBe(p.letter);
          const whites = whitesOf(q);
          const target = q.targets[0]!;
          expect(q.targets).toHaveLength(1);
          expect(letterOf(target)).toBe(p.letter);
          expect(whites.indexOf(target) - whites.indexOf(ref!)).toBe(p.direction === 'up' ? 7 : -7);
          expect(target - ref!).toBe(p.direction === 'up' ? 12 : -12);
          // the right one ✓; any other key with the name, farther, ✗
          expect(gradeAnswer(q, { keys: [target] }).result).toBe('correct');
          for (const other of keysNamed(q.keyboard, p.letter).filter((k) => k !== target && k !== ref)) {
            expect(gradeAnswer(q, { keys: [other] }).result).toBe('wrong');
          }
          seen.add(`${p.letter}-${p.direction}-${whites.indexOf(ref!)}`);
        }
        const r1 = of<FindQuestion>(questions, 'R1').map((q) => (q.prompt as { direction: string }).direction);
        // both ways in every round
        expect(new Set(r1).size).toBe(2);
      }
      const names = new Set([...seen].map((k) => k.split('-')[0]));
      expect([...names].sort()).toEqual(level === 1 ? ['C', 'G'] : [...ALL_7].sort());
      // the lit key at more than a few places of the keyboard
      expect(new Set([...seen].map((k) => k.split('-')[2])).size).toBeGreaterThanOrEqual(level === 1 ? 4 : 8);
    }
  });

  it('R1 (review of 20/12): names, ways and lit places balanced; for the start name, a farther key or one key each way', () => {
    for (const level of [1, 2]) {
      const names = new Map<string, number>();
      const ways = new Map<string, number>();
      const thirds = [0, 0, 0];
      let farther = 0;
      let bothWays = 0;
      let canFar = 0;
      let all = 0;
      let atTheEnd = 0;
      for (const questions of rounds('T2.6', level)) {
        for (const q of of<FindQuestion>(questions, 'R1')) {
          const p = q.prompt as { letter: string; direction: 'up' | 'down' };
          const ref = q.keyboard.lit[0]!;
          const same = keysNamed(q.keyboard, p.letter);
          const way = same.filter((k) => (p.direction === 'up' ? k > ref : k < ref));
          all++;
          names.set(p.letter, (names.get(p.letter) ?? 0) + 1);
          ways.set(p.direction, (ways.get(p.direction) ?? 0) + 1);
          thirds[Math.floor((whitesOf(q).indexOf(ref) * 3) / 15)]!++;
          if (same.length === 3) canFar++;
          if (same.some((k) => k < ref) && same.some((k) => k > ref)) bothWays++;
          if (way.length > 1) {
            farther++;
            // only the name the keyboard starts on is there 3 times
            expect(q.keyboard.first.note.letter).toBe(p.letter);
          }
          const end = p.direction === 'up' ? same.at(-1)! : same[0]!;
          if (gradeAnswer(q, { keys: [end] }).result === 'correct') atTheEnd++;
        }
      }
      // every name about the same share: in O12 the Dó no longer over the Sol
      const shares = [...names.values()].map((n) => n / all);
      expect(Math.max(...shares) - Math.min(...shares)).toBeLessThan(level === 1 ? 0.04 : 0.05);
      expect(Math.abs(ways.get('up')! / all - 0.5)).toBeLessThan(0.03);
      for (const t of thirds) expect(t / all).toBeGreaterThan(0.2);
      // the items with 3 keys of the name: a farther key the way asked, or one key each way (the
      // way decides), about a third of the start name's items each, and more from any stretch
      expect(farther / canFar).toBeGreaterThan(0.3);
      expect(bothWays / canFar).toBeGreaterThan(0.3);
      // with 2 keys of a name, the other one is the answer: a limit of the 15-key stretches,
      // documented; the key at the end is not always it
      expect(atTheEnd / all).toBeLessThan(0.85);
    }
  });

  it('R2 O12: one 2 and one 3 in every round; a 3 only for the Dó on Dó3–Dó5', () => {
    for (const questions of rounds('T2.6', 1)) {
      const r2 = of<KeyChoiceQuestion>(questions, 'R2');
      expect(r2.map((q) => q.options[q.correctIndex]).sort()).toEqual(['2', '3']);
      for (const q of r2) {
        expect(q.ask).toBe('countNotes');
        expect(['C', 'G']).toContain(q.letter);
        const count = keysNamed(q.keyboard, q.letter!).length;
        expect(String(count)).toBe(q.options[q.correctIndex]);
        if (count === 3) expect([q.letter, q.keyboard.first.note.letter]).toEqual(['C', 'C']);
      }
    }
  });

  it('R2 O13: 2–1 alternating by round, the count right, and Dó, Mi, Fá and Si both 2 and 3', () => {
    const answersOf = new Map<string, Set<string>>();
    let twoMore = 0;
    for (const [i, questions] of rounds('T2.6', 2).entries()) {
      const r2 = of<KeyChoiceQuestion>(questions, 'R2');
      const answers = r2.map((q) => q.options[q.correctIndex]!);
      expect(answers.filter((a) => a === '2').length).toBeGreaterThanOrEqual(1);
      expect(answers.filter((a) => a === '3').length).toBeGreaterThanOrEqual(1);
      if (answers.filter((a) => a === '2').length === 2 && i < 40) twoMore++;
      for (const q of r2) {
        const answer = q.options[q.correctIndex]!;
        expect(String(keysNamed(q.keyboard, q.letter!).length)).toBe(answer);
        answersOf.set(q.letter!, (answersOf.get(q.letter!) ?? new Set()).add(answer));
      }
    }
    // the extra one alternates: about half the rounds each way
    expect(twoMore).toBeGreaterThan(10);
    expect(twoMore).toBeLessThan(30);
    for (const name of ['C', 'E', 'F', 'B']) expect([...answersOf.get(name)!].sort()).toEqual(['2', '3']);
    for (const name of ['D', 'G', 'A']) expect([...answersOf.get(name)!]).toEqual(['2']);
  });

  it('R2 (review of 20/12): the name alone tells the count less often; the start of the keyboard does, by the geometry', () => {
    for (const level of [1, 2]) {
      let byName = 0;
      let byStart = 0;
      let all = 0;
      for (const questions of rounds('T2.6', level)) {
        for (const q of of<KeyChoiceQuestion>(questions, 'R2')) {
          all++;
          // "Dó, Mi, Fá or Si are 3" (in O12, "the Dó is 3")
          const guess = (level === 1 ? ['C'] : ['C', 'E', 'F', 'B']).includes(q.letter!) ? '3' : '2';
          if (guess === q.options[q.correctIndex]) byName++;
          // the name the keyboard starts on is the one there 3 times: a structural way, kept
          if ((q.letter === q.keyboard.first.note.letter ? '3' : '2') === q.options[q.correctIndex]) byStart++;
        }
      }
      // before the review: about 81% (O12) and 80% (O13); now about 72% and 67%
      expect(byName / all, `level ${level}`).toBeLessThan(0.75);
      expect(byStart / all).toBe(1);
    }
  });

  it('R3: select all the keys with the name, nothing tells how many; ✓ exact, ~ some with none wrong, ✗ any wrong', () => {
    for (const level of [1, 2]) {
      const counts = new Set<number>();
      for (const questions of rounds('T2.6', level)) {
        for (const q of of<FindQuestion>(questions, 'R3')) {
          const letter = (q.prompt as { letter: string }).letter;
          expect(q).toMatchObject({ multiSelect: true, taps: 1, prompt: { type: 'allNotes' } });
          expect(q.targets).toEqual(keysNamed(q.keyboard, letter));
          counts.add(q.targets.length);
          const other = whitesOf(q).find((k) => letterOf(k) !== letter)!;
          expect(gradeAnswer(q, { keys: [...q.targets] }).result).toBe('correct');
          expect(gradeAnswer(q, { keys: [...q.targets].reverse() }).result).toBe('correct');
          expect(gradeAnswer(q, { keys: [q.targets[0]!] }).result).toBe('partial');
          expect(gradeAnswer(q, { keys: [...q.targets, other] }).result).toBe('wrong');
          expect(gradeAnswer(q, { keys: [q.targets[0]!, other] }).result).toBe('wrong');
          // never empty, never a key twice, only keys of the keyboard
          expect(answerFits(q, { keys: [] })).toBe(false);
          expect(answerFits(q, { keys: [q.targets[0]!, q.targets[0]!] })).toBe(false);
          expect(answerFits(q, { keys: [20] })).toBe(false);
          expect(answerFits(q, { keys: [q.targets[0]!] })).toBe(true);
        }
        expect(of(questions, 'R3').length).toBeLessThanOrEqual(3);
      }
      expect([...counts].sort()).toEqual([2, 3]);
    }
  });

  it('records C07; C06 too where the name is asked with no key of it marked (R2, R3); by eye', () => {
    for (const level of [1, 2]) {
      for (const q of rounds('T2.6', level)[0]!) {
        expect(q.competencies).toEqual(q.family === 'R1' ? ['C07'] : ['C07', 'C06']);
        expect(q.modality).toBe('visual');
        expect(q.objectiveCompetencies).toEqual(['C07']);
      }
    }
  });
});

describe('T2.7 · Ouça e descubra as notas (O14, O15, O16)', () => {
  const W = 'CDEFGAB';
  /** Steps between names, -1, 0 or 1 (Si–Dó included). */
  const stepsOf = (names: readonly string[]) =>
    names.slice(1).map((n, j) => {
      const d = W.indexOf(n) - W.indexOf(names[j]!);
      return d === 6 ? -1 : d === -6 ? 1 : d;
    });
  const legal = (names: readonly string[]) => stepsOf(names).every((d) => Math.abs(d) <= 1);
  const namesOf = (o: unknown) => (o as { value: string[] }).value;
  const heardNames = (q: ListenQuestion) => q.melodyKeys!.map((k) => letterOf(k)!);
  const repeatsIn = (n: readonly string[]) => stepsOf(n).includes(0);
  const turnsIn = (n: readonly string[]) => {
    const s = stepsOf(n).filter((d) => d !== 0);
    return s.some((d, j) => j > 0 && d !== s[j - 1]);
  };

  /** How many melodies of the same length and kind (repeat, turn) start on that key, inside Dó4–Si5. */
  const kindFrom = (keys: readonly number[], names: readonly string[]) => {
    const whites = Array.from({ length: 24 }, (_, i) => 60 + i).filter((k) => letterOf(k) !== undefined);
    let walks = [[whites.indexOf(keys[0]!)]];
    for (let n = 1; n < keys.length; n++) {
      walks = walks.flatMap((w) =>
        [-1, 0, 1].map((d) => [...w, w.at(-1)! + d]).filter((x) => x.at(-1)! >= 0 && x.at(-1)! < 14),
      );
    }
    const kind = (n: readonly string[]) => `${repeatsIn(n)}:${turnsIn(n)}`;
    return walks.filter((w) => kind(w.map((p) => W[p % 7]!)) === kind(names)).length;
  };

  // the slowest draws of T2 (melodies that fit the rules), drawn before the tests as in T6
  beforeAll(() => [1, 2, 3].forEach((level) => rounds('T2.7', level)), 600_000);

  for (const level of [1, 2, 3]) {
    it(`level ${level}: keeps the recipe and the balance`, () => expectRounds('T2.7', level));
  }

  it('the sound: 0.45 s a note and 0.10 s between, piano, Dó4–Si5 white keys, heard to its end before answering', () => {
    expect(t2Sound([0, 0, 1]).events).toEqual([
      { at: 0, duration: 0.45, gain: 0.8, pitch: 'C4', instrument: 'piano' },
      { at: 0.55, duration: 0.45, gain: 0.8, pitch: 'C4', instrument: 'piano' },
      { at: 1.1, duration: 0.45, gain: 0.8, pitch: 'D4', instrument: 'piano' },
    ]);
    for (const level of [1, 2, 3]) {
      for (const questions of rounds('T2.7', level).slice(0, 100)) {
        for (const { question } of questions) {
          const heard =
            question.kind === 'sequence'
              ? (question as HeardSequenceQuestion).heard
              : (question as ListenQuestion).sounds[0]!;
          const keys = heard.events.map((e) => midiOf(parsePitchedNote(e.pitch!)));
          for (const k of keys) {
            expect(k).toBeGreaterThanOrEqual(60);
            expect(k).toBeLessThanOrEqual(83);
            expect(isBlackKey(k)).toBe(false);
          }
          if (question.kind === 'sequence') {
            expect(question.notes.map(midiOf)).toEqual(keys);
          } else {
            const q = question as ListenQuestion;
            expect(q).toMatchObject({ mustHear: true, replayAfterAnswer: true });
            expect(q.sounds).toHaveLength(1);
            expect(q.melodyKeys).toEqual(keys);
            expect(q.startLetter).toBe(letterOf(keys[0]!));
          }
        }
      }
    }
  });

  it('O14: 3 notes always the same way, both ways possible; A1 the two ways, A2 the two last names', () => {
    for (const questions of rounds('T2.7', 1)) {
      for (const { question, family } of questions) {
        const q = question as ListenQuestion;
        const heard = heardNames(q);
        const steps = stepsOf(heard);
        expect(heard).toHaveLength(3);
        expect(steps[0]).toBe(steps[1]);
        expect(Math.abs(steps[0]!)).toBe(1);
        // both ways stay in Dó4–Si5
        expect(q.melodyKeys![0]).toBeGreaterThanOrEqual(64);
        expect(q.melodyKeys![0]).toBeLessThanOrEqual(79);
        if (family === 'A1') {
          expect(q.prompt).toBe('whichNames');
          const options = q.options.map(namesOf);
          expect(options[q.correctIndex]).toEqual(heard);
          expect(options.map((o) => stepsOf(o)[0]).sort()).toEqual([-1, 1]);
          for (const o of options) expect(o[0]).toBe(heard[0]);
        } else {
          expect(q.prompt).toBe('lastName');
          expect(namesOf(q.options[q.correctIndex])).toEqual([heard[2]]);
          const ends = q.options.map((o) => namesOf(o)[0]!);
          expect(new Set(ends).size).toBe(2);
        }
      }
    }
  });

  it('O15 (review of 20/12): 3 or 4 notes with a repeat, a turn or both, length not tied to kind; both in a round', () => {
    const plans = new Set<string>();
    for (const questions of rounds('T2.7', 2)) {
      const heard = questions.map((q) => heardNames(q.question as ListenQuestion));
      expect(heard.some(repeatsIn)).toBe(true);
      expect(heard.some(turnsIn)).toBe(true);
      for (const { question, family } of questions) {
        const q = question as ListenQuestion;
        const names = heardNames(q);
        expect([3, 4]).toContain(names.length);
        expect(legal(names)).toBe(true);
        if (family === 'A1') {
          plans.add(`${names.length}:${repeatsIn(names)}:${turnsIn(names)}`);
          const options = q.options.map(namesOf);
          expect(options[q.correctIndex]).toEqual(names);
          expect(new Set(options.map((o) => o.join())).size).toBe(options.length);
          for (const o of options) {
            expect(o).toHaveLength(names.length);
            expect(o[0]).toBe(names[0]);
            expect(legal(o)).toBe(true);
            // all of the same kind, so the kind never tells the answer
            expect([repeatsIn(o), turnsIn(o)]).toEqual([repeatsIn(names), turnsIn(names)]);
          }
          // 2 only where only 2 melodies of that kind exist from that key (3 notes that turn, or
          // a start at the edge of Dó4–Si5): never a distractor of another kind
          if (options.length === 2) expect(kindFrom(q.melodyKeys!, names)).toBe(2);
          else expect(options).toHaveLength(3);
        } else {
          // A3: one name hidden after the first, inside or at the end; every name that fits
          expect(q.prompt).toBe('missingName');
          const gap = q.gapNames!.indexOf(null);
          expect(gap).toBeGreaterThan(0);
          expect(q.gapNames!.filter((n) => n === null)).toHaveLength(1);
          q.gapNames!.forEach((n, i) => i !== gap && expect(n).toBe(names[i]));
          const options = q.options.map((o) => namesOf(o)[0]!);
          expect(options[q.correctIndex]).toBe(names[gap]);
          expect([2, 3]).toContain(options.length);
          expect(stepsOf(options).every((d) => d === 1)).toBe(true);
          for (const o of options) expect(legal(names.map((n, i) => (i === gap ? o : n)))).toBe(true);
          // no other name fits: the options are all of them
          const fits = [...W].filter((o) => legal(names.map((n, i) => (i === gap ? o : n))));
          expect(fits.sort()).toEqual([...options].sort());
        }
      }
    }
    // the 5 plans: 3 notes repeat, 3 turn, 4 repeat, 4 turn, 4 both
    expect([...plans].sort()).toEqual(['3:false:true', '3:true:false', '4:false:true', '4:true:false', '4:true:true']);
  });

  it('O15 A3: hidden notes inside and at the end; the right place balanced apart for 2 and for 3 options', () => {
    const places = new Map<number, number[]>();
    let inside = 0;
    let atEnd = 0;
    for (const questions of rounds('T2.7', 2)) {
      for (const q of of<ListenQuestion>(questions, 'A3')) {
        const gap = q.gapNames!.indexOf(null);
        if (gap === q.gapNames!.length - 1) atEnd++;
        else inside++;
        const k = q.options.length;
        places.set(k, places.get(k) ?? Array.from({ length: k }, () => 0));
        places.get(k)![q.correctIndex]!++;
      }
    }
    expect(inside).toBeGreaterThan(0);
    expect(atEnd).toBeGreaterThan(0);
    for (const [k, count] of places) {
      const total = count.reduce((a, b) => a + b, 0);
      for (const c of count) expect(Math.abs(c / total - 1 / k), `${k} options`).toBeLessThan(0.06);
    }
    expect([...places.keys()].sort()).toEqual([2, 3]);
  });

  it('O16 A4: 4–5 notes, first name given, bank of 7 reusable; a repeat, a turn and the Si–Dó in every round', () => {
    for (const questions of rounds('T2.7', 3)) {
      const a4 = of<HeardSequenceQuestion>(questions, 'A4');
      expect(a4.some((q) => repeatsIn(q.answer))).toBe(true);
      expect(a4.some((q) => turnsIn(q.answer))).toBe(true);
      expect(
        a4.some((q) =>
          stepsOf(q.answer).some((d, j) => d !== 0 && 'BC'.includes(q.answer[j]!) && 'BC'.includes(q.answer[j + 1]!)),
        ),
      ).toBe(true);
      for (const q of a4) {
        expect([4, 5]).toContain(q.answer.length);
        expect(legal(q.answer)).toBe(true);
        expect(q).toMatchObject({ given: q.answer[0], reusableCards: true, partialFromOne: true, cards: [...W] });
        // ✓ all the places after the given one; ~ some; ✗ none; the given one never counts
        expect(gradeAnswer(q, { names: q.answer }).result).toBe('correct');
        const wrongAt = (i: number) => W[(W.indexOf(q.answer[i]!) + 3) % 7]!;
        const oneRight = q.answer.map((n, i) => (i <= 1 ? n : wrongAt(i)));
        expect(gradeAnswer(q, { names: oneRight as never }).result).toBe('partial');
        const noneRight = q.answer.map((n, i) => (i === 0 ? n : wrongAt(i)));
        expect(gradeAnswer(q, { names: noneRight as never }).result).toBe('wrong');
        // a name used twice is fine; another first name is not
        expect(answerFits(q, { names: q.answer.map((n, i) => (i === 0 ? n : q.answer[0]!)) as never })).toBe(true);
        expect(answerFits(q, { names: [wrongAt(0), ...q.answer.slice(1)] as never })).toBe(false);
      }
    }
  });

  it('O16 A5: 3 keys on 8 white keys inside Dó4–Si5, ends the melody could reach, the right one the last', () => {
    for (const questions of rounds('T2.7', 3)) {
      for (const q of of<ListenQuestion>(questions, 'A5')) {
        expect(q.prompt).toBe('lastKey');
        const view = q.keyboard!;
        expect(['C', 'E', 'F', 'B']).toContain(view.first.note.letter);
        const whites = whitesOf({ keyboard: view });
        expect(whites[0]).toBeGreaterThanOrEqual(60);
        expect(whites.at(-1)).toBeLessThanOrEqual(83);
        const first = q.melodyKeys![0]!;
        expect(view.lit).toEqual([first]);
        const keys = q.options.map((o) => (o as { value: number }).value);
        expect([...keys].sort((a, b) => a - b)).toEqual(keys);
        expect(new Set(keys).size).toBe(3);
        expect(keys[q.correctIndex]).toBe(q.melodyKeys!.at(-1));
        for (const k of keys) {
          expect(whites).toContain(k);
          expect(Math.abs(whites.indexOf(k) - whites.indexOf(first))).toBeLessThanOrEqual(q.melodyKeys!.length - 1);
        }
      }
    }
  });

  it('no answer without listening: what the options, the keyboard or the first note show', () => {
    const rates: Record<string, [number, number]> = {};
    const add = (k: string, ok: boolean) => {
      rates[k] ??= [0, 0];
      rates[k][1]++;
      if (ok) rates[k][0]++;
    };
    for (const level of [2, 3]) {
      for (const questions of rounds('T2.7', level)) {
        for (const { question, family } of questions) {
          if (family === 'A1') {
            const q = question as ListenQuestion;
            const opts = q.options.map(namesOf);
            const best = (f: (o: string[]) => number) => {
              const v = opts.map(f);
              return v.indexOf(Math.max(...v)) === q.correctIndex;
            };
            const span = (o: string[]) => {
              let at = 0;
              let lo = 0;
              let hi = 0;
              for (const d of stepsOf(o)) {
                at += d;
                lo = Math.min(lo, at);
                hi = Math.max(hi, at);
              }
              return hi - lo;
            };
            const count = (o: string[], f: (d: number) => boolean) => stepsOf(o).filter(f).length;
            add(
              `O${13 + level} most repeats`,
              best((o) => count(o, (d) => d === 0)),
            );
            add(
              `O${13 + level} fewest repeats`,
              best((o) => -count(o, (d) => d === 0)),
            );
            add(`O${13 + level} widest`, best(span));
            add(
              `O${13 + level} narrowest`,
              best((o) => -span(o)),
            );
            add(
              `O${13 + level} ends near the start`,
              best((o) => -Math.abs(stepsOf(o).reduce((a, b) => a + b, 0))),
            );
            add(`O${13 + level} first option`, q.correctIndex === 0);
          }
          if (family === 'A3') add('A3 the repeated name', (question as ListenQuestion).correctIndex === 1);
          if (family === 'A5') {
            const q = question as ListenQuestion;
            const first = q.keyboard!.lit[0]!;
            const away = q.options.map((o) => Math.abs((o as { value: number }).value - first));
            add('A5 nearest the lit key', away.indexOf(Math.min(...away)) === q.correctIndex);
            add('A5 the highest', q.correctIndex === 2);
          }
          if (family === 'A4') {
            const q = question as NamesSequenceQuestion;
            const up = q.answer.map((_, i) => W[(W.indexOf(q.given) + i) % 7]!);
            add('A4 up from the given name', gradeAnswer(q, { names: up as never }).result === 'correct');
          }
        }
      }
    }
    for (const [k, [hit, all]] of Object.entries(rates)) {
      // 3 options: about a third; nothing near half
      expect(hit / all, k).toBeLessThan(k.startsWith('A4') ? 0.1 : 0.42);
    }
  }, 30000);

  it('records C02 and C06, by ear, with the C02 of the objective', () => {
    for (const level of [1, 2, 3]) {
      for (const q of rounds('T2.7', level)[0]!) {
        expect(q.competencies).toEqual(['C02', 'C06']);
        expect(q.modality).toBe('auditory');
        expect(q.objectiveCompetencies).toEqual(['C02']);
      }
    }
  });
});

describe('T2.8 · Revisão (O17, O18)', () => {
  for (const level of [1, 2]) {
    it(`level ${level}: one question of each family, kept with its origin, its competencies and its modality`, () => {
      expectRounds('T2.8', level);
      for (const questions of rounds('T2.8', level)) {
        expect(new Set(questions.map((q) => q.family)).size).toBe(10);
        for (const q of questions) {
          expect(q.origin).toMatch(/^T2-O(0[1-9]|1[0-6])$/);
          expect(q.objectiveCompetencies).toEqual(T2_OBJECTIVE_COMPETENCIES[q.origin!]);
          expect(q.competencies).toEqual(T2_FAMILY_COMPETENCIES[q.family]);
          expect(q.modality).toBe(q.family.startsWith('A') ? 'auditory' : 'visual');
          // nothing new: the review records only what the origin records
          expect(q.preparatory).toBe(false);
        }
      }
    });
  }

  it('covers the seven parts, listening included, in every round', () => {
    const partOf = (origin: string) => {
      const n = Number(origin.slice(-2));
      return n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 3 : n <= 8 ? 4 : n <= 11 ? 5 : n <= 13 ? 6 : 7;
    };
    for (const level of [1, 2]) {
      for (const questions of rounds('T2.8', level)) {
        expect(new Set(questions.map((q) => partOf(q.origin!))).size).toBe(7);
      }
    }
  });

  it('O18 asks with the hardest version of each: all 7 names, 15 white keys, 4–5 notes heard', () => {
    for (const questions of rounds('T2.8', 2)) {
      for (const { family, question } of questions) {
        if (family === 'R1' || family === 'R3') expect((question as FindQuestion).keyboard.whiteKeys).toBe(15);
        if (family === 'A1') expect([4, 5]).toContain((question as ListenQuestion).melodyKeys!.length);
      }
    }
  });
});
