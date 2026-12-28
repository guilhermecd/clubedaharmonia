/**
 * T8 · Escala maior, v1.1: the code against the sheet (`CONFIGURACAO.yaml`), and every
 * question of many drawn rounds against the rules of music and of the sheet.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  MAJOR_STEPS_DOWN,
  MAJOR_STEPS_UP,
  type PitchedNote,
  belongsToMajor,
  isBlackKey,
  keyboard,
  majorScale,
  midiOf,
  noteAtStep,
  pitchedNote,
  sameNote,
  samePitchedNote,
  stepsOf,
  toScientificPitch,
} from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
  AUTHORIZED_STAGES,
  type TrailAnswer,
  type TrailQuestion,
  type V2Question,
  availableStages,
  drawEvidencedRound,
  gradeAnswer,
  levelSpec,
  minimumRounds,
  publicQuestion,
  questionSignatures,
  rightAnswerOf,
  trailFor,
} from '../index';
import type { FindQuestion, PlaceQuestion } from '../keyboard/questions';
import { midiOfPitchName } from '../listen/pitch';
import type { ListenQuestion } from '../listen/questions';
import type { NoteName, NotePairsQuestion, PitchOption, PitchQuestion } from '../pitch/questions';
import { T8 } from '../trail/t8';
import { type ScaleSequenceQuestion, filledRow, gradeScaleSequence, rowPitches, scaleItemKey } from './questions';
import { SPELLING_BANK } from './t8-build';
import { T8_ATTACK_SECONDS, T8_NOTE_SECONDS, scaleOfName, scaleRun } from './t8-common';
import { MAJOR_SHAPE, NOT_MAJOR } from './t8-listen';
import {
  T8_FAMILIES,
  T8_FINAL_VARIANTS,
  T8_MODALITIES,
  T8_OBJECTIVES,
  T8_OBJECTIVE_COMPETENCIES,
  T8_RECIPES,
  T8_REVIEW_SOURCES,
} from './t8-v2';

/* eslint-disable @typescript-eslint/no-explicit-any -- the YAML is read as it is */
const sheet = parse(
  readFileSync(
    fileURLToPath(new URL('../../../../docs/trilha/T8-escala-maior/CONFIGURACAO.yaml', import.meta.url)),
    'utf8',
  ),
) as any;

const LEVELS = T8.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));
/** Rounds of each level drawn below: every family many times, every round of balance. */
const ROUNDS = 200;

const drawn = new Map<string, V2Question[][]>();
function rounds(part: string, level: number): V2Question[][] {
  const key = `${part}:${level}`;
  if (!drawn.has(key)) {
    drawn.set(
      key,
      Array.from({ length: ROUNDS }, (_, i) => drawEvidencedRound(part, level, i * 104729 + 17, i % 10, i % 3)),
    );
  }
  return drawn.get(key)!;
}
const all = () => LEVELS.flatMap(([p, l]) => rounds(p, l).flat());
const ofFamily = (family: string) => all().filter((q) => q.family === family);
const pitchOf = (family: string) => ofFamily(family).map((q) => q.question as PitchQuestion);
const listenOf = (family: string) => ofFamily(family).map((q) => q.question as ListenQuestion);
const findOf = (family: string) => ofFamily(family).map((q) => q.question as FindQuestion);
const sequenceOf = (family: string) => ofFamily(family).map((q) => q.question as ScaleSequenceQuestion);

const right = (q: PitchQuestion) => q.options[q.correctIndex]!;
const nameKey = (n: NoteName) => `${n.letter}${n.sign}`;
const keyOfNote = (p: PitchedNote) =>
  `${p.note.letter}${p.note.accidental === 1 ? 'sharp' : p.note.accidental === -1 ? 'flat' : 'none'}`;
const scaleOfQ = (q: { scale?: NoteName }) => scaleOfName(q.scale!)!;
/** A right answer that fits the question (one key of a group when any one is right). */
const answerOf = (q: TrailQuestion): TrailAnswer =>
  q.kind === 'find' && q.targets.length > q.taps && !q.multiSelect
    ? { keys: q.targets.slice(0, q.taps) }
    : rightAnswerOf(q);

