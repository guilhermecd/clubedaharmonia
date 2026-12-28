/**
 * T6 · Compasso simples, version 2.1: the code against the sheet (`CONFIGURACAO.yaml`), and every
 * question of many drawn rounds against the rules of music and of the sheet.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  QUARTER_BEAT,
  type MeterNote,
  type TimeSignature,
  measureUnits,
  meterEvents,
  meterSignature,
  notesUnits,
  sameMeter,
  unitsOf,
} from '@clube/theory';
import { beforeAll, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
  AUTHORIZED_STAGES,
  TRAIL,
  type TrailQuestion,
  type V2Question,
  availableStages,
  drawEvidencedRound,
  findSubstage,
  gradeAnswer,
  isYesNo,
  levelSpec,
  minimumRounds,
  publicQuestion,
  questionType,
  trailFor,
} from '../index';
import type { ListenQuestion, Sound } from '../listen/questions';
import { T6 } from '../trail/t6';
import type { MeterQuestion, MeterScore } from './meter-questions';
import { ACCENT_GAIN, METRIC_PULSES, T6_COUNT_IN, isNeutral, isNote, isPulse } from './meter-sounds';
import { fillSolutions, gradeFill, type FillQuestion, CARD_GROUP } from './questions';
import { BEAT_SECONDS } from './sounds';
import { FILL_CATALOG } from './t6-measure';
import {
  T6_FAMILIES,
  T6_FINAL_VARIANTS,
  T6_OBJECTIVES,
  T6_OBJECTIVE_COMPETENCIES,
  T6_RECIPES,
  T6_REVIEW_SOURCES,
  codeOf,
  metersShown,
} from './t6-v2';

/* eslint-disable @typescript-eslint/no-explicit-any -- the YAML is read as it is */
const sheet = parse(
  readFileSync(
    fileURLToPath(new URL('../../../../docs/trilha/T6-compasso-simples/CONFIGURACAO.yaml', import.meta.url)),
    'utf8',
  ),
) as any;

const LEVELS = T6.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));
/** Rounds of each level drawn below: every family many times, every round of balance. */
const ROUNDS = 300;

const drawn = new Map<string, V2Question[][]>();
function rounds(part: string, level: number): V2Question[][] {
  const key = `${part}:${level}`;
  if (!drawn.has(key)) {
    drawn.set(
      key,
      Array.from({ length: ROUNDS }, (_, i) => drawEvidencedRound(part, level, i * 104729 + 11, i % 6, i % 3)),
    );
  }
  return drawn.get(key)!;
}
const all = () => LEVELS.flatMap(([p, l]) => rounds(p, l).flat());
const ofKind = <K extends TrailQuestion['kind']>(kind: K) =>
  all()
    .map((q) => q.question)
    .filter((q): q is Extract<TrailQuestion, { kind: K }> => q.kind === kind);
const ofFamily = (family: string) => all().filter((q) => q.family === family);
const meterOf = (family: string) => ofFamily(family).map((q) => q.question as MeterQuestion);
const listenOf = (family: string) => ofFamily(family).map((q) => q.question as ListenQuestion);
const timeKey = (t: { beats: number; unit: number }) => `${t.beats}/${t.unit}`;
const capacityOf = (score: MeterScore) => measureUnits(score.time!);

/** The bars of a written stretch, cut at its bar lines. */
const barsOf = (score: MeterScore): MeterNote[][] => {
  const cuts = [0, ...score.bars, score.notes.length];
  return cuts.slice(1).map((end, i) => score.notes.slice(cuts[i], end));
};

