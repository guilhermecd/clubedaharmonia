import { readFileSync } from 'node:fs';
import { ptBR } from '@clube/i18n';
import { describe, expect, it, vi } from 'vitest';
import { parse } from 'yaml';
import {
  type ListenQuestion,
  type SoundSequenceQuestion,
  type StatementQuestion,
  type TrailQuestion,
  type V2Question,
  answerFits,
  drawTrailRoundV2,
  gradeAnswer,
  longestFamilyRun,
  rightAnswerOf,
} from '../index';
import { midiOfPitchName } from './draw';
import {
  PROPERTIES,
  X1_RATIOS,
  X1_SHORT,
  X2_PAIRS,
  T1_SOURCES,
  TEACHING_MOTIFS,
  TIMBRE_CONTRASTS,
  TIMBRE_HIGHEST,
  TIMBRE_LOWEST,
  TIMBRE_STEP,
  TRANSFER_MELODIES,
  BASE_LEVELS_DB,
  CLASS_SECONDS,
  LENGTH_PAIRS,
  LENGTH_TRIOS,
  STEADY_HIGHEST,
  STEADY_LOWEST,
  SUSTAINED,
  SWELL_SECONDS,
  PITCH_GAPS,
  MOVES,
  PITCH_NOTE_SECONDS,
  STATEMENT_PAIRS,
  T1_FAMILY_COMPETENCIES,
  T1_HIGHEST,
  T1_LOWEST,
  T1_V2,
  hasClearPitch,
  pathKind,
  rightStatement,
  signsOf,
} from './t1-v2';

const SEEDS = 400;
// 400 rounds of each of the 22 levels: more than the default 5 s when the whole suite runs
vi.setConfig({ testTimeout: 30_000 });

/* eslint-disable @typescript-eslint/no-explicit-any -- the sheet's YAML */
const YAML = parse(
  readFileSync(new URL('../../../../docs/trilha/T1-o-som/revisao-v2.0/CONFIGURACAO.yaml', import.meta.url), 'utf8'),
) as any;
interface SheetObjective {
  id: string;
  level: number;
  competency: string;
  recipe: Record<string, number>;
  games: string[];
  recoverySourceObjectives?: Record<string, string>;
  audioItems: number;
  constructionItems: number;
}
const SHEET_PARTS = YAML.substages as { id: string; levels: number; objectives: SheetObjective[] }[];
const SHEET_FAMILIES = YAML.families as Record<string, { game: string; options: number | string; competency: string }>;
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Every round of a level for many seeds and the first 4 rounds of a student. */
export const roundsOf = (part: string, level: number, seeds = SEEDS): V2Question[][] =>
  Array.from({ length: seeds }, (_, i) => drawTrailRoundV2(part, level, i + 1, (i + 1) % 4));

export const of = <Q extends TrailQuestion>(questions: readonly V2Question[], family: string) =>
  questions.filter((q) => q.family === family).map((q) => q.question as Q);

/** An answer with every place or the option wrong. */
const allWrong = (q: TrailQuestion) => {
  if (q.kind === 'soundSequence') {
    // a path: each arrow turned; an order: each card moved one place (all different, so none stays)
    const order = q.answer.map((a, i) => (q.ask === 'path' ? (a + 1) % MOVES.length : q.answer[(i + 1) % q.places]!));
    return { order };
  }
  const options = (q as ListenQuestion | StatementQuestion).options.length;
  return { optionIndex: ((q as ListenQuestion).correctIndex + 1) % options };
};

/** The sounds of a question of T1 v2.0, whatever its kind. */
const soundsOf = (q: TrailQuestion) => (q.kind === 'listen' || q.kind === 'soundSequence' ? q.sounds : []);

/** MIDI of every pitched event of a sound. */
const pitches = (q: ListenQuestion, sound: number) =>
  q.sounds[sound]!.events.flatMap((e) => (e.pitch ? [midiOfPitchName(e.pitch)] : []));
const lengthOf = (q: ListenQuestion, sound: number) =>
  Math.max(...q.sounds[sound]!.events.map((e) => e.at + e.duration));

const BUILT = Object.keys(T1_V2);
const levelsBuilt = () => BUILT.flatMap((part) => T1_V2[part]!.map((spec, i) => ({ part, level: i + 1, spec })));

describe('T1 v2.0 · checked against the YAML (revisao-v2.0/CONFIGURACAO.yaml)', () => {
  it('every level built has the objective, recipe, games and families of the YAML', () => {
    for (const part of BUILT) {
      const sheet = SHEET_PARTS.find((p) => p.id === part)!;
      T1_V2[part]!.forEach((spec, i) => {
        const yaml = sheet.objectives[i]!;
        expect(spec.objective).toBe(yaml.id);
        expect(yaml.level).toBe(i + 1);
        expect(Object.fromEntries(spec.recipe.map((l) => [l.id, l.count]))).toEqual(yaml.recipe);
        expect([...new Set(spec.recipe.map((l) => l.family.game))].sort()).toEqual([...yaml.games].sort());
        for (const line of spec.recipe) {
          expect(line.family.game, line.id).toBe(SHEET_FAMILIES[line.id]!.game);
          const options = SHEET_FAMILIES[line.id]!.options;
          if (typeof options === 'number') expect(line.family.options, line.id).toBe(options);
          expect(line.origin, `${spec.objective} ${line.id}`).toBe(yaml.recoverySourceObjectives?.[line.id]);
        }
      });
    }
  });

  it("each family records the YAML's competency and only it; CC is conceptual, the others by ear", () => {
    for (const [id, family] of Object.entries(SHEET_FAMILIES)) {
      expect(T1_FAMILY_COMPETENCIES[id], id).toBe(family.competency);
    }
    for (const { part, level, spec } of levelsBuilt()) {
      const yaml = SHEET_PARTS.find((p) => p.id === part)!.objectives[level - 1]!;
      expect(spec.objectiveCompetencies).toEqual(yaml.competency === 'transversal' ? [] : [yaml.competency]);
      for (const round of roundsOf(part, level, 40)) {
        for (const q of round) {
          expect(q.competencies).toEqual([SHEET_FAMILIES[q.family]!.competency]);
          expect(q.modality).toBe(q.family === 'CC' ? 'conceptual' : 'auditory');
          expect(q.preparatory).toBe(false);
        }
      }
    }
  });

  it('the audio items and the questions per round are those of the YAML', () => {
    for (const { part, level } of levelsBuilt()) {
      const yaml = SHEET_PARTS.find((p) => p.id === part)!.objectives[level - 1]!;
      for (const round of roundsOf(part, level, 40)) {
        expect(round).toHaveLength(10);
        expect(round.filter((q) => q.modality === 'auditory')).toHaveLength(yaml.audioItems);
        expect(round.filter((q) => q.question.kind === 'soundSequence')).toHaveLength(yaml.constructionItems);
      }
    }
  });
});