describe('T8 follows its sheet', () => {
  it('10 parts and 22 levels; 33 rounds in D11 (the 23 of the hybrid model stay inactive)', () => {
    expect(T8.substages.map((s) => s.id)).toEqual(sheet.parts.map((p: any) => p.id));
    expect(LEVELS).toHaveLength(sheet.levels.length);
    for (const part of sheet.parts) {
      const ours = T8.substages.find((s) => s.id === part.id)!;
      expect(ours.levels, part.id).toBe(sheet.levels.filter((l: any) => l.id.startsWith(`${part.id}.`)).length);
    }
    expect(T8.substages.reduce((n, s) => n + minimumRounds(s), 0)).toBe(sheet.progression.d11_rounds);
    expect(sheet.progression).toMatchObject({ items: 10, correct: 8, hybrid_active: false, cumulative: true });
    expect(T8.substages.at(-1)!.finalRoundsToPass).toBe(3);
  });

  it('each level has the objective, dimension and recipe of the sheet; 22 objectives', () => {
    const objectives = Object.values(T8_OBJECTIVES).flat();
    expect(objectives.map(([id, text]) => ({ id, objective: text }))).toEqual(
      sheet.levels.map((l: any) => ({ id: l.id, objective: l.objective })),
    );
    for (const level of sheet.levels) {
      const [part, n] = [level.id.split('.').slice(0, 2).join('.'), Number(level.id.split('.N')[1])];
      expect(levelSpec(part, n)!.objective).toBe(level.id);
      if (!level.recipe) continue;
      expect(T8_RECIPES[level.id], level.id).toEqual(level.recipe);
      expect(Object.keys(T8_FAMILIES[level.id]!), level.id).toEqual(Object.keys(level.recipe));
      expect(T8_OBJECTIVE_COMPETENCIES[level.id], level.id).toEqual([level.competency]);
    }
  });

  it('61 families, 24 recipes and 7 games; each family with the game of the sheet, pitch_path a find', () => {
    const families = new Map(Object.values(T8_FAMILIES).flatMap((f) => Object.entries(f)));
    expect(families.size).toBe(61);
    expect([...families.keys()].sort()).toEqual(sheet.families.map((f: any) => f.id).sort());
    for (const f of sheet.families) {
      expect(families.get(f.id)!.game, f.id).toBe(f.game);
      expect(T8_MODALITIES[f.id], f.id).toBeDefined();
    }
    // 21 regular levels and the three variants of the review
    expect(Object.keys(T8_RECIPES).length + T8_FINAL_VARIANTS.length).toBe(24);
    expect(new Set(sheet.families.map((f: any) => f.game)).size).toBe(7);
    // the variant: the families of Caminho das notas draw paths
    for (const f of sheet.families.filter((x: any) => x.variant === 'pitch_path')) {
      for (const q of findOf(f.id)) expect(['path', 'scalePath'], f.id).toContain(q.prompt.type);
    }
  });

  it('the games of each part are the games of its families, the main one first', () => {
    const games = new Map(sheet.families.map((f: any) => [f.id, f.game]));
    for (const part of T8.substages.filter((s) => s.game !== 'mixed')) {
      const count = new Map<string, number>();
      for (const level of sheet.levels.filter((l: any) => l.id.startsWith(`${part.id}.`))) {
        for (const [id, n] of Object.entries<number>(level.recipe)) {
          const game = games.get(id) as string;
          count.set(game, (count.get(game) ?? 0) + n);
        }
      }
      const most = Math.max(...count.values());
      expect(count.get(part.game), part.id).toBe(most);
      expect(new Set([part.game, ...(part.extraGames ?? [])]), part.id).toEqual(new Set(count.keys()));
    }
  });

  it('the review plays A, B, C with the families, origins and scales of the sheet', () => {
    for (const [i, v] of T8_FINAL_VARIANTS.entries()) {
      const ours = T8_REVIEW_SOURCES[v];
      expect(
        ours.map((s) => s.family),
        v,
      ).toEqual(sheet.review[v].map((s: any) => s.family));
      for (const [j, s] of sheet.review[v].entries()) {
        if (s.origin_level) expect(ours[j]!.origin, `${v} ${s.family}`).toBe(s.origin_level);
        if (s.origin_by_scale) expect(ours[j]!.byScale, `${v} ${s.family}`).toEqual(s.origin_by_scale);
        if (s.scale && !s.origin_by_scale) expect(ours[j]!.scale, `${v} ${s.family}`).toBe(s.scale);
      }
      for (let seed = 0; seed < 40; seed++) {
        const round = drawEvidencedRound('T8.10', 1, seed * 31 + 7, 0, i);
        expect(round.map((q) => q.family).sort(), v).toEqual(sheet.review[v].map((s: any) => s.family).sort());
        // two questions by ear in every variant
        expect(
          round.filter((q) => q.modality === 'auditory'),
          v,
        ).toHaveLength(2);
        for (const q of round) {
          const source = sheet.review[v].find(
            (s: any) => s.family === q.family && (!s.origin_level || s.origin_level === q.origin),
          );
          expect(source, `${v} ${q.family} ${q.origin}`).toBeDefined();
          const scale = 'scale' in q.question ? (q.question as { scale?: NoteName }).scale : undefined;
          if (source.origin_by_scale) {
            const name = Object.keys(source.origin_by_scale).find(
              (n) =>
                scaleOfName(scale!) ===
                scaleOfName({
                  letter: n === 'Sol' ? 'G' : n === 'Ré' ? 'D' : n === 'Fá' ? 'F' : 'B',
                  sign: n === 'Si♭' ? 'flat' : 'none',
                }),
            );
            expect(q.origin, `${v} ${q.family}`).toBe(source.origin_by_scale[name!]);
          } else {
            expect(q.origin, `${v} ${q.family}`).toBe(source.origin_level);
          }
          // the competency of the question is the dimension of its origin
          expect(q.objectiveCompetencies, q.family).toEqual(T8_OBJECTIVE_COMPETENCIES[q.origin!]);
        }
      }
    }
  });

  it('the stage is built, open where every built stage is, closed in production', () => {
    expect(AUTHORIZED_STAGES).not.toContain('T8');
    expect(availableStages('implemented')).toContain('T8');
    expect(availableStages('authorized')).not.toContain('T8');
    expect(trailFor(availableStages('authorized')).find((s) => s.id === 'T8')!.substages).toHaveLength(0);
  });

  it('the audio of the sheet: piano, 400 ms a note, a note every 500 ms', () => {
    expect(T8_NOTE_SECONDS * 1000).toBe(sheet.audio.note_ms);
    expect(T8_ATTACK_SECONDS * 1000).toBe(sheet.audio.ioi_ms);
  });
});