describe('T6 follows its sheet', () => {
  it('9 parts with their games, levels and closing review; 20 levels', () => {
    expect(T6.substages.map((s) => s.id)).toEqual(sheet.substages.map((s: any) => s.id));
    for (const part of sheet.substages) {
      const ours = T6.substages.find((s) => s.id === part.id)!;
      expect(ours.game, part.id).toBe(part.game);
      expect(ours.extraGames ?? [], part.id).toEqual(part.extraGames ?? []);
      expect(ours.finalRoundsToPass, part.id).toBe(part.finalRoundsToPass);
      expect(ours.levels, part.id).toBe(part.levels);
      expect(minimumRounds(ours), part.id).toBe(part.minimumRounds);
    }
    expect(T6.games).toEqual(sheet.games);
    expect(LEVELS).toHaveLength(sheet.levels);
    expect(T6.substages.reduce((n, s) => n + minimumRounds(s), 0)).toBe(sheet.minimumRounds);
  });

  it('each level has the objective and recipe of the sheet', () => {
    for (const part of sheet.substages) {
      expect([...T6_OBJECTIVES[part.id as keyof typeof T6_OBJECTIVES]], part.id).toEqual(part.objectives);
      part.objectives.forEach((objective: string, i: number) => {
        expect(levelSpec(part.id, i + 1)!.objective).toBe(objective);
        if (part.id === 'T6.9') return;
        expect(T6_RECIPES[objective], objective).toEqual(part.recipes[i]);
        expect(Object.keys(T6_FAMILIES[objective]!), objective).toEqual(Object.keys(part.recipes[i]));
        expect(T6_OBJECTIVE_COMPETENCIES[objective], objective).toBeDefined();
      });
    }
  });

  it('46 families and 22 recipes in all, with the 5 games of the sheet', () => {
    const codes = new Set(Object.values(T6_FAMILIES).flatMap((f) => Object.keys(f)));
    expect(codes.size).toBe(sheet.familyCount);
    const games = new Set(Object.values(T6_FAMILIES).flatMap((f) => Object.values(f).map((x) => x.game)));
    expect([...games].sort()).toEqual([...sheet.games].sort());
    // 18 regular levels, the initial review and the three final variants
    expect(Object.keys(T6_RECIPES).length + 1 + T6_FINAL_VARIANTS.length).toBe(sheet.recipeCount);
    // every family is the game the sheet gives it
    for (const objective of Object.values(T6_FAMILIES)) {
      for (const [code, family] of Object.entries(objective))
        expect(family.game, code).toBe(sheet.familyContracts[code].game);
    }
  });

  it('the reviews take the sources of the sheet, and the final its variants A, B, C in order', () => {
    const review = sheet.substages.find((s: any) => s.id === 'T6.9');
    const counts = (sources: readonly string[]) =>
      sources.reduce<Record<string, number>>((acc, s) => ({ ...acc, [codeOf(s)]: (acc[codeOf(s)] ?? 0) + 1 }), {});
    expect(counts(T6_REVIEW_SOURCES.initial)).toEqual(review.recipes[0]);
    for (const v of T6_FINAL_VARIANTS) expect(counts(T6_REVIEW_SOURCES[v]), v).toEqual(review.recipes[1][v]);
    expect([...T6_FINAL_VARIANTS]).toEqual(review.finalRecipeOrder);
    T6_FINAL_VARIANTS.forEach((v, good) => {
      for (const seed of [1, 2, 3]) {
        const round = drawEvidencedRound('T6.9', 2, seed, seed, good);
        expect(round.map((q) => q.family).sort(), v).toEqual(T6_REVIEW_SOURCES[v].map(codeOf).sort());
      }
    });
  });

  it('the 34 requests of Monte o compasso are those of the sheet, each with a way to fill', () => {
    const theirs = sheet.fillCatalog.map((r: any) => ({ ...r, prefixUnits: r.prefixUnits ?? [] }));
    expect(FILL_CATALOG).toEqual(theirs);
    expect(FILL_CATALOG).toHaveLength(34);
  });

  it('built and open where every built stage is (homologação), closed in production (not authorized)', () => {
    expect(findSubstage('T6.1')?.stage.id).toBe('T6');
    expect(T6.substages.every((s) => s.assetsReady)).toBe(true);
    expect(availableStages('implemented')).toContain('T6');
    expect(trailFor(availableStages('implemented')).find((s) => s.id === 'T6')).toBe(T6);
    expect(AUTHORIZED_STAGES).not.toContain('T6');
    expect(availableStages('authorized')).not.toContain('T6');
    expect(TRAIL.find((s) => s.id === 'T6')?.substages).toEqual([]);
    expect(findSubstage('T6.1', TRAIL)).toBeUndefined();
    // the pedagogical state does not change with it: the pilot and the experiments stay off
    expect(sheet.active).toBe(false);
    expect(sheet.rules.pilot.deployed).toBe(false);
    expect(sheet.rules.feedbackExperiment.deployed).toBe(false);
  });
});

// the rounds are drawn once for every test below
beforeAll(() => void all(), 600_000);