describe('T1 v2.0 · rules of every round', () => {
  it('every question has a right answer that fits and grades ✓; a wrong one grades ✗', () => {
    for (const { part, level } of levelsBuilt()) {
      for (const round of roundsOf(part, level)) {
        for (const { question } of round) {
          const answer = rightAnswerOf(question);
          expect(answerFits(question, answer)).toBe(true);
          expect(gradeAnswer(question, answer).result).toBe('correct');
          // X2: two of three always share one with the right pair, so ✗ cannot happen (the sheet: do
          // not make a question to force it); one of the two right is ~
          if (question.kind === 'listen' && question.correctSet) {
            const [a] = question.correctSet;
            const other = [0, 1, 2].find((i) => !question.correctSet!.includes(i))!;
            expect(gradeAnswer(question, { optionIndexes: [other, a!] }).result).toBe('partial');
            expect(answerFits(question, { optionIndexes: [a!] })).toBe(false);
            expect(answerFits(question, { optionIndexes: [a!, a!] })).toBe(false);
            continue;
          }
          const wrong = allWrong(question);
          expect(answerFits(question, wrong)).toBe(true);
          expect(gradeAnswer(question, wrong).result).toBe('wrong');
        }
      }
    }
  });

  it('at most 3 of a family in a row, no Sim/Não, and every listening question waits for the sound', () => {
    for (const { part, level, spec } of levelsBuilt()) {
      // T1-O09, T1-O16 and T1-O20: one family for the whole level (the sheet's exception)
      expect(Boolean(spec.allowLongRuns)).toBe(['T1-O09', 'T1-O16', 'T1-O20'].includes(spec.objective));
      for (const round of roundsOf(part, level)) {
        if (!spec.allowLongRuns) expect(longestFamilyRun(round.map((q) => ({ id: q.family })))).toBeLessThanOrEqual(3);
        for (const { question } of round) {
          if (question.kind === 'soundSequence') {
            expect(question.mustHear && question.soundRequired && question.evenTiming).toBe(true);
          }
          if (question.kind !== 'listen') continue;
          expect(question.mustHear && question.soundRequired && question.evenTiming && question.confirm).toBe(true);
          for (const option of question.options) expect(['yes', 'no', 'isSame', 'isOther']).not.toContain(option.value);
        }
      }
    }
  });

  it('the right answer of each number of options is balanced: floor or ceil, the extras alternating by round', () => {
    for (const { part, level } of levelsBuilt()) {
      const extras = new Map<string, number>();
      for (const round of roundsOf(part, level)) {
        const byOptions = new Map<number, number[]>();
        for (const { question } of round) {
          if (question.kind === 'soundSequence') continue;
          // X2: a pair is the answer (balanced in its own test)
          if (question.kind === 'listen' && question.correctSet) continue;
          const q = question as ListenQuestion | StatementQuestion;
          byOptions.set(q.options.length, [...(byOptions.get(q.options.length) ?? []), q.correctIndex]);
        }
        for (const [k, places] of byOptions) {
          const counts = Array.from({ length: k }, (_, p) => places.filter((x) => x === p).length);
          expect(Math.max(...counts) - Math.min(...counts), `${part} ${level} k=${k}`).toBeLessThanOrEqual(1);
          counts.forEach((c, p) => {
            if (c > Math.floor(places.length / k)) extras.set(`${k}:${p}`, (extras.get(`${k}:${p}`) ?? 0) + 1);
          });
        }
      }
      // over many rounds every place takes the extra (none is always the one with more)
      for (const [key, count] of extras) expect(count, `${part} ${level} ${key}`).toBeLessThan(SEEDS);
    }
  });

  it('every pitch is inside Sol3–Dó6, and no level goes above the reference', () => {
    for (const { part, level } of levelsBuilt()) {
      for (const round of roundsOf(part, level, 100)) {
        for (const { question } of round) {
          for (const sound of soundsOf(question)) {
            for (const e of sound.events) {
              if (e.pitch) expect(midiOfPitchName(e.pitch)).toBeGreaterThanOrEqual(T1_LOWEST);
              if (e.pitch) expect(midiOfPitchName(e.pitch)).toBeLessThanOrEqual(T1_HIGHEST);
              expect(e.levelDb).toBeLessThanOrEqual(0);
              expect(e.gain).toBeCloseTo(10 ** (e.levelDb! / 20));
            }
          }
        }
      }
    }
  });

  it('no question repeats inside a round', () => {
    for (const { part, level } of levelsBuilt()) {
      for (const round of roundsOf(part, level, 100)) {
        const keys = round.map(({ question: { index: _index, ...q } }) => JSON.stringify(q));
        expect(new Set(keys).size).toBe(10);
      }
    }
  });
});