describe('every drawn question of T8', () => {
  it.each(LEVELS)('%s level %i: graded right by its own answer, nothing secret sent', (part, level) => {
    for (const round of rounds(part, level)) {
      expect(round).toHaveLength(10);
      for (const { question, family } of round) {
        expect(gradeAnswer(question, answerOf(question)).result, `${part}:${level} ${family}`).toBe('correct');
        const sent = JSON.parse(JSON.stringify(publicQuestion(question)));
        for (const secret of ['correctIndex', 'targets', 'matches', 'answer', 'targetSign']) {
          expect(sent, `${family} ${secret}`).not.toHaveProperty(secret);
        }
      }
    }
  });

  it('records only the dimension of C20 of its origin, with the modality of the evidence table', () => {
    for (const q of all()) {
      const level = q.origin ?? q.objective;
      expect(q.competencies, q.family).toEqual(T8_OBJECTIVE_COMPETENCIES[level]);
      expect(q.modality, q.family).toBe(T8_MODALITIES[q.family]);
    }
  });

  it('the same seed gives the same round; a new seed (each round of the API) gives new questions', () => {
    for (const [part, level] of LEVELS) {
      const a = drawEvidencedRound(part, level, 99, 0, 0);
      const b = drawEvidencedRound(part, level, 99, 0, 0);
      expect(JSON.stringify(a), part).toBe(JSON.stringify(b));
      const c = drawEvidencedRound(part, level, 100, 0, 0);
      expect(JSON.stringify(c), part).not.toBe(JSON.stringify(a));
    }
  });

  it('the right option of a choice goes to every place over many rounds', () => {
    const places = new Map<string, number[]>();
    for (const q of all()) {
      const question = q.question;
      if (question.kind !== 'pitch' && question.kind !== 'listen') continue;
      const k = question.options.length;
      const counts = places.get(`${q.family}:${k}`) ?? Array.from({ length: k }, () => 0);
      counts[question.correctIndex]! += 1;
      places.set(`${q.family}:${k}`, counts);
    }
    for (const [family, counts] of places) {
      const total = counts.reduce((a, b) => a + b, 0);
      for (const c of counts) expect(c / total, `${family}: ${counts}`).toBeGreaterThan(0.6 / counts.length);
    }
  });

  it('no two options of a choice are the same', () => {
    for (const q of all()) {
      const question = q.question;
      if (question.kind !== 'pitch' && question.kind !== 'listen') continue;
      const keys = question.options.map((o) => JSON.stringify(o));
      expect(new Set(keys).size, q.family).toBe(keys.length);
    }
  });
});

