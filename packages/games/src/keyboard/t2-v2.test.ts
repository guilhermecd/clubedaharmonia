import { readFileSync } from 'node:fs';
import { isBlackKey, keyboard, whiteKeyNote } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
  type FindQuestion,
  type KeyChoiceQuestion,
  type LevelSpec,
  type NameQuestion,
  type TrailQuestion,
  type V2Question,
  answerFits,
  drawLevel,
  drawTrailRoundV2,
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
  targetName,
} from './t2-v2';

const SEEDS = 400;

/* eslint-disable @typescript-eslint/no-explicit-any -- the sheet's YAML */
const YAML = parse(
  readFileSync(
    new URL('../../../../docs/trilha/T2-notas-no-teclado/revisao-v2.0/CONFIGURACAO.yaml', import.meta.url),
    'utf8',
  ),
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

/** Every round of a level for many seeds and the first 4 rounds of a student. */
const rounds = (part: string, level: number): V2Question[][] =>
  Array.from({ length: SEEDS }, (_, i) => drawTrailRoundV2(part, level, i + 1, (i + 1) % 4));

const of = <Q extends TrailQuestion>(questions: readonly V2Question[], family: string) =>
  questions.filter((q) => q.family === family).map((q) => q.question as Q);

function rightAnswer(q: TrailQuestion) {
  if ('correctIndex' in q) return { optionIndex: q.correctIndex };
  if (q.kind === 'find') return { keys: [q.targets[0]!] };
  throw new Error(`no right answer for ${q.kind}`);
}

const whitesOf = (q: { keyboard: { first: Parameters<typeof keyboard>[0]; whiteKeys: number } }) =>
  keyboard(q.keyboard.first, q.keyboard.whiteKeys).flatMap((k) => (k.color === 'white' ? [k.midi] : []));
const letterOf = (midi: number) => whiteKeyNote(midi)?.note.letter;

/** The parts built in this phase so far (4A). */
const BUILT = Object.keys(T2_V2);

describe('T2 v2.0 · checked against the YAML (revisao-v2.0/CONFIGURACAO.yaml)', () => {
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
        expect(spec.objectiveCompetencies).toEqual([sheetLevel(spec.objective).competence]);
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
          expect(q.modality).toBe('visual');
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
        expect(view.whiteKeys).toBe(8);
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
      Array.from({ length: 50 }, (_, s) => drawTrailRoundV2('T2.1', 1, s + 1, round)).filter(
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
    const [q] = of<FindQuestion>(drawTrailRoundV2('T2.2', 1, 5), 'D1');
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
            // 4 names in a row, going round, the lit one among them
            expect(q.options).toEqual([0, 1, 2, 3].map((i) => step(q.options[0]!, i)));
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