describe('T1 v2.0 · T1.1 (O01)', () => {
  const rounds = roundsOf('T1.1', 1);

  it('CL: 2 sounds of each class in a round, the class being the answer', () => {
    for (const round of rounds) {
      const cl = of<ListenQuestion>(round, 'CL');
      expect(cl.filter((q) => hasClearPitch(q.sounds[0]!))).toHaveLength(2);
      for (const q of cl) {
        expect(q.options.map((o) => o.value)).toEqual(['withPitch', 'withoutPitch']);
        expect(q.correctIndex).toBe(hasClearPitch(q.sounds[0]!) ? 0 : 1);
      }
    }
  });

  it('CP and CT: the one asked is the only one of its class; the class asked alternates', () => {
    for (const round of rounds) {
      const cp = of<ListenQuestion>(round, 'CP');
      expect(new Set(cp.map((q) => q.prompt)).size).toBe(2);
      for (const q of [...cp, ...of<ListenQuestion>(round, 'CT')]) {
        const withPitch = q.prompt === 't1WhichWithPitch' || q.prompt === 't1OnlyWithPitch';
        const classes = q.sounds.map(hasClearPitch);
        expect(classes.filter((c) => c === withPitch)).toHaveLength(1);
        expect(classes[q.correctIndex]).toBe(withPitch);
      }
      expect(new Set(of<ListenQuestion>(round, 'CT').map((q) => q.prompt)).size).toBe(2);
    }
  });

  it('the class never tells by length, attacks or level: both classes in both patterns, the same in a question', () => {
    const seen = new Set<string>();
    for (const round of rounds) {
      for (const q of [
        ...of<ListenQuestion>(round, 'CL'),
        ...of<ListenQuestion>(round, 'CP'),
        ...of<ListenQuestion>(round, 'CT'),
      ]) {
        const shape = (s: number) => q.sounds[s]!.events.map((e) => `${e.at}:${e.duration}:${e.levelDb}`).join('|');
        for (let s = 0; s < q.sounds.length; s++) {
          expect(shape(s)).toBe(shape(0));
          expect(lengthOf(q, s)).toBeCloseTo(q.sounds[s]!.events.length === 1 ? CLASS_SECONDS : 1.15);
          seen.add(`${hasClearPitch(q.sounds[s]!)}:${q.sounds[s]!.events.length}`);
        }
      }
    }
    expect([...seen].sort()).toEqual(['false:1', 'false:3', 'true:1', 'true:3']);
  });

  it('no ocean, ratchet, snare or bass drum in the questions', () => {
    for (const round of rounds) {
      for (const { question } of round) {
        if (question.kind !== 'listen') continue;
        for (const e of question.sounds.flatMap((s) => s.events)) {
          expect(['ocean', 'ratchet', 'snare', 'bassdrum']).not.toContain(e.noise);
        }
      }
    }
  });

  it('CC: two sentences of one pair, the right one at its balanced place, two different pairs in a round', () => {
    const pairs = new Set<string>();
    for (const round of rounds) {
      const cc = of<StatementQuestion>(round, 'CC');
      expect(cc).toHaveLength(2);
      expect(new Set(cc.map((q) => q.options[q.correctIndex]!.split('.')[0])).size).toBe(2);
      for (const q of cc) {
        const [pair] = q.options[0]!.split('.');
        expect([...q.options].sort()).toEqual([`${pair}.a`, `${pair}.b`]);
        expect(q.options[q.correctIndex]).toBe(rightStatement(pair!));
        pairs.add(pair!);
      }
    }
    expect([...pairs].sort()).toEqual(Object.keys(STATEMENT_PAIRS).sort());
    // the right one is "a" in some pairs and "b" in others: the id never tells it
    expect(new Set(Object.values(STATEMENT_PAIRS)).size).toBe(2);
  });

  it('CC: every pair has its two sentences in pt-BR, and half of them have the right one first', () => {
    const statements = ptBR.statements as Record<string, Record<string, string>>;
    expect(Object.keys(statements).sort()).toEqual(Object.keys(STATEMENT_PAIRS).sort());
    for (const pair of Object.keys(STATEMENT_PAIRS)) {
      for (const side of ['a', 'b']) expect(statements[pair]![side]).toMatch(/\S/);
      expect(rightStatement(pair)).toMatch(/\.(a|b)$/);
    }
    expect(Object.values(STATEMENT_PAIRS).filter((side) => side === 'a')).toHaveLength(5);
  });
});

describe('T1 v2.0 · T1.2 levels 1–4 (O02–O05)', () => {
  it('AG, AA and AR: two piano notes of the same length and level, the gap of the level', () => {
    ['T1-O02', 'T1-O03', 'T1-O04', 'T1-O05'].forEach((objective, i) => {
      const [minGap, maxGap] = PITCH_GAPS[objective]!;
      const gaps = new Set<number>();
      const lows = new Set<number>();
      for (const round of roundsOf('T1.2', i + 1)) {
        for (const { question, family } of round) {
          const q = question as ListenQuestion;
          const [a, b] = [pitches(q, 0), pitches(q, 1)].map((p) => p[0]!);
          const gap = Math.abs(a! - b!);
          expect(gap).toBeGreaterThanOrEqual(minGap);
          expect(gap).toBeLessThanOrEqual(maxGap);
          gaps.add(gap);
          lows.add(Math.min(a!, b!));
          for (const e of q.sounds.flatMap((s) => s.events)) {
            expect(e.instrument).toBe('piano');
            expect(e.duration).toBe(PITCH_NOTE_SECONDS);
            expect(e.levelDb).toBe(0);
          }
          const lower = a! < b! ? 0 : 1;
          if (family === 'AG') expect(q.correctIndex).toBe(lower);
          if (family === 'AA') expect(q.correctIndex).toBe(1 - lower);
          if (family === 'AR') expect(q.options[q.correctIndex]!.value).toBe(b! < a! ? 'secondLower' : 'secondHigher');
        }
      }
      expect(gaps.size).toBe(maxGap - minGap + 1);
      // the register varies: lows from Sol3 up to the top that fits the gap
      expect(lows.size).toBeGreaterThan(10);
    });
  });
});

/** The pitch of each note of a melody (one sound) or of each sound (one note each). */
const notesOf = (q: ListenQuestion | SoundSequenceQuestion) =>
  q.sounds.length === 1
    ? q.sounds[0]!.events.map((e) => midiOfPitchName(e.pitch!))
    : q.sounds.map((s) => midiOfPitchName(s.events[0]!.pitch!));