describe('every round of T6 keeps the rules of the round', () => {
  it('each question records what its family may evidence, by the modality of the sheet', () => {
    // "C14.a/e" is C14.a and C14.e; "C12/C13" is C12 and C13
    const possible = (text: string) =>
      text.split('/').map((part, i, all) => (part.startsWith('C') ? part : `${all[0]!.split('.')[0]}.${part}`));
    // A+P (O6, rebuilt by ear) needs the sound: auditory; V+P (M1, P5, E4) is constructive
    const MODALITY: Record<string, string> = { A: 'auditory', 'A+P': 'auditory', V: 'visual', 'V+P': 'constructive' };
    // every mismatch gathered and checked once: an expect per question made this test the slowest of T6
    const wrong = new Set<string>();
    for (const q of all()) {
      const contract = sheet.familyContracts[q.family];
      if (q.modality !== MODALITY[contract.modality]) wrong.add(`${q.family} modality ${q.modality}`);
      if (q.competencies.length === 0) wrong.add(`${q.family} without competency`);
      for (const c of q.competencies) {
        if (!possible(contract.possibleCompetence).includes(c)) wrong.add(`${q.family} ${c} not in its contract`);
        if (!q.objectiveCompetencies.includes(c)) wrong.add(`${q.objective} ${q.family} ${c} not in its objective`);
      }
    }
    expect([...wrong]).toEqual([]);
  });

  it('10 questions, no yes or no, the same type at most 3 in a row, 3 or 4 families in a regular round', () => {
    for (const [part, level] of LEVELS) {
      for (const round of rounds(part, level)) {
        expect(round).toHaveLength(sheet.rules.questionsPerRound);
        expect(round.filter((q) => isYesNo(q.question))).toHaveLength(0);
        const types = round.map((q) => questionType(q.question));
        for (let i = 3; i < types.length; i++) expect(new Set(types.slice(i - 3, i + 1)).size, part).toBeGreaterThan(1);
        if (part !== 'T6.9') {
          const families = new Set(round.map((q) => q.family)).size;
          expect(families).toBeGreaterThanOrEqual(sheet.rules.typesPerRound[0]);
          expect(families).toBeLessThanOrEqual(sheet.rules.typesPerRound[1]);
        }
      }
    }
  });

  it('every question goes to the device without its answer', () => {
    for (const q of all()) {
      const pub = publicQuestion(q.question) as Record<string, unknown>;
      expect(pub.correctIndex).toBeUndefined();
      expect(pub.answer).toBeUndefined();
    }
  });

  it('the reviews: exactly 2 questions by ear, at least 3 games, the option counts of the sheet', () => {
    const review = sheet.rules.review;
    const arity = (round: V2Question[]) => {
      const out: Record<string, number> = { 2: 0, 3: 0, 4: 0, fill: 0, sequence: 0 };
      for (const { question: q } of round) {
        if (q.kind === 'fill') out.fill!++;
        else if (q.kind === 'rhythmSequence') out.sequence!++;
        else if ('options' in q) out[q.options.length] = (out[q.options.length] ?? 0) + 1;
      }
      return out;
    };
    for (const [level, good, name] of [
      [1, 0, 'initial'],
      [2, 0, 'A'],
      [2, 1, 'B'],
      [2, 2, 'C'],
    ] as const) {
      for (let seed = 1; seed <= 40; seed++) {
        const round = drawEvidencedRound('T6.9', level, seed * 7919, seed, good);
        const heard = round.filter((q) => 'soundRequired' in q.question && q.question.soundRequired);
        expect(heard, name).toHaveLength(review.exactListenItems);
        const games = new Set(round.map((q) => T6_FAMILIES_BY_CODE[q.family]!.game));
        expect(games.size, name).toBeGreaterThanOrEqual(review.minGames);
        expect(arity(round), name).toEqual(review.arityCounts[name]);
        // there is always a Monte o compasso with a rest (M1 R)
        expect(
          round.some((q) => q.question.kind === 'fill' && q.question.rests > 0),
          name,
        ).toBe(true);
        if (level === 2) {
          const shown = new Set(round.flatMap((q) => metersShown(q.question)));
          for (const m of sheet.rules.timeSignatures) expect(shown, `${name} ${m}`).toContain(m);
        }
      }
    }
  });

  it('the right answers spread over the places in each family across rounds', () => {
    for (const [part, level] of LEVELS) {
      const byFamily = new Map<string, number[]>();
      for (const round of rounds(part, level)) {
        for (const q of round) {
          if (!('correctIndex' in q.question) || !('options' in q.question)) continue;
          const k = q.question.options.length;
          // a review has one question of each family: the balance is the group's (same number of options)
          const key = part === 'T6.9' ? `all:${k}` : `${q.family}:${k}`;
          const counts = byFamily.get(key) ?? Array.from({ length: k }, () => 0);
          counts[q.question.correctIndex]!++;
          byFamily.set(key, counts);
        }
      }
      for (const [family, counts] of byFamily) {
        // the order of the options leaves places out (respectSemanticOrder): E6 asks 2 to 4 beats
        // among 1 · 2 · 3 · 4; P1 answers 1 and ½ among ¼ · ½ · 1 · 2 (sheet); P2 offers, longest
        // first, the whole value with the original and the added one (both shorter), so 3 and 1½
        // are always 1st or 2nd
        if (['E6', 'P1', 'P2'].includes(family.split(':')[0]!)) continue;
        const total = counts.reduce((a, b) => a + b, 0);
        if (total < 100) continue;
        // a fixed order (lengths, counts) makes some places impossible for some targets: never below 10 %
        for (const c of counts)
          expect(c / total, `${part} N${level} ${family} ${counts.join(',')}`).toBeGreaterThan(0.1);
      }
    }
  });
});