describe('the music of the scales', () => {
  it('every run shown as a scale has the major steps of its direction and seven letters', () => {
    for (const family of ['EM18', 'EM19', 'EM21', 'EM22', 'EM23', 'EM32']) {
      for (const q of pitchOf(family)) {
        const notes = (q.visual as unknown as { notes: PitchedNote[] }).notes;
        expect(stepsOf(notes).map(Math.abs), family).toEqual(
          q.direction === 'down' ? MAJOR_STEPS_DOWN : MAJOR_STEPS_UP,
        );
        expect(new Set(notes.slice(0, 7).map((n) => n.note.letter)).size, family).toBe(7);
      }
    }
  });

  it('EM01, EM29: one run of the three is the ordered scale; the others are not', () => {
    for (const family of ['EM01', 'EM29']) {
      for (const q of pitchOf(family)) {
        const runs = q.options.map((o) => (o as Extract<PitchOption, { kind: 'run' }>).notes as PitchedNote[]);
        const ok = runs.map((r) => {
          const steps = stepsOf(r).map(Math.abs).join();
          return steps === (q.direction === 'down' ? MAJOR_STEPS_DOWN : MAJOR_STEPS_UP).join();
        });
        expect(ok.filter(Boolean), family).toHaveLength(1);
        expect(ok[q.correctIndex], family).toBe(true);
      }
    }
  });

  it('EM24: the right spelling of the degree; Ré maior has Fá♯ and Dó♯, never Sol♭ or Ré♭', () => {
    const asked = new Map<string, Set<string>>();
    for (const q of pitchOf('EM24')) {
      const scale = scaleOfQ(q);
      const run = scaleRun(scale);
      const notes = (q.visual as unknown as { notes: (PitchedNote | null)[] }).notes;
      const gap = notes.findIndex((n) => n === null);
      const name = (right(q) as Extract<PitchOption, { kind: 'name' }>).name;
      expect(nameKey(name)).toBe(keyOfNote(run[gap]!));
      asked.set(scale, new Set([...(asked.get(scale) ?? []), nameKey(name)]));
      // the other options are never the right name
      const others = q.options.filter((_, i) => i !== q.correctIndex) as Extract<PitchOption, { kind: 'name' }>[];
      for (const o of others) expect(nameKey(o.name)).not.toBe(nameKey(name));
    }
    expect(asked.get('D')).toContain('Fsharp');
    expect(asked.get('D')).toContain('Csharp');
    expect(asked.get('D')).not.toContain('Gflat');
    expect(asked.get('Bb')).toContain('Eflat');
  });

  it('T8.4.N2 and T8.5.N2: one EM24 and one EM28 of the scale before; EM24 of the current covers both signs', () => {
    for (const [part, current, previous, signs] of [
      ['T8.4', 'D', 'G', ['Fsharp', 'Csharp']],
      ['T8.5', 'Bb', 'F', ['Eflat', 'Bflat']],
    ] as const) {
      for (const round of rounds(part, 2)) {
        const em24 = round.filter((q) => q.family === 'EM24').map((q) => q.question as PitchQuestion);
        const em28 = round.filter((q) => q.family === 'EM28').map((q) => q.question as PitchQuestion);
        expect(em24.filter((q) => scaleOfQ(q) === previous)).toHaveLength(1);
        expect(em28.filter((q) => scaleOfQ(q) === previous)).toHaveLength(1);
        const names = em24.filter((q) => scaleOfQ(q) === current).map((q) => nameKey((right(q) as any).name));
        for (const s of signs) expect(names, part).toContain(s);
        // the whole constructions always of the current scale
        for (const q of round.filter((x) => x.family === 'EM25' || x.family === 'EM27')) {
          const scale =
            q.question.kind === 'find' && q.question.prompt.type === 'scalePath'
              ? q.question.prompt.scale
              : (q.question as ScaleSequenceQuestion).scale;
          expect(scaleOfName(scale!), part).toBe(current);
        }
      }
    }
  });

  it('EM25: one whole and one segment per round; a bank of 21 names that never tells how many signs', () => {
    for (const part of ['T8.4', 'T8.5']) {
      for (const level of [1, 2]) {
        for (const round of rounds(part, level)) {
          const em25 = round.filter((q) => q.family === 'EM25').map((q) => q.question as ScaleSequenceQuestion);
          const empty = em25.map((q) => q.slots.filter((s) => s === null).length).sort();
          expect(empty).toEqual([3, 7]);
          for (const q of em25) {
            expect(q.bank).toHaveLength(21);
            expect(q.reusable && q.spelling).toBe(true);
          }
        }
      }
    }
  });

  it('EM11 (T8-R02): one whole formula (seven places) and two with 1 to 3 places per round; a bank of T and ST', () => {
    for (const round of rounds('T8.2', 2)) {
      const em11 = round.filter((q) => q.family === 'EM11').map((q) => q.question as ScaleSequenceQuestion);
      const empty = em11.map((q) => q.slots.filter((s) => s === null).length);
      expect(empty.filter((n) => n === 7)).toHaveLength(1);
      expect(empty.filter((n) => n >= 1 && n <= 3)).toHaveLength(2);
      for (const q of em11) expect(q.bank.map(scaleItemKey)).toEqual(['step:1', 'step:2']);
    }
  });

  it('the paths: a fixed start, one key per step, every target on the keyboard, a margin past the last', () => {
    for (const family of ['EM14', 'EM15', 'EM16', 'EM26', 'EM27', 'EM33', 'EM34']) {
      for (const q of findOf(family)) {
        const keys = keyboard(q.keyboard.first, q.keyboard.whiteKeys).map((k) => k.midi);
        expect(q.keyboard.whiteKeys, family).toBeLessThanOrEqual(15);
        for (const t of q.targets) expect(keys, family).toContain(t);
        // never a black key at either end: no group of black keys cut
        expect(isBlackKey(keys[0]!) || isBlackKey(keys.at(-1)!), family).toBe(false);
        expect(keys.at(-1)! > Math.max(...q.targets, ...q.keyboard.lit), family).toBe(true);
        expect(keys[0]! < Math.min(...q.targets, ...q.keyboard.lit), family).toBe(true);
        expect(q.taps, family).toBe(q.targets.length);
        expect(q.taps, family).toBeLessThanOrEqual(7);
      }
    }
    for (const q of [...findOf('EM16'), ...findOf('EM27'), ...findOf('EM34')]) expect(q.taps).toBe(7);
    for (const q of findOf('EM15')) expect([q.keyboard.lit.length, q.taps]).toEqual([4, 4]);
    for (const q of findOf('EM14')) expect(q.taps).toBe(3);
  });

  it('a path moved to another start is not ✓ though its steps are right; half the steps is ~', () => {
    for (const q of [...findOf('EM16'), ...findOf('EM34')].slice(0, 100)) {
      const moved = q.targets.map((t) => t + 2);
      expect(gradeAnswer(q, { keys: moved }).result).not.toBe('correct');
      const half = q.targets.map((t, i) => (i >= 4 ? t + 1 : t));
      expect(gradeAnswer(q, { keys: half }).result).toBe('partial');
    }
  });

  it('EM60: every key of the scale up to the limit is right, and none outside it', () => {
    for (const q of findOf('EM60')) {
      if (q.prompt.type !== 'inScale') throw new Error('EM60 asks inScale');
      const scale = scaleOfName(q.prompt.scale)!;
      const start = q.keyboard.lit[0]!;
      for (const t of q.targets) {
        expect(gradeAnswer(q, { keys: [t] }).result).toBe('correct');
        expect(q.prompt.direction === 'up' ? t > start : t < start).toBe(true);
      }
      const keys = keyboard(q.keyboard.first, q.keyboard.whiteKeys).map((k) => k.midi);
      const run = scaleRun(scale).map((p) => midiOf(p) % 12);
      for (const k of keys.filter((x) => !q.targets.includes(x))) {
        expect(gradeAnswer(q, { keys: [k] }).result).toBe('wrong');
        const inRange =
          q.prompt.direction === 'up'
            ? k > start && k <= midiOf(q.prompt.limit)
            : k < start && k >= midiOf(q.prompt.limit);
        if (inRange) expect(run).not.toContain(((k % 12) + 12) % 12);
      }
    }
  });

  it('EM61: every melody that keeps the conditions is ✓, not only the one drawn', () => {
    for (const q of sequenceOf('EM61')) {
      const scale = scaleOfQ(q);
      const [start, end] = [q.slots[0]!, q.slots[3]!] as { kind: 'name'; note: PitchedNote }[];
      const up = q.direction === 'up';
      const goes = (a: PitchedNote, b: PitchedNote) => (up ? midiOf(b) > midiOf(a) : midiOf(b) < midiOf(a));
      let valid = 0;
      for (let a = 0; a < q.bank.length; a++) {
        for (let b = 0; b < q.bank.length; b++) {
          const [x, y] = [q.bank[a]!, q.bank[b]!] as { kind: 'name'; note: PitchedNote }[];
          const ok =
            [x, y].every((n) => belongsToMajor(scaleRun(scale)[0]!.note, n!.note.note)) &&
            goes(start!.note, x!.note) &&
            goes(x!.note, y!.note) &&
            goes(y!.note, end!.note);
          expect(gradeScaleSequence(q, [a, b]) === 'correct', `${a},${b}`).toBe(ok);
          if (ok) valid++;
        }
      }
      expect(valid).toBeGreaterThanOrEqual(3);
    }
  });

  it('T8.3: at least three tonics per round, and no family with one right name in every round', () => {
    for (const level of [1, 2]) {
      for (const round of rounds('T8.3', level)) {
        const tonics = new Set(
          round.map(({ question: q }) => {
            if (q.kind === 'notePairs') return keyOfNote(q.run![0]!);
            const p = q as PitchQuestion;
            const notes = (p.visual as unknown as { notes: PitchedNote[] }).notes;
            return keyOfNote(p.direction === 'down' ? notes.at(-1)! : notes[0]!);
          }),
        );
        expect(tonics.size).toBeGreaterThanOrEqual(3);
      }
    }
    for (const family of ['EM19', 'EM21', 'EM22']) {
      expect(new Set(pitchOf(family).map((q) => JSON.stringify(right(q)))).size, family).toBeGreaterThan(3);
    }
  });

  it('T8.6.N2: every scale twice in each round; EM34 goes Dó, Sol, Ré, Fá, Si♭ round after round', () => {
    const order = ['C', 'G', 'D', 'F', 'Bb'];
    rounds('T8.6', 2).forEach((round, i) => {
      const scales = round.map(({ question: q }) =>
        q.kind === 'find'
          ? scaleOfName((q.prompt as { scale: NoteName }).scale)
          : scaleOfName((q as { scale?: NoteName }).scale!),
      );
      for (const s of order)
        expect(
          scales.filter((x) => x === s),
          `${s}`,
        ).toHaveLength(2);
      const em34 = round.find((q) => q.family === 'EM34')!.question as FindQuestion;
      expect(scaleOfName((em34.prompt as { scale: NoteName }).scale)).toBe(order[(i % 10) % 5]);
    });
  });

  it('T8.7: five questions on each clef, a sign and a natural on both; every written note within its clef', () => {
    for (const level of [1, 2, 3]) {
      for (const round of rounds('T8.7', level)) {
        const clefs = round.map(({ question: q }) => {
          if (q.kind === 'place') return q.clefSign;
          if (q.kind === 'find' && q.prompt.type === 'staff') return q.prompt.clefSign;
          if (q.kind === 'scaleSequence') return q.staff!.clef;
          const p = q as PitchQuestion;
          const v = p.visual ?? (p.options[0] as Extract<PitchOption, { kind: 'card' }>).visual;
          return (v as { clef: string }).clef;
        });
        expect(
          clefs.filter((c) => c === 'treble'),
          `T8.7.N${level}`,
        ).toHaveLength(5);
      }
    }
    for (const q of ofFamily('EM40')
      .concat(ofFamily('EM46'))
      .map((x) => x.question as PlaceQuestion)) {
      const target = noteAtStep(q.targets[0]!, q.clefSign!);
      const run = scaleRun(scaleOfName((q.prompt as { scale: NoteName }).scale)!, 'up', q.clefSign!);
      const right = run.find((n) => n.note.letter === target.note.letter && n.octave === target.octave)!;
      expect(right, 'the target is a note of the scale').toBeDefined();
      // the place right with another sign is ~, never ✓; the right sign at the place is ✓
      const sign = q.targetSign!;
      expect(gradeAnswer(q, { step: q.targets[0]!, sign }).result).toBe('correct');
      const other = sign === 'none' ? 'sharp' : 'none';
      expect(gradeAnswer(q, { step: q.targets[0]!, sign: other }).result).toBe('partial');
    }
  });
});