describe('T1 v2.0 · T1.2 level 5 (O06)', () => {
  const rounds = roundsOf('T1.2', 5);

  it('three distinct piano notes 3–7 semitones apart; the lowest, the highest or the middle one', () => {
    const middleAt = new Set<number>();
    for (const round of rounds) {
      for (const { question, family } of round) {
        const q = question as ListenQuestion | SoundSequenceQuestion;
        const notes = notesOf(q);
        const sorted = [...notes].sort((a, b) => a - b);
        expect(new Set(notes).size).toBe(3);
        for (const gap of [sorted[1]! - sorted[0]!, sorted[2]! - sorted[1]!]) {
          expect(gap).toBeGreaterThanOrEqual(3);
          expect(gap).toBeLessThanOrEqual(7);
        }
        if (q.kind === 'soundSequence') continue;
        const want = { ATG: sorted[0], ATA: sorted[2], ATM: sorted[1] }[family as 'ATG' | 'ATA' | 'ATM'];
        expect(notes[q.correctIndex]).toBe(want);
        if (family === 'ATM') middleAt.add(q.correctIndex);
      }
    }
    // the middle pitch is not always the second sound
    expect([...middleAt].sort()).toEqual([0, 1, 2]);
  });

  it('ATO: 3 cards that never come in order; the answer puts them from the lowest; one card right is ~', () => {
    const orders = new Set<string>();
    for (const round of rounds) {
      const ato = of<SoundSequenceQuestion>(round, 'ATO');
      expect(ato).toHaveLength(3);
      for (const q of ato) {
        const notes = notesOf(q);
        expect(q.answer.map((card) => notes[card])).toEqual([...notes].sort((a, b) => a - b));
        expect(q.answer).not.toEqual([0, 1, 2]);
        orders.add(q.answer.join());
        // two cards swapped: one place right
        const [a, b, c] = q.answer;
        expect(gradeAnswer(q, { order: [a!, c!, b!] }).result).toBe('partial');
        expect(answerFits(q, { order: [a!, a!, b!] })).toBe(false);
      }
    }
    expect(orders.size).toBe(5);
  });
});

describe('T1 v2.0 · T1.3 (O07–O10)', () => {
  it('DV and DG (O07): two notes 12–19 apart; the drawings are opposite and the right one follows the sound', () => {
    for (const round of roundsOf('T1.3', 1)) {
      for (const { question, family } of round) {
        const q = question as ListenQuestion;
        const notes = notesOf(q);
        const gap = Math.abs(notes[1]! - notes[0]!);
        expect(gap).toBeGreaterThanOrEqual(12);
        expect(gap).toBeLessThanOrEqual(19);
        const up = notes[1]! > notes[0]!;
        if (family === 'DV') expect(q.options[q.correctIndex]!.value).toBe(up ? 'up' : 'down');
        else {
          const drawings = q.options.map((o) => o.value as number[]);
          expect(drawings[0]![1]! - drawings[0]![0]!).toBe(-(drawings[1]![1]! - drawings[1]![0]!));
          const right = drawings[q.correctIndex]!;
          expect(right[1]! > right[0]!).toBe(up);
        }
      }
    }
  });

  it('DG and DM (O08): notes 3–4 apart; DM three notes one way, up and down drawn', () => {
    for (const round of roundsOf('T1.3', 2)) {
      for (const { question, family } of round) {
        const q = question as ListenQuestion;
        const signs = signsOf(notesOf(q));
        for (const [i, n] of notesOf(q).slice(1).entries()) {
          expect(Math.abs(n - notesOf(q)[i]!)).toBeGreaterThanOrEqual(3);
          expect(Math.abs(n - notesOf(q)[i]!)).toBeLessThanOrEqual(4);
        }
        expect(signs).toHaveLength(family === 'DM' ? 2 : 1);
        expect(new Set(signs).size).toBe(1);
        expect(signsOf(q.options[q.correctIndex]!.value as number[])).toEqual(signs);
      }
    }
  });

  it('DI (O09): the same note or 3–4 apart, the three classes about a third each; a repeated note is struck again', () => {
    for (const round of roundsOf('T1.3', 3)) {
      const counts = [0, 0, 0];
      for (const { question } of round) {
        const q = question as ListenQuestion;
        const [a, b] = notesOf(q);
        expect([0, 3, 4]).toContain(Math.abs(b! - a!));
        expect(q.sounds[0]!.events).toHaveLength(2);
        expect(q.options.map((o) => o.value)).toEqual(['secondLower', 'equal', 'secondHigher']);
        expect(q.correctIndex).toBe(Math.sign(b! - a!) + 1);
        counts[q.correctIndex]!++;
      }
      expect(Math.min(...counts)).toBeGreaterThanOrEqual(3);
    }
  });

  it('DC (O10): 2 questions of 3 notes and 4 of 4; three different drawings from one start, one right, one with the same first move', () => {
    for (const round of roundsOf('T1.3', 4)) {
      const dc = of<ListenQuestion>(round, 'DC');
      expect(dc.map((q) => notesOf(q).length).sort()).toEqual([3, 3, 4, 4, 4, 4]);
      const kinds = new Set<string | undefined>();
      for (const q of dc) {
        const signs = signsOf(notesOf(q));
        kinds.add(pathKind(signs));
        const drawings = q.options.map((o) => signsOf(o.value as number[]));
        expect(new Set(drawings.map((d) => d.join())).size).toBe(3);
        expect(new Set(q.options.map((o) => (o.value as number[])[0])).size).toBe(1);
        expect(drawings.filter((d) => d.join() === signs.join())).toHaveLength(1);
        expect(drawings[q.correctIndex]).toEqual(signs);
        expect(drawings.filter((d, i) => i !== q.correctIndex && d[0] === signs[0]).length).toBeGreaterThanOrEqual(1);
        for (const [i, n] of notesOf(q).slice(1).entries()) expect([0, 3, 4]).toContain(Math.abs(n - notesOf(q)[i]!));
      }
      expect([...kinds].sort()).toEqual(['downUp', 'monotonic', 'repeat', 'upDown']);
    }
  });

  it('DO (O10): 2 with 2 arrows and 2 with 3, from a bank of 3 reusable arrows; graded move by move', () => {
    for (const round of roundsOf('T1.3', 4)) {
      const dos = of<SoundSequenceQuestion>(round, 'DO');
      expect(dos.map((q) => q.places).sort()).toEqual([2, 2, 3, 3]);
      for (const q of dos) {
        expect(q.arrows).toEqual(['up', 'same', 'down']);
        const signs = signsOf(notesOf(q));
        expect(q.answer.map((a) => q.arrows![a])).toEqual(
          signs.map((s) => (s === 1 ? 'up' : s === 0 ? 'same' : 'down')),
        );
        // one arrow right, the others turned: ~
        const one = q.answer.map((a, i) => (i === 0 ? a : (a + 1) % 3));
        expect(gradeAnswer(q, { order: one }).result).toBe('partial');
        // the same arrow in every place is allowed
        expect(answerFits(q, { order: q.answer.map(() => 0) })).toBe(true);
      }
    }
  });
});