const T6_FAMILIES_BY_CODE = Object.fromEntries(Object.values(T6_FAMILIES).flatMap((f) => Object.entries(f)));

describe('every question of T6 is right in music', () => {
  it('B: bar lines and measures counted from the drawing', () => {
    for (const q of meterOf('B2')) {
      const right = q.options[q.correctIndex]!;
      const shown = q.visual?.type === 'score' ? q.visual.score.bars.length + 1 : undefined;
      if (shown !== undefined) expect(right).toEqual({ kind: 'count', value: shown });
    }
    for (const q of meterOf('B1')) {
      const score = (q.visual as { score: MeterScore }).score;
      const right = q.options[q.correctIndex]!;
      expect(right).toEqual({ kind: 'word', value: score.markedBar === 'end' ? 'finalBar' : 'singleBar' });
    }
  });

  it('F: the time signature, its beats and its unit', () => {
    for (const q of meterOf('F1')) {
      if (q.visual?.type !== 'meter') continue;
      expect(q.options[q.correctIndex]).toEqual({ kind: 'count', value: q.visual.time.beats });
    }
    for (const q of meterOf('F3')) {
      if (q.visual?.type !== 'meter') continue;
      const word = { 2: 'binary', 3: 'ternary', 4: 'quaternary' }[q.visual.time.beats];
      expect(q.options[q.correctIndex]).toEqual({ kind: 'word', value: word });
    }
    for (const q of meterOf('F4')) {
      const score = (q.visual as { score: MeterScore }).score;
      expect(score.time).toBeUndefined();
      const right = q.options[q.correctIndex]!;
      if (right.kind !== 'meter') throw new Error('F4 offers time signatures');
      for (const bar of barsOf(score)) expect(notesUnits(bar)).toBe(measureUnits(right.time));
      // no other option fits the bars
      for (const o of q.options)
        if (o.kind === 'meter' && o !== right)
          expect(barsOf(score).every((bar) => notesUnits(bar) === measureUnits(o.time))).toBe(false);
    }
    for (const q of meterOf('F5')) {
      const time = (q.visual as { time: TimeSignature }).time;
      const fits = q.options.map((o) => o.kind === 'score' && notesUnits(o.score.notes) === measureUnits(time));
      expect(fits.filter(Boolean)).toHaveLength(1);
      expect(fits[q.correctIndex]).toBe(true);
    }
  });

  it('M: Monte o compasso graded by sum and composition; every request has a way to fill', () => {
    for (const q of ofKind('fill')) {
      const solutions = fillSolutions(q);
      expect(solutions.length, JSON.stringify(q)).toBeGreaterThan(0);
      for (const s of solutions.slice(0, 5)) expect(gradeFill(q, s)).toBe('correct');
      if (q.time) expect(q.units + notesUnits(q.prefix ?? [])).toBe(measureUnits(q.time));
    }
    for (const q of meterOf('M3')) {
      const score = (q.visual as { score: MeterScore }).score;
      expect(q.options[q.correctIndex]).toEqual({ kind: 'units', value: capacityOf(score) - notesUnits(score.notes) });
    }
  });

  it('Monte o compasso: ✓ needs the composition asked, ~ is close or the right sum written otherwise', () => {
    const q = ofKind('fill').find((f) => f.rests === 1 && f.pieces >= 3) as FillQuestion;
    const right = fillSolutions(q)[0]!;
    expect(gradeFill(q, right)).toBe('correct');
    // the same sum with no rest is not right
    const noRest = right.map((i) =>
      q.bank[i]!.rest ? q.bank.findIndex((b) => !b.rest && b.figure === q.bank[i]!.figure) : i,
    );
    if (noRest.every((i) => i >= 0)) expect(gradeFill(q, noRest)).not.toBe('correct');
  });

  it('E: exactly one bar that does not close; how much it lacks or exceeds', () => {
    for (const q of meterOf('E1')) {
      const closes = q.options.map((o) => o.kind === 'score' && notesUnits(o.score.notes) === capacityOf(o.score));
      expect(closes.filter((c) => !c)).toHaveLength(1);
      expect(closes[q.correctIndex]).toBe(false);
    }
    for (const q of meterOf('E2')) {
      const score = (q.visual as { score: MeterScore }).score;
      expect(q.options[q.correctIndex]).toEqual({ kind: 'units', value: notesUnits(score.notes) - capacityOf(score) });
    }
    for (const q of meterOf('E6')) {
      const score = (q.visual as { score: MeterScore }).score;
      expect(score.fullRest).toBe(true);
      expect(q.options[q.correctIndex]).toEqual({ kind: 'count', value: score.time!.beats });
    }
  });

  it('L: a tie sums its notes; the one that is not a tie joins two pitches', () => {
    for (const family of ['L1', 'L4']) {
      for (const q of meterOf(family)) {
        const score = (q.visual as { score: MeterScore }).score;
        const first = score.notes[score.pair!]!;
        const second = score.notes[score.pair! + 1]!;
        expect(first.tie).toBe(true);
        expect(first.pitch).toEqual(second.pitch);
        expect(q.options[q.correctIndex]).toEqual({ kind: 'units', value: unitsOf(first) + unitsOf(second) });
        for (const bar of barsOf(score)) expect(notesUnits(bar)).toBe(capacityOf(score));
      }
    }
    for (const family of ['L3', 'L6']) {
      for (const q of meterOf(family)) {
        const wrong = q.options.map((o) => {
          if (o.kind !== 'score') throw new Error('cards');
          const at = o.score.notes.findIndex((x) => x.tie);
          const a = o.score.notes[at]!;
          const b = o.score.notes[at + 1]!;
          return a.pitch!.note.letter !== b.pitch!.note.letter || a.pitch!.octave !== b.pitch!.octave;
        });
        expect(wrong.filter(Boolean)).toHaveLength(1);
        expect(wrong[q.correctIndex]).toBe(true);
      }
    }
  });

  it('P: the dot adds half; the figure inteira lasts one and a half', () => {
    for (const q of meterOf('P1')) {
      const note = (q.visual as { score: MeterScore }).score.notes[0]!;
      expect(q.options[q.correctIndex]).toEqual({
        kind: 'units',
        value: unitsOf({ figure: note.figure }) / 2,
      });
    }
    for (const q of meterOf('P2')) {
      const note = (q.visual as { score: MeterScore }).score.notes[0]!;
      expect(q.options[q.correctIndex]).toEqual({ kind: 'units', value: unitsOf(note) });
    }
    for (const q of meterOf('P6')) {
      const score = (q.visual as { score: MeterScore }).score;
      const right = q.options[q.correctIndex]!;
      if (right.kind !== 'symbol') throw new Error('P6 offers figures');
      expect(notesUnits(score.notes) + unitsOf(right.symbol)).toBe(capacityOf(score));
      expect(q.options.filter((o) => o.kind === 'symbol' && unitsOf(o.symbol) === unitsOf(right.symbol))).toHaveLength(
        1,
      );
    }
  });

  it('O: the meter heard is the one asked; the rhythm heard is the card right', () => {
    for (const q of listenOf('O1')) {
      const right = q.options[q.correctIndex]!;
      if (right.kind !== 'meter') throw new Error('O1 offers meters');
      const gains = q.sounds[0]!.events.filter(isPulse).map((e) => e.gain);
      expect(gains).toHaveLength(METRIC_PULSES);
      const loud = gains.flatMap((g, i) => (g === ACCENT_GAIN.strong ? [i] : []));
      expect(loud[1]! - loud[0]!).toBe(right.value.beats);
    }
    for (const q of listenOf('O4')) {
      const right = q.options[q.correctIndex]!;
      const beats = q.meter!.beats;
      const notes = q.sounds[0]!.events.filter(isNote).map((e) => Math.round(e.at / BEAT_SECONDS) - T6_COUNT_IN);
      const silent = Array.from({ length: beats }, (_, i) => beats + i).filter((b) => !notes.includes(b));
      expect(silent).toEqual([beats + Number(right.value) - 1]);
    }
    for (const q of listenOf('O5')) {
      const right = q.options[q.correctIndex]!;
      if (right.kind !== 'score') throw new Error('O5 offers cards');
      const signatures = q.options.map((o) => (o.kind === 'score' ? meterSignature(o.value.notes) : ''));
      expect(new Set(signatures).size).toBe(3);
      expect(soundedStarts(q.sounds[0]!)).toEqual(starts(right.value.notes));
    }
    for (const q of ofKind('rhythmSequence').filter((r) => r.time)) {
      const notes = q.answer.map((i): MeterNote => ({
        figure: CARD_GROUP[q.cards[i]!].figure,
        rest: CARD_GROUP[q.cards[i]!].rest,
      }));
      expect(notesUnits(notes)).toBe(measureUnits(q.time!));
      expect(soundedStarts(q.heard)).toEqual(starts(notes));
      expect(q.partialMinimum).toBe(Math.ceil(q.places / 2));
      expect(gradeAnswer(q, { order: q.answer }).result).toBe('correct');
    }
  });
});