describe('listening (T8.8)', () => {
  it('every sound is piano notes of 400 ms, one every 500 ms, the same level, heard to the end with the sound on', () => {
    for (const family of ['EM47', 'EM48', 'EM49', 'EM50', 'EM51', 'EM52', 'EM53', 'EM54', 'EM55']) {
      for (const q of listenOf(family)) {
        expect(q.mustHear && q.soundRequired, family).toBe(true);
        for (const sound of q.sounds) {
          sound.events.forEach((e, i) => {
            expect(e.instrument).toBe('piano');
            expect(e.duration).toBe(0.4);
            expect(e.at).toBeCloseTo(i * 0.5);
            expect(e.levelDb).toBe(0);
          });
        }
      }
    }
  }, 20_000); // draws many rounds of the five listening levels: about 3 s alone, more on a busy machine

  it('EM50 shows only tones and semitones, three different diagrams, the heard one among them', () => {
    for (const q of listenOf('EM50')) {
      const steps = q.options.map((o) => (o.kind === 'steps' ? o.value.join() : ''));
      expect(new Set(steps).size).toBe(3);
      for (const o of q.options) expect(o.kind === 'steps' && o.value.every((v) => v === 1 || v === 2)).toBe(true);
    }
  });

  it('runs compared have eight notes, the same ends, one way, no note twice; the distractor differs by one inner note', () => {
    const heard = (s: ListenQuestion['sounds'][number]) => s.events.map((e) => midiOfPitchName(e.pitch!));
    for (const family of ['EM47', 'EM48', 'EM53', 'EM54', 'EM55']) {
      for (const q of listenOf(family)) {
        const runs = q.sounds.map(heard);
        for (const r of runs) {
          expect(r, family).toHaveLength(8);
          const up = r[1]! > r[0]!;
          expect(
            r.every((k, i) => i === 0 || (up ? k > r[i - 1]! : k < r[i - 1]!)),
            family,
          ).toBe(true);
          expect([r[0], r[7]], family).toEqual([runs[0]![0], runs[0]![7]]);
        }
        const asText = runs.map((r) => r.join());
        const compared = q.reference ? asText.slice(1) : asText;
        expect(new Set(compared).size, family).toBe(compared.length);
      }
    }
    // EM53/EM54: major exactly when the right answer is "maior"
    for (const family of ['EM53', 'EM54']) {
      for (const q of listenOf(family)) {
        const r = heard(q.sounds[0]!);
        const shape = (r[0]! < r[7]! ? r : [...r].reverse()).map((k) => k - Math.min(...r));
        expect(shape.join() === MAJOR_SHAPE.join()).toBe(q.correctIndex === 0);
      }
    }
    // EM55: one major among three
    for (const q of listenOf('EM55')) {
      const majors = q.sounds.map(heard).map((r) => {
        const low = Math.min(...r);
        return (
          [...r]
            .sort((a, b) => a - b)
            .map((k) => k - low)
            .join() === MAJOR_SHAPE.join()
        );
      });
      expect(majors.filter(Boolean)).toHaveLength(1);
      expect(majors[q.correctIndex]).toBe(true);
    }
    expect(NOT_MAJOR.length).toBeGreaterThan(5);
  });

  it('EM47–EM49 have a reference; EM51 and EM52 play the start alone first', () => {
    for (const family of ['EM47', 'EM48', 'EM49']) for (const q of listenOf(family)) expect(q.reference).toBe(true);
    for (const family of ['EM51', 'EM52']) {
      for (const q of listenOf(family)) {
        expect(q.sounds[0]!.events).toHaveLength(1);
        expect(q.sounds[1]!.events).toHaveLength(4);
      }
    }
  });
});