/** The one note of each sound of a question of length or strength. */
const notesOfSounds = (q: ListenQuestion | SoundSequenceQuestion) =>
  q.sounds.map((sound) => {
    expect(sound.events).toHaveLength(1);
    return sound.events[0]!;
  });

describe('T1.4 (O11–O13): the sustained sound, one pitch and level per question, only the length changes', () => {
  const lengthsOf = (q: ListenQuestion | SoundSequenceQuestion) => {
    const notes = notesOfSounds(q);
    // the same made sound, pitch and level; no ramp; the pitch inside Lá3–Mi5
    expect(new Set(notes.map((e) => `${e.synth}|${e.pitch}|${e.levelDb}|${e.endLevelDb}`)).size).toBe(1);
    expect(notes[0]!.synth).toBe(SUSTAINED);
    expect(notes[0]!.endLevelDb).toBeUndefined();
    const midi = midiOfPitchName(notes[0]!.pitch!);
    expect(midi).toBeGreaterThanOrEqual(STEADY_LOWEST);
    expect(midi).toBeLessThanOrEqual(STEADY_HIGHEST);
    return notes.map((e) => e.duration);
  };
  const pairOf = (objective: string, lengths: number[]) =>
    LENGTH_PAIRS[objective]!.some(([a, b]) => [a, b].join() === [...lengths].sort((x, y) => x - y).join());

  it("O11: TC 4, TL 4, TR 2 with the sheet's pairs, each pair about as often; the asked one at the right option", () => {
    for (const round of roundsOf('T1.4', 1)) {
      const used = new Map<string, number>();
      for (const { family, question } of round) {
        const q = question as ListenQuestion;
        const lengths = lengthsOf(q);
        expect(pairOf('T1-O11', lengths)).toBe(true);
        used.set(lengths.join(), (used.get(lengths.join()) ?? 0) + 1);
        const [first, second] = lengths as [number, number];
        if (family === 'TC') expect(lengths[q.correctIndex]).toBe(Math.min(first, second));
        if (family === 'TL') expect(lengths[q.correctIndex]).toBe(Math.max(first, second));
        if (family === 'TR') {
          expect(q.options.map((o) => o.value)).toEqual(['lastedLess', 'lastedMore']);
          expect(q.correctIndex).toBe(second < first ? 0 : 1);
        }
      }
      // 10 questions over 5 pairs: none comes more than 3 times
      expect(Math.max(...used.values())).toBeLessThanOrEqual(3);
      // the pitch changes from question to question
      expect(new Set(round.map(({ question }) => notesOfSounds(question as ListenQuestion)[0]!.pitch)).size).toBe(10);
    }
  });

  it('O12: TI with two of each relation (the same length is the same sound twice); TD with different lengths and the opposite drawing', () => {
    for (const round of roundsOf('T1.4', 2)) {
      const counts = [0, 0, 0];
      for (const { family, question } of round) {
        const q = question as ListenQuestion;
        const lengths = lengthsOf(q);
        const [first, second] = lengths as [number, number];
        if (family === 'TI') {
          expect(q.options.map((o) => o.value)).toEqual(['lastedLess', 'equal', 'lastedMore']);
          expect(q.correctIndex).toBe(Math.sign(second - first) + 1);
          if (first !== second) expect(pairOf('T1-O12', lengths)).toBe(true);
          else expect(LENGTH_PAIRS['T1-O12']!.flat()).toContain(first);
          counts[q.correctIndex]!++;
        } else {
          expect(pairOf('T1-O12', lengths)).toBe(true);
          expect(q.options[q.correctIndex]).toEqual({ kind: 'bars', value: lengths });
          expect(q.options[1 - q.correctIndex]).toEqual({ kind: 'bars', value: [second, first] });
        }
      }
      expect(counts).toEqual([2, 2, 2]);
    }
  });

  it("O13: three different lengths of a sheet's trio; TTM, TTX, TTI and TO (never already in order)", () => {
    for (const round of roundsOf('T1.4', 3)) {
      for (const { family, question } of round) {
        const q = question as ListenQuestion | SoundSequenceQuestion;
        const lengths = lengthsOf(q);
        const sorted = [...lengths].sort((a, b) => a - b);
        expect(LENGTH_TRIOS.map((t) => t.join())).toContain(sorted.join());
        if (q.kind === 'soundSequence') {
          expect(q.ask).toBe('lengthOrder');
          expect(q.answer.map((card) => lengths[card])).toEqual(sorted);
          expect(q.answer).not.toEqual([0, 1, 2]);
          continue;
        }
        const asked = family === 'TTM' ? sorted[0] : family === 'TTX' ? sorted[2] : sorted[1];
        expect(lengths[q.correctIndex]).toBe(asked);
      }
    }
  });
});

