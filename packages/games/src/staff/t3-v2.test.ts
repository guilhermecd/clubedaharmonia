import { readFileSync } from 'node:fs';
import { type PitchedNote, diatonicIndex, midiOf, noteAtStep, staffPosition, toScientificPitch } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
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
    'T3-O06': { NM: ['C08', 'C06'], SP: ['C08', 'C06'], PN: ['C09'] },
    'T3-O07': { NM: ['C08', 'C06'], SN: ['C08', 'C06'], PN: ['C09'] },
    'T3-O08': { NM: ['C08', 'C06'], CP: ['C08', 'C01'], PN: ['C09'] },
    'T3-O09': { NM: ['C08', 'C06'], RG: ['C08', 'C07'], PN: ['C09'] },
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
    for (const [level, pool] of [
      [1, T34_N1],
      [2, INSIDE],
    ] as const) {
      for (const questions of rounds('T3.4', level)) {
        for (const q of questions.filter((x) => x.family === 'NM').map((x) => x.question as StaffQuestion)) {
          expect(inPool(q.note, pool)).toBe(true);
          expect(new Set(q.options).size).toBe(4);
          expect(q.options[q.correctIndex]).toBe(q.note.note.letter);
        }
      }
    }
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
    }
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

describe('T3 v2.0 · Ponha na pauta (O06–O09)', () => {
  it.each([
    ['T3.4', 1, T34_N1, 0, ['name', 'name']],
    ['T3.4', 2, INSIDE, 0, ['name', 'register']],
    ['T3.5', 1, T35_N1, -2, ['middleC', 'name', 'name']],
    ['T3.5', 2, ALL_12, -2, ['middleC', 'name', 'register']],
  ] as const)('%s level %i: the reach, a start never right, and the ways of asking', (part, level, pool, low, ways) => {
    const from = new Set<string>();
    let several = 0;
    for (const questions of rounds(part, level)) {
      const pns = questions.filter((x) => x.family === 'PN').map((x) => x.question as PlaceQuestion);
      for (const q of pns) {
        expectPlace(q, pool);
        // only the Dó central needs a ledger line
        expect(q.minStep).toBe(low);
        from.add(q.start > q.targets[0]! ? 'above' : 'below');
        if (q.targets.length > 1) several++;
      }
      const asked = pns.map((q) => (q.prompt.type === 'note' ? (q.prompt.register ?? 'name') : '')).sort();
      expect(asked.map((a) => (a === 'lower' || a === 'higher' ? 'register' : a)).sort()).toEqual([...ways].sort());
    }
    expect([...from].sort()).toEqual(['above', 'below']);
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