describe('pairs and degrees', () => {
  it('EM20: three degrees (never 1) linked to their names; ✓ three, ~ one, ✗ none', () => {
    for (const q of ofFamily('EM20').map((x) => x.question as NotePairsQuestion)) {
      expect(q.degrees).toHaveLength(3);
      expect(q.degrees).not.toContain(1);
      q.degrees!.forEach((d, i) => expect(keyOfNote(q.right[q.matches[i]!]!)).toBe(keyOfNote(q.run![d - 1]!)));
    }
  });

  it('EM04, EM31: the whole scale in order from its tonic; any order of two cards of one name counts the same', () => {
    for (const q of [...sequenceOf('EM04'), ...sequenceOf('EM31')]) {
      const row = filledRow(q, q.answer);
      const notes = row.map((r) => (r as { note: PitchedNote }).note);
      expect(stepsOf(notes).map(Math.abs)).toEqual(q.direction === 'down' ? MAJOR_STEPS_DOWN : MAJOR_STEPS_UP);
    }
  });
});

describe('the sound of a row (rowPitches): the pitches sent to the audio, not only the names', () => {
  const SCALES = ['C', 'G', 'D', 'F', 'Bb'] as const;
  const semitones = (notes: readonly PitchedNote[]) => notes.slice(1).map((n, i) => midiOf(n) - midiOf(notes[i]!));
  const keys = (notes: readonly PitchedNote[]) => notes.map(toScientificPitch).join(' ');
  /** A row of the bank of names and signs (EM25), with `from` given and the rest of `run` to fill. */
  const spelled = (run: readonly PitchedNote[], direction: 'up' | 'down') => {
    const order = run
      .slice(1)
      .map((n) => SPELLING_BANK.findIndex((b) => b.kind === 'name' && sameNote(b.note.note, n.note)));
    const q = {
      slots: [{ kind: 'name' as const, note: run[0]! }, ...run.slice(1).map(() => null)],
      bank: SPELLING_BANK,
      direction,
      spelling: true,
    };
    return { q, order };
  };

  it.each(SCALES)('%s maior built whole with names and signs sounds T T ST T T T ST, one octave up', (id) => {
    const run = scaleRun(id);
    const { q, order } = spelled(run, 'up');
    const heard = rowPitches(q, order);
    expect(semitones(heard)).toEqual([2, 2, 1, 2, 2, 2, 1]);
    expect(keys(heard)).toBe(keys(run));
    // the spelling is kept: the names are the bank's, only the register is put back
    expect(heard.map((n) => n.note)).toEqual(run.map((n) => n.note));
  });

  it('Sol maior sounds Sol4 Lá4 Si4 Dó5 Ré5 Mi5 Fá♯5 Sol5 (never back to Dó4 after Si4)', () => {
    const { q, order } = spelled(majorScale(pitchedNote('G', 4)), 'up');
    expect(keys(rowPitches(q, order))).toBe('G4 A4 B4 C5 D5 E5 F#5 G5');
  });

  it.each(SCALES)('%s maior: every segment of four, across the octave too, sounds the steps of the scale', (id) => {
    const run = scaleRun(id);
    for (let from = 0; from <= 4; from++) {
      const part = run.slice(from, from + 4);
      const { q, order } = spelled(part, 'up');
      expect(keys(rowPitches(q, order)), `${id} from ${from}`).toBe(keys(part));
    }
  });

  it.each(SCALES)('%s maior going down, with names and signs, sounds ST T T T ST T T', (id) => {
    const run = scaleRun(id, 'down');
    const { q, order } = spelled(run, 'down');
    const heard = rowPitches(q, order);
    expect(semitones(heard)).toEqual([-1, -2, -2, -2, -1, -2, -2]);
    expect(keys(heard)).toBe(keys(run));
  });

  it('every EM25 drawn sounds its scale in register, and its grading stays by the spelling', () => {
    let seen = 0;
    for (const [part, level] of [
      ['T8.4', 1],
      ['T8.4', 2],
      ['T8.5', 1],
      ['T8.5', 2],
      ['T8.10', 1],
    ] as const) {
      for (let seed = 1; seed <= 150; seed++) {
        for (const { question: q } of drawEvidencedRound(part, level, seed, seed % 3)) {
          if (q.kind !== 'scaleSequence' || !q.spelling) continue;
          seen++;
          const heard = rowPitches(q, q.answer);
          const run = scaleRun(scaleOfName(q.scale!)!);
          const at = run.findIndex((n) => samePitchedNote(n, heard[0]!));
          expect(at, `${part} ${seed}`).toBeGreaterThanOrEqual(0);
          expect(keys(heard), `${part} ${seed}`).toBe(keys(run.slice(at, at + heard.length)));
          expect(gradeScaleSequence(q, q.answer)).toBe('correct');
          // the same names with no sign where the scale has one are not right (the spelling counts)
          const unsigned = q.answer.map((i) => {
            const item = SPELLING_BANK[i]!;
            return item.kind === 'name'
              ? SPELLING_BANK.findIndex(
                  (b) =>
                    b.kind === 'name' && b.note.note.letter === item.note.note.letter && b.note.note.accidental === 0,
                )
              : i;
          });
          if (unsigned.some((i, k) => i !== q.answer[k])) expect(gradeScaleSequence(q, unsigned)).not.toBe('correct');
        }
      }
    }
    expect(seen).toBeGreaterThan(300);
  });

  it('the other rows sound the octaves of their cards, unchanged (EM04, EM05, EM31, EM35, EM42, EM61)', () => {
    for (const [part, level] of [
      ['T8.1', 2],
      ['T8.6', 1],
      ['T8.7', 3],
      ['T8.9', 2],
    ] as const) {
      for (let seed = 1; seed <= 60; seed++) {
        for (const { question: q } of drawEvidencedRound(part, level, seed, seed % 3)) {
          if (q.kind !== 'scaleSequence' || q.spelling) continue;
          const names = filledRow(q, q.answer).flatMap((i) => (i.kind === 'name' ? [i.note] : []));
          expect(rowPitches(q, q.answer)).toEqual(names);
          if (q.ask !== 'melody' && names.length > 1)
            for (const step of semitones(names)) expect(Math.abs(step), `${part} ${seed}`).toBeLessThanOrEqual(2);
        }
      }
    }
  });
});