describe('T1.5 (O14–O16): one sustained sound, pitch and length; only the level in dB changes, never above the reference', () => {
  const levelsOf = (q: ListenQuestion) => {
    const notes = notesOfSounds(q);
    expect(new Set(notes.map((e) => `${e.synth}|${e.pitch}|${e.duration}`)).size).toBe(1);
    expect(notes[0]!.synth).toBe(SUSTAINED);
    for (const e of notes) {
      expect(e.levelDb).toBeLessThanOrEqual(0);
      if (e.endLevelDb !== undefined) expect(e.endLevelDb).toBeLessThanOrEqual(0);
    }
    return notes;
  };

  it('O14: IF, IW and IR 12 dB apart, from a base of 0, −3 or −6 dB', () => {
    for (const round of roundsOf('T1.5', 1)) {
      for (const { family, question } of round) {
        const q = question as ListenQuestion;
        const [a, b] = levelsOf(q).map((e) => e.levelDb!) as [number, number];
        expect(Math.abs(a - b)).toBe(12);
        expect(BASE_LEVELS_DB).toContain(Math.max(a, b));
        if (family === 'IF') expect([a, b][q.correctIndex]).toBe(Math.max(a, b));
        if (family === 'IW') expect([a, b][q.correctIndex]).toBe(Math.min(a, b));
        if (family === 'IR') {
          expect(q.options.map((o) => o.value)).toEqual(['louder', 'softer']);
          expect(q.correctIndex).toBe(b > a ? 0 : 1);
        }
      }
    }
  });

  it('O15: II with two of each relation, 6 dB or the same sound; IF and IW 6 dB apart', () => {
    for (const round of roundsOf('T1.5', 2)) {
      const counts = [0, 0, 0];
      for (const { family, question } of round) {
        const q = question as ListenQuestion;
        const [a, b] = levelsOf(q).map((e) => e.levelDb!) as [number, number];
        if (family !== 'II') {
          expect(Math.abs(a - b)).toBe(6);
          continue;
        }
        expect([0, 6]).toContain(Math.abs(a - b));
        expect(q.options.map((o) => o.value)).toEqual(['softer', 'equal', 'louder']);
        expect(q.correctIndex).toBe(Math.sign(b - a) + 1);
        counts[q.correctIndex]!++;
      }
      expect(counts).toEqual([2, 2, 2]);
    }
  });

  it('O16: IE ×10, one sound of 2 s whose level goes up 12 dB, down 12 dB or stays; the three about a third each', () => {
    for (const round of roundsOf('T1.5', 3)) {
      const counts = [0, 0, 0];
      for (const { question } of round) {
        const q = question as ListenQuestion;
        const [e] = levelsOf(q);
        expect(e!.duration).toBe(SWELL_SECONDS);
        expect(q.options.map((o) => o.value)).toEqual(['gotLouder', 'gotSofter', 'stayedSame']);
        const change = (e!.endLevelDb ?? e!.levelDb!) - e!.levelDb!;
        expect([12, -12, 0]).toContain(change);
        expect(q.correctIndex).toBe(change > 0 ? 0 : change < 0 ? 1 : 2);
        counts[q.correctIndex]!++;
      }
      expect(Math.min(...counts)).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('T1.6 (O17–O19): timbre with the pitch, rhythm and level of the sounds compared kept alike', () => {
  const sourceOf = (sound: { events: readonly { instrument?: string; synth?: string }[] }) => {
    const sources = new Set(sound.events.map((e) => e.instrument ?? e.synth));
    expect(sources.size).toBe(1);
    return [...sources][0]!;
  };
  const melodyOf = (sound: { events: readonly { pitch?: string; at: number; levelDb?: number }[] }) => {
    // one rhythm everywhere, at the reference level, in the common register
    sound.events.forEach((e, i) => {
      expect(e.at).toBeCloseTo(i * TIMBRE_STEP);
      expect(e.levelDb).toBe(0);
    });
    const midis = sound.events.map((e) => midiOfPitchName(e.pitch!));
    for (const m of midis) {
      expect(m).toBeGreaterThanOrEqual(TIMBRE_LOWEST);
      expect(m).toBeLessThanOrEqual(TIMBRE_HIGHEST);
    }
    return midis.join('-');
  };
  const teaching = new Set(TEACHING_MOTIFS.map((m) => m.join('-')));
  const transfer = new Set(TRANSFER_MELODIES.map((m) => m.join('-')));

  it('D10: the teaching and the transfer banks never cross; 3 notes to teach, 3 to 5 to transfer', () => {
    for (const m of teaching) expect(transfer.has(m)).toBe(false);
    expect(TEACHING_MOTIFS.every((m) => m.length === 3)).toBe(true);
    expect(TRANSFER_MELODIES.every((m) => m.length >= 3 && m.length <= 5)).toBe(true);
  });

  it('O17: B2 (piano or flute, both always options), BR with a reference, BT with made waves and no name', () => {
    for (const round of roundsOf('T1.6', 1)) {
      for (const { family, question } of round) {
        const q = question as ListenQuestion;
        expect(q.transfer).toBeUndefined();
        if (family === 'B2') {
          expect(q.options).toEqual([
            { kind: 'instrument', value: 'piano' },
            { kind: 'instrument', value: 'flute' },
          ]);
          expect(sourceOf(q.sounds[0]!)).toBe(q.options[q.correctIndex]!.value);
          expect(teaching.has(melodyOf(q.sounds[0]!))).toBe(true);
        }
        if (family === 'BR') {
          expect(q.reference).toBe(true);
          const [ref, ...alts] = q.sounds;
          expect(alts).toHaveLength(2);
          const sources = alts.map(sourceOf);
          expect(sources[q.correctIndex]).toBe(sourceOf(ref!));
          expect(sources[1 - q.correctIndex]).not.toBe(sourceOf(ref!));
          expect(new Set([sourceOf(ref!), ...sources]).size).toBe(2);
          for (const s of [sourceOf(ref!), ...sources]) expect(['piano', 'flute']).toContain(s);
          // the two compared play the same melody; the reference another one (never the same recording)
          expect(melodyOf(alts[0]!)).toBe(melodyOf(alts[1]!));
          expect(melodyOf(ref!)).not.toBe(melodyOf(alts[0]!));
          for (const s of q.sounds) expect(teaching.has(melodyOf(s))).toBe(true);
        }
        if (family === 'BT') {
          const notes = q.sounds.map((s) => s.events[0]!);
          expect(new Set(notes.map((e) => `${e.pitch}|${e.duration}|${e.levelDb}`)).size).toBe(1);
          const waves = notes.map((e) => e.synth!);
          const odd = waves[q.correctIndex]!;
          expect(waves.filter((w) => w === odd)).toHaveLength(1);
          expect(TIMBRE_CONTRASTS.map((p) => [...p].sort().join())).toContain([...new Set(waves)].sort().join());
          expect(q.instrument).toBeUndefined();
        }
      }
    }
  });

  it('O18: B4 with the four sources as options, all four as answers in a round; BC and BD', () => {
    for (const round of roundsOf('T1.6', 2)) {
      const answers = new Set<string>();
      for (const { family, question } of round) {
        const q = question as ListenQuestion;
        expect(q.transfer).toBeUndefined();
        for (const s of q.sounds) expect(teaching.has(melodyOf(s))).toBe(true);
        if (family === 'B4') {
          expect(q.options.map((o) => o.value)).toEqual(T1_SOURCES);
          expect(sourceOf(q.sounds[0]!)).toBe(q.options[q.correctIndex]!.value);
          answers.add(sourceOf(q.sounds[0]!));
        }
        if (family === 'BC') {
          const sources = q.sounds.map(sourceOf);
          expect(sources[q.correctIndex]).toBe(q.instrument);
          expect(new Set(sources).size).toBe(2);
          expect(melodyOf(q.sounds[0]!)).toBe(melodyOf(q.sounds[1]!));
        }
        if (family === 'BD') {
          const sources = q.sounds.map(sourceOf);
          expect(sources.filter((s) => s === sources[q.correctIndex])).toHaveLength(1);
          expect(new Set(sources).size).toBe(2);
          expect(new Set(q.sounds.map(melodyOf)).size).toBe(1);
        }
      }
      expect(answers.size).toBe(4);
    }
  });

  it('O19: B4 and BR only with melodies of the transfer bank', () => {
    for (const round of roundsOf('T1.6', 3)) {
      for (const { family, question } of round) {
        const q = question as ListenQuestion;
        expect(q.transfer).toBe(true);
        for (const s of q.sounds) expect(transfer.has(melodyOf(s))).toBe(true);
        if (family === 'BR') {
          expect(melodyOf(q.sounds[0]!)).not.toBe(melodyOf(q.sounds[1]!));
          expect(sourceOf(q.sounds[1 + q.correctIndex]!)).toBe(sourceOf(q.sounds[0]!));
        }
      }
    }
  });
});

describe('T1.7 (O20–O22): what changed, and the reviews', () => {
  const one = (q: ListenQuestion, i: number) => {
    expect(q.sounds[i]!.events).toHaveLength(1);
    return q.sounds[i]!.events[0]!;
  };
  /** Which of pitch, length, level and wave differ between the two sounds. */
  const changes = (q: ListenQuestion) => {
    const [a, b] = [one(q, 0), one(q, 1)];
    return [a.pitch !== b.pitch, a.duration !== b.duration, a.levelDb !== b.levelDb, a.synth !== b.synth];
  };

  it("O20: X1 ×10 with the four properties 3/3/2/2, only the one asked changed, in the sheet's amounts", () => {
    for (const round of roundsOf('T1.7', 1)) {
      const counts = [0, 0, 0, 0];
      for (const { question } of round) {
        const q = question as ListenQuestion;
        expect(q.options.map((o) => o.value)).toEqual(PROPERTIES);
        const changed = changes(q);
        expect(changed.filter(Boolean)).toHaveLength(1);
        expect(changed.indexOf(true)).toBe(q.correctIndex);
        counts[q.correctIndex]!++;
        const [a, b] = [one(q, 0), one(q, 1)];
        if (q.correctIndex === 0) {
          const gap = Math.abs(midiOfPitchName(a.pitch!) - midiOfPitchName(b.pitch!));
          expect(gap).toBeGreaterThanOrEqual(7);
          expect(gap).toBeLessThanOrEqual(12);
        }
        if (q.correctIndex === 1) {
          const short = Math.min(a.duration, b.duration);
          expect(X1_SHORT).toContain(short);
          expect(X1_RATIOS).toContain(Math.round(Math.max(a.duration, b.duration) / short));
        }
        if (q.correctIndex === 2) expect(Math.abs(a.levelDb! - b.levelDb!)).toBe(12);
        if (q.correctIndex === 3) {
          expect(TIMBRE_CONTRASTS.map((p) => [...p].sort().join())).toContain([a.synth, b.synth].sort().join());
        }
        for (const e of [a, b]) {
          expect(midiOfPitchName(e.pitch!)).toBeGreaterThanOrEqual(T1_LOWEST);
          expect(midiOfPitchName(e.pitch!)).toBeLessThanOrEqual(T1_HIGHEST);
          expect(e.levelDb).toBeLessThanOrEqual(0);
        }
      }
      expect([...counts].sort()).toEqual([2, 2, 3, 3]);
    }
  });

  it('O22: X2 ×4 with every pair, exactly two changed (7–9 semitones, 0.6/1.2 s, 12 dB), choose 2', () => {
    for (const round of roundsOf('T1.7', 3)) {
      const pairs = new Set<string>();
      for (const q of of<ListenQuestion>(round, 'X2')) {
        expect(q.choose).toBe(2);
        expect(q.options.map((o) => o.value)).toEqual(PROPERTIES.slice(0, 3));
        const changed = changes(q).slice(0, 3);
        expect(changes(q)[3]).toBe(false);
        expect(changed.flatMap((c, i) => (c ? [i] : []))).toEqual(q.correctSet);
        expect(X2_PAIRS.map((p) => p.join())).toContain(q.correctSet!.join());
        pairs.add(q.correctSet!.join());
        const [a, b] = [one(q, 0), one(q, 1)];
        if (changed[0]) {
          const gap = Math.abs(midiOfPitchName(a.pitch!) - midiOfPitchName(b.pitch!));
          expect(gap).toBeGreaterThanOrEqual(7);
          expect(gap).toBeLessThanOrEqual(9);
        }
        if (changed[1]) expect([a.duration, b.duration].sort()).toEqual([0.6, 1.2]);
        if (changed[2]) expect(Math.abs(a.levelDb! - b.levelDb!)).toBe(12);
      }
      expect(pairs.size).toBe(3);
    }
  });

  it('O21 and O22: each review item keeps the conditions of its objective of origin', () => {
    for (const [level, gaps] of [
      [2, [3, 4]],
      [3, [2, 2]],
    ] as const) {
      for (const round of roundsOf('T1.7', level, 100)) {
        for (const { family, question, origin } of round) {
          const q = question as ListenQuestion;
          if (family === 'AG' || family === 'AA') {
            const gap = Math.abs(pitches(q, 0)[0]! - pitches(q, 1)[0]!);
            expect(gap).toBeGreaterThanOrEqual(gaps[0]);
            expect(gap).toBeLessThanOrEqual(gaps[1]);
          }
          if (family === 'B4') {
            expect(origin).toBe('T1-O19');
            expect(q.transfer).toBe(true);
          }
          if (family === 'TC' || family === 'TL') {
            const lengths = q.sounds.map((sound) => sound.events[0]!.duration).sort((x, y) => x - y);
            expect(LENGTH_PAIRS['T1-O11']!.map((p) => p.join())).toContain(lengths.join());
          }
          if (family !== 'X2') expect(origin).toBeDefined();
        }
      }
    }
  });
});

describe('T1 v2.0 · strategies without listening (2,000 rounds of each level)', () => {
  const ROUNDS = 2000;
  // rounds in a row (0, 1, 2…), as a student plays them: the extra place of a level turns by round
  const all = levelsBuilt().map(({ part, level }) => ({
    part,
    level,
    rounds: Array.from({ length: ROUNDS }, (_, i) => drawTrailRoundV2(part, level, i + 1, i)),
  }));
  /** A way of choosing without listening is right about as often as chance: never much more. */
  const nearChance = (hits: number, total: number, chance: number, label: string) => {
    if (total === 0) return;
    expect(hits / total, label).toBeLessThan(chance + 0.08);
  };

  it('always the same position ("sempre Som 2") is right about 1 in k, at every level', () => {
    for (const { part, level, rounds } of all) {
      const byK = new Map<number, number[]>();
      for (const round of rounds) {
        for (const { question } of round) {
          if (question.kind !== 'listen' || question.correctSet) continue;
          const k = question.options.length;
          const hits = byK.get(k) ?? Array.from({ length: k }, () => 0);
          hits[question.correctIndex]!++;
          byK.set(k, hits);
        }
      }
      for (const [k, hits] of byK) {
        const total = hits.reduce((a, b) => a + b, 0);
        hits.forEach((h, p) => nearChance(h, total, 1 / k, `${part} ${level}: always option ${p + 1} of ${k}`));
      }
    }
  });

  it('the drawings tell nothing alone: DC by the shared first move, TD by the longer first bar, DG/DM by "up"', () => {
    let dcShared = 0;
    let dcTotal = 0;
    let tdLongFirst = 0;
    let tdTotal = 0;
    let up = 0;
    let upTotal = 0;
    for (const { rounds } of all) {
      for (const round of rounds) {
        for (const { family, question } of round) {
          if (question.kind !== 'listen') continue;
          if (family === 'DC') {
            // the drawing whose first move most others share
            const first = question.options.map((o) => signsOf(o.value as number[])[0]);
            expect(new Set(first).size).toBe(1);
            const shared = first.map((f, i) => first.filter((g, j) => j !== i && g === f).length);
            const best = shared.indexOf(Math.max(...shared));
            dcShared += best === question.correctIndex ? 1 : 0;
            dcTotal++;
          }
          if (family === 'TD') {
            const longFirst = question.options.findIndex((o) => (o.value as number[])[0]! > (o.value as number[])[1]!);
            tdLongFirst += longFirst === question.correctIndex ? 1 : 0;
            tdTotal++;
          }
          if (family === 'DG' || family === 'DM') {
            const goesUp = question.options.findIndex((o) => signsOf(o.value as number[])[0] === 1);
            up += goesUp === question.correctIndex ? 1 : 0;
            upTotal++;
          }
        }
      }
    }
    nearChance(dcShared, dcTotal, 1 / 3, 'DC: the drawing sharing its first move');
    nearChance(tdLongFirst, tdTotal, 1 / 2, 'TD: the long bar first');
    nearChance(up, upTotal, 1 / 2, 'DG/DM: the drawing going up');
  });

  it('the one CL of a review has a clear pitch in half the rounds (it was always "with pitch")', () => {
    for (const level of [2, 3]) {
      const pitched = all
        .find((l) => l.part === 'T1.7' && l.level === level)!
        .rounds.map((round) => round.find((q) => q.family === 'CL')!.question)
        .filter((q) => q.kind === 'listen' && q.options[q.correctIndex]!.value === 'withPitch').length;
      expect(pitched).toBe(ROUNDS / 2);
    }
  });

  it('the sounds tell nothing outside what is asked: no class by length, level or number of notes', () => {
    // a single sound of CL: with and without a clear pitch, the same lengths and attacks
    const byClass = new Map<boolean, Set<string>>();
    // BD and BC: the odd or asked source is never the only one with another melody, pitch or level
    let oddByShape = 0;
    for (const { part, level, rounds } of all) {
      for (const round of rounds) {
        for (const { family, question } of round) {
          if (question.kind !== 'listen') continue;
          if (family === 'CL') {
            const pitched = question.options[question.correctIndex]!.value === 'withPitch';
            const shape = question.sounds[0]!.events.map((e) => `${e.at}:${e.duration}`).join(',');
            byClass.set(pitched, (byClass.get(pitched) ?? new Set()).add(shape));
          }
          if (family === 'BD' || family === 'BC') {
            const shapes = question.sounds.map((s) => s.events.map((e) => `${e.pitch}:${e.at}:${e.levelDb}`).join(','));
            if (new Set(shapes).size > 1) oddByShape++;
          }
        }
      }
      expect(oddByShape, `${part} ${level}`).toBe(0);
    }
    expect([...byClass.get(true)!].sort()).toEqual([...byClass.get(false)!].sort());
  });
});