/** Attack times, in sixteenths from the first pulse. */
const soundedStarts = (sound: Sound) =>
  sound.events.filter(isNote).map((e) => Math.round((e.at / BEAT_SECONDS - T6_COUNT_IN) * QUARTER_BEAT));
const starts = (notes: readonly MeterNote[]) =>
  meterEvents(notes)
    .filter((e) => e.sound)
    .map((e) => e.start);

describe('the sounds of T6', () => {
  it('a metric stimulus: 2 neutral clicks, 12 pulses at 80 BPM with the accents of the sheet, a terminal mark', () => {
    for (const q of [...listenOf('O1'), ...listenOf('O2'), ...listenOf('A4')]) {
      for (const sound of q.sounds) {
        const neutral = sound.events.filter(isNeutral);
        expect(neutral.map((e) => e.at)).toEqual([0, BEAT_SECONDS, (T6_COUNT_IN + METRIC_PULSES) * BEAT_SECONDS]);
        const pulses = sound.events.filter(isPulse);
        expect(pulses.map((e) => e.at)).toEqual(
          pulses.map((_, i) => Math.round((T6_COUNT_IN + i) * BEAT_SECONDS * 1000) / 1000),
        );
        const group = pulses.findIndex((p, i) => i > 0 && p.gain === ACCENT_GAIN.strong);
        const pattern = sheet.rules.accentPatterns[`${group}/4`];
        expect(pulses.slice(0, group).map((p) => p.gain)).toEqual(pattern);
      }
    }
    expect(sheet.rules.bpm).toBe(60 / BEAT_SECONDS);
    expect(sheet.rules.countInBeats).toBe(T6_COUNT_IN);
    expect(sheet.rules.meterStimulusBeats).toBe(METRIC_PULSES);
  });

  it('the timbre of the pulse never goes with a grouping: each one hears both, about half the time', () => {
    for (const family of ['A4', 'A5', 'O1', 'O3']) {
      const byAnswer = new Map<number, (string | undefined)[]>();
      for (const q of listenOf(family)) {
        const timbre = q.sounds[0]!.events.find(isPulse)!.pitch;
        byAnswer.set(q.correctIndex, [...(byAnswer.get(q.correctIndex) ?? []), timbre]);
      }
      for (const [answer, timbres] of byAnswer) {
        const share = timbres.filter((t) => t === timbres[0]).length / timbres.length;
        expect(share, `${family} ${answer}`).toBeGreaterThan(0.3);
        expect(share, `${family} ${answer}`).toBeLessThan(0.7);
      }
    }
  });

  it('the sounds of one question take the same time: nothing but the asked trait tells them apart', () => {
    for (const q of ofKind('listen')) {
      if (q.sounds.length < 2) continue;
      const ends = q.sounds.map((s) => Math.max(...s.events.map((e) => e.at)));
      expect(new Set(ends).size, q.prompt).toBe(1);
    }
  });

  it('a tie is one sound: L5 differs from its pair only by the attack at the bar line', () => {
    for (const q of listenOf('L5')) {
      const [a, b] = q.sounds.map((s) => s.events.filter(isNote).length);
      expect(Math.abs(a! - b!)).toBe(1);
      expect(sameMeter(q.meter!, q.score!.time!)).toBe(true);
    }
  });

  it('every question that is heard needs the sound on', () => {
    for (const q of all()) {
      const heard = q.question.kind === 'listen' || q.question.kind === 'rhythmSequence';
      if (heard) expect((q.question as { soundRequired?: boolean }).soundRequired).toBe(true);
    }
    expect(
      new Set(
        all()
          .filter((q) => q.modality === 'auditory')
          .map((q) => q.question.kind),
      ),
    ).toEqual(new Set(['listen', 'rhythmSequence']));
    expect(timeKey({ beats: 3, unit: 4 })).toBe('3/4');
  });
});