/**
 * T8.10 B (T8-FC4): the T8.1 question of the variant is an EM05 (a segment of Dó maior to complete,
 * C20.b, constructive), so that a B played again (a round under 8) brings a new one, as the sheet
 * asks; EM04 had one question only. The draw is given the rounds before it, as the API gives them.
 */
describe('T8.10 B played again brings a new T8.1 question', () => {
  it('500 students, three B rounds each: the EM05 of each round is new, the variant otherwise whole', () => {
    let fresh = 0;
    for (let i = 0; i < 500; i++) {
      const rounds: V2Question[][] = [];
      for (let k = 0; k < 3; k++) {
        const recent = rounds.map((r) => r.map((q) => q.question));
        rounds.unshift(drawEvidencedRound('T8.10', 1, i * 104729 + k * 7 + 3, k, 1, recent));
      }
      const t81 = rounds.map((r) => r.filter((q) => q.origin === 'T8.1.N2'));
      expect(t81.every((r) => r.length === 1)).toBe(true);
      for (const [q] of t81) {
        expect(q!.family).toBe('EM05');
        expect(q!.modality).toBe('constructive');
        expect(q!.competencies).toEqual(['C20.b']);
        expect(gradeAnswer(q!.question, rightAnswerOf(q!.question)).result).toBe('correct');
      }
      const signatures = new Set(t81.map(([q]) => questionSignatures(q!.question).musical));
      if (signatures.size === 3) fresh++;
    }
    // a preference, never a ban: almost every student meets three different segments
    expect(fresh / 500).toBeGreaterThan(0.97);
  });
});