/**
 * T6.8 N1/N2 (sheet: "10 itens distintos"): what the student meets in each question, not only its
 * signature: the question asked, the meter asked, the timbre heard and the sounds (in any order,
 * so two sounds only swapped are the same question). And the accents are as clear in each timbre.
 */
describe('T6.8 N1 and N2: ten questions really different in every round', () => {
  const pulsesOf = (sound: Sound) => sound.events.filter(isPulse);
  /** The beats between strong pulses, read from the gains of the sound itself. */
  const heardMeter = (sound: Sound): number => {
    const gains = pulsesOf(sound).map((e) => e.gain!);
    const strong = gains.flatMap((g, i) => (g === Math.max(...gains) ? [i] : []));
    return strong[1]! - strong[0]!;
  };
  const askedMeter = (q: ListenQuestion): number => {
    const meter = (q as { meter?: { beats: number } }).meter;
    if (meter) return meter.beats;
    const right = q.options[q.correctIndex]!;
    return right.kind === 'meter' ? right.value.beats : (right.value as { marks: string[] }).marks.indexOf('strong', 1);
  };

  it.each([1, 2])('N%i: 1,000 rounds, ten different questions, the right sound in the meter asked', (level) => {
    for (let i = 0; i < 1000; i++) {
      const round = drawEvidencedRound('T6.8', level, i * 7919 + 11, i % 4);
      const met = round.map(({ question }) => {
        const q = question as ListenQuestion;
        const timbres = new Set(q.sounds.flatMap((s) => pulsesOf(s).map((e) => e.pitch)));
        expect(timbres.size, 'one timbre in a question').toBe(1);
        for (const s of q.sounds) {
          const gains = pulsesOf(s).map((e) => e.gain!);
          // the accent: the strong pulse clearly above every other, in either timbre
          expect(Math.max(...gains)).toBe(ACCENT_GAIN.strong);
          expect(gains.filter((g) => g !== ACCENT_GAIN.strong).every((g) => g < ACCENT_GAIN.strong)).toBe(true);
        }
        const target = q.sounds.length > 1 ? q.sounds[q.correctIndex]! : q.sounds[0]!;
        expect(heardMeter(target), `${q.prompt}`).toBe(askedMeter(q));
        expect(gradeAnswer(q, { optionIndex: q.correctIndex }).result).toBe('correct');
        const sounds = q.sounds.map((s) => JSON.stringify(s.events)).sort();
        return JSON.stringify([q.prompt, askedMeter(q), [...timbres], sounds]);
      });
      expect(new Set(met).size, `T6.8 N${level} seed ${i}`).toBe(10);
      // the sheet: at least two timbres in each round, and no timbre that goes with a meter
      const heard = round.flatMap(({ question }) =>
        (question as ListenQuestion).sounds.map((s) => [heardMeter(s), pulsesOf(s)[0]!.pitch] as const),
      );
      expect(new Set(heard.map(([, t]) => t)).size).toBe(2);
      for (const meter of new Set(heard.map(([m]) => m))) {
        expect(new Set(heard.filter(([m]) => m === meter).map(([, t]) => t)).size, `meter ${meter}`).toBe(2);
      }
    }
  });
});
