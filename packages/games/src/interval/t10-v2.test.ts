/**
 * T10 v1.0: the code against its sheet (`docs/trilha/T10-intervalos/CONFIGURACAO.yaml`) and every
 * question against the music. The oracle here counts letters and semitones on its own, apart from
 * `written-interval.ts`, and solves each question again from what the student sees or hears.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { type IntervalClass, type PitchedNote, noteAtStep, writableAndPlayable, staffPosition } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { publicQuestion } from '../contracts/public-question';
import { parseTrailQuestion } from '../contracts/stored-question';
import { type TrailQuestion, answerFits, gradeAnswer, rightAnswerOf } from '../keyboard/questions';
import { gameOf, longestRun, noteAsked, rightAnswerKey } from '../keyboard/rounds';
import { effectiveOf, midiOfPitch } from './t10-test-oracle';
import { midiOfPitchName } from '../listen/pitch';
import type { ListenQuestion } from '../listen/questions';
import { AUTHORIZED_STAGES, STAGES, roundsNeededOnLastLevel } from '../trail/stages';
import type { TrailGame } from '../trail/types';
import { type V2Question, drawLevel, levelSpec } from '../v2';
import { questionSignatures } from '../v2/signature';
import type { IntervalClaim, IntervalOption, IntervalQuestion, IntervalVisual } from './questions';
import { T10_FAMILIES, T10_FAMILY_OBJECTIVES, T10_LEVEL_OBJECTIVES, t10Modality } from './t10-v2';

interface YamlFamily {
  game: string;
  modality: string;
  format: string;
  originLevel: string;
  originObjective: string;
  dimension: string;
}
interface Yaml {
  parts: { id: string; name: string; levels: number }[];
  levels: {
    id: string;
    objectiveId: string;
    dimension: string;
    recipe: Record<string, number>;
    rodadas_boas_d11: number;
  }[];
  families: Record<string, YamlFamily>;
  reviewForms: { id: 'N1' | 'A' | 'B' | 'C'; recipe: Record<string, number>; origins: Record<string, string> }[];
}
const sheet = parse(
  readFileSync(resolve(import.meta.dirname, '../../../../docs/trilha/T10-intervalos/CONFIGURACAO.yaml'), 'utf8'),
) as Yaml;
const stage = STAGES.find((s) => s.id === 'T10')!;

const ROUNDS = 60;
/** The rounds of every level (the last review in its three forms), drawn once for every test. */
const rounds: { name: string; questions: V2Question[] }[] = sheet.levels.flatMap(({ id }) => {
  const [, part, n] = /^(T10\.\d+)\.N(\d)$/.exec(id)!;
  const spec = levelSpec(part!, Number(n))!;
  return (spec.variants ?? [spec.recipe]).flatMap((_, form) =>
    Array.from({ length: ROUNDS }, (__, seed) => ({
      name: spec.variants ? `${id} ${'ABC'[form]}` : id,
      questions: drawLevel(spec, seed * 7919 + 13, seed, form),
    })),
  );
});
const all = rounds.flatMap((r) => r.questions);
const ofFamily = (id: string) => all.filter((q) => q.family === id).map((q) => q.question);

// ---- the oracle

const SHORT = { perfect: 'J', major: 'M', minor: 'm', augmented: 'A', diminished: 'd' } as const;
const short = (c: IntervalClass) => `${c.number}${SHORT[c.quality]}`;
/** The table of the sheet, typed by hand: semitones of every class. */
const TABLE: Readonly<Record<string, number>> = {
  ...{ '1J': 0, '1A': 1, '2d': 0, '2m': 1, '2M': 2, '2A': 3, '3d': 2, '3m': 3, '3M': 4, '3A': 5 },
  ...{ '4d': 4, '4J': 5, '4A': 6, '5d': 6, '5J': 7, '5A': 8, '6d': 7, '6m': 8, '6M': 9, '6A': 10 },
  ...{ '7d': 9, '7m': 10, '7M': 11, '7A': 12, '8d': 11, '8J': 12 },
};
const place = (n: PitchedNote) => 'CDEFGAB'.indexOf(n.note.letter) + 7 * n.octave;
const midi = midiOfPitch;
const size = (pair: readonly PitchedNote[]) => Math.abs(midi(pair[1]!) - midi(pair[0]!));
const number = (pair: readonly PitchedNote[]) => Math.abs(place(pair[1]!) - place(pair[0]!)) + 1;
const named = (pair: readonly PitchedNote[]): string => {
  const found = Object.keys(TABLE).filter((k) => Number(k[0]) === number(pair) && TABLE[k] === size(pair));
  expect(found, JSON.stringify(pair)).toHaveLength(1);
  // the names and the sound never go opposite ways
  expect((place(pair[1]!) - place(pair[0]!)) * (midi(pair[1]!) - midi(pair[0]!))).toBeGreaterThanOrEqual(0);
  return found[0]!;
};
const pairOfVisual = (v: IntervalVisual | undefined): readonly PitchedNote[] => {
  switch (v?.type) {
    case 'names':
    case 'staff':
      return v.pair;
    case 'scale':
      return [v.notes[v.from]!, v.notes[v.to]!];
    case 'measure':
      return effectiveOf(v.score);
    default:
      throw new Error(`no pair in ${v?.type}`);
  }
};
const inversionOf = (c: string) => {
  const quality = { J: 'J', M: 'm', m: 'M', A: 'd', d: 'A' }[c[1]!]!;
  const inverted = `${9 - Number(c[0])}${quality}`;
  expect(TABLE[c]! + TABLE[inverted]!).toBe(12);
  return inverted;
};
const claimHolds = (claim: IntervalClaim, visual?: IntervalVisual): boolean => {
  switch (claim.type) {
    case 'number':
      return number(pairOfVisual(visual)) === claim.value;
    case 'class':
    case 'asked':
      return named(pairOfVisual(visual)) === short(claim.interval);
    case 'inversion':
      return inversionOf(short(claim.from)) === short(claim.to);
    case 'heard':
      expect(TABLE[short(claim.interval)]).toBe(claim.semitones);
      return !claim.proves;
  }
};

/** True when an option answers the question, from what is shown. */
function answers(q: IntervalQuestion, o: IntervalOption): boolean {
  const v = q.visual;
  if (o.kind === 'card') return !claimHolds(o.claim, o.visual);
  if (o.kind === 'pair') {
    if (q.ask === 'whichNumber') return number(o.pair) === q.number;
    if (q.ask === 'whichClass') return named(o.pair) === short(q.interval!);
    // the inversion: one of the two notes stays and the other moves an octave, past the first
    const base = pairOfVisual(v);
    const [low, high] = [midi(base[0]!), midi(base[1]!)];
    const [a, b] = [midi(o.pair[0]!), midi(o.pair[1]!)];
    return (a === high && b === low + 12) || (a === high - 12 && b === low);
  }
  switch (q.ask) {
    case 'presentation':
      return o.kind === 'word' && v?.type === 'staff' && (o.value === 'harmonic') === (v.together ?? false);
    case 'movement': {
      const [a, b] = pairOfVisual(v).map(midi);
      return o.kind === 'word' && o.value === (b! > a! ? 'rises' : b! < a! ? 'falls' : 'stays');
    }
    case 'timeDirection': {
      const [a, b] = pairOfVisual(v).map(midi);
      const together = v?.type === 'staff' && v.together;
      return o.kind === 'word' && o.value === (together ? 'noDirection' : b! > a! ? 'ascending' : 'descending');
    }
    case 'number':
      return o.kind === 'number' && o.value === number(pairOfVisual(v));
    case 'semitones':
      return o.kind === 'semitones' && v?.type === 'keys' && o.value === Math.abs(v.to - v.from);
    case 'inTones':
      return o.kind === 'tones' && v?.type === 'semitones' && o.value === v.value;
    case 'compareNumber':
    case 'compareDistance':
    case 'compareSound': {
      if (v?.type !== 'pairs' || o.kind !== 'word') return false;
      const [a, b] = v.pairs as [PitchedNote[], PitchedNote[]];
      expect(midi(a[0]!)).toBe(midi(b[0]!));
      if (q.ask === 'compareNumber') return (o.value === 'sameNumber') === (number(a) === number(b));
      if (q.ask === 'compareDistance') return (o.value === 'sameDistance') === (size(a) === size(b));
      return (o.value === 'sameSound') === (midi(a[1]!) === midi(b[1]!));
    }
    case 'numberAndDistance':
      return o.kind === 'size' && o.number === number(pairOfVisual(v)) && o.semitones === size(pairOfVisual(v));
    case 'perfectOrNot': {
      const c = named(pairOfVisual(v));
      if (o.kind === 'notPerfect') return Number(c[0]) === o.number && c[1] !== 'J';
      return o.kind === 'class' && short(o.interval) === c;
    }
    case 'changedClass': {
      if (v?.type !== 'change' || o.kind !== 'class') return false;
      const [from, to] = v.pair as [PitchedNote, PitchedNote];
      const accidental = (to.note.accidental + v.semitones) as 0;
      expect(Math.abs(accidental)).toBeLessThanOrEqual(1);
      return short(o.interval) === named([from, { ...to, note: { ...to.note, accidental } }]);
    }
    case 'distanceToPlay':
      return (
        o.kind === 'way' &&
        v?.type === 'order' &&
        o.semitones === TABLE[short(v.interval)] &&
        o.direction === v.direction
      );
    case 'respell': {
      if (v?.type !== 'respell' || o.kind !== 'name') return false;
      const [from, to] = v.pair as [PitchedNote, PitchedNote];
      const accidental = { none: 0, natural: 0, sharp: 1, flat: -1 }[o.name.sign] as 0;
      return [to.octave - 1, to.octave, to.octave + 1].some((octave) => {
        const other = { note: { letter: o.name.letter, accidental }, octave };
        return midi(other) === midi(to) && number([from, other]) === v.interval.number && size([from, other]) <= 12;
      });
    }
    case 'invertedNumber':
      return o.kind === 'number' && v?.type === 'number' && o.value + v.value === 9;
    case 'invertedClass':
      return o.kind === 'class' && v?.type === 'class' && short(o.interval) === inversionOf(short(v.interval));
    default:
      return o.kind === 'class' && short(o.interval) === named(pairOfVisual(v));
  }
}

const heardKeys = (q: ListenQuestion, i: number) => q.sounds[i]!.events.map((e) => midiOfPitchName(e.pitch!));
const heardSize = (q: ListenQuestion, i: number) => {
  const [a, b] = heardKeys(q, i);
  return Math.abs(b! - a!);
};
const isTogether = (q: ListenQuestion, i: number) => q.sounds[i]!.events.every((e) => e.at === 0);

/** The right answers of a listening question, from its sounds alone. */
function heardAnswers(q: ListenQuestion): number[] {
  const fits = q.options.map((o, i): boolean => {
    if (q.prompt === 't10Presentation') return o.value === (isTogether(q, 0) ? 'harmonic' : 'melodic');
    if (q.prompt === 't10WhichTimeline') return o.value === (isTogether(q, 0) ? 'together' : 'sequence');
    if (q.prompt === 't10Movement') {
      const [a, b] = heardKeys(q, 0);
      return o.value === (b! > a! ? 'up' : b! < a! ? 'down' : 'same');
    }
    if (q.prompt === 't10Distance') return o.value === heardSize(q, 0);
    if (q.prompt === 't10BetweenAttacks') {
      const keys = heardKeys(q, 0);
      return o.value === Math.abs(keys[q.between!]! - keys[q.between! - 1]!);
    }
    const at = i + (q.reference ? 1 : 0);
    const sizes = q.sounds.map((_, s) => heardSize(q, s)).slice(q.reference ? 1 : 0);
    if (q.prompt === 't10SameDistance') return heardSize(q, at) === heardSize(q, 0);
    if (q.prompt === 't10WhichDistance') return heardSize(q, at) === q.semitones;
    if (q.prompt === 't10Narrower') return heardSize(q, at) === Math.min(...sizes);
    return heardSize(q, at) === Math.max(...sizes);
  });
  return fits.flatMap((fit, i) => (fit ? [i] : []));
}

// ---- the sheet

import { T10_CARD_PAIRS, askedPair } from './t10-cards';
import { playedCounts } from '../v2/played-recipes';
describe('T10 · the code and the sheet agree', () => {
  it('has the parts, the levels, the objectives and the recipes of the YAML', () => {
    expect(stage.substages.map((s) => [s.id, s.levels])).toEqual(sheet.parts.map((p) => [p.id, p.levels]));
    expect(T10_LEVEL_OBJECTIVES).toEqual(Object.fromEntries(sheet.levels.map((l) => [l.id, l.objectiveId])));
    for (const level of sheet.levels.filter((l) => !l.id.startsWith('T10.11'))) {
      const [part, n] = level.id.split('.N') as [string, string];
      expect(playedCounts(part, Number(n)), level.id).toEqual(level.recipe);
    }
  });

  it('has the 79 families with their level, dimension, game and way of answering', () => {
    expect(Object.keys(T10_FAMILIES)).toEqual(Object.keys(sheet.families));
    for (const [id, family] of Object.entries(sheet.families)) {
      expect(T10_FAMILY_OBJECTIVES[id], id).toBe(T10_LEVEL_OBJECTIVES[family.originLevel]);
      expect(T10_FAMILIES[id]!.game, id).toBe(family.game);
      expect(T10_FAMILIES[id]!.possibleCompetencies, id).toEqual([family.dimension]);
      expect(t10Modality(id) === 'auditory', id).toBe(family.modality === 'auditiva');
      const made = ['ordenacao', 'producao_altura', 'producao_grafica'].includes(family.format);
      if (family.modality !== 'auditiva') expect(t10Modality(id) === 'constructive', id).toBe(made);
    }
  });

  it('has the four review forms with their origins', () => {
    for (const form of sheet.reviewForms) {
      const variant = ['A', 'B', 'C'].indexOf(form.id);
      const played = variant < 0 ? playedCounts('T10.11', 1) : playedCounts('T10.11', 2, variant);
      expect(Object.keys(played).sort(), form.id).toEqual(Object.keys(form.recipe).sort());
      for (const id of Object.keys(played))
        expect(T10_FAMILY_OBJECTIVES[id]).toBe(T10_LEVEL_OBJECTIVES[form.origins[id]!]);
    }
  });

  it('asks for the good rounds of D11', () => {
    for (const part of stage.substages) {
      const last = sheet.levels.find((l) => l.id === `${part.id}.N${part.levels}`)!;
      expect(roundsNeededOnLastLevel(part), part.id).toBe(last.rodadas_boas_d11);
    }
  });

  it('names as the game of each part the one with the most questions', () => {
    for (const part of stage.substages.filter((s) => s.game !== 'mixed')) {
      const count = new Map<TrailGame, number>();
      for (const level of sheet.levels.filter((l) => l.id.startsWith(`${part.id}.N`))) {
        for (const [id, n] of Object.entries(level.recipe)) {
          const { game } = T10_FAMILIES[id]!;
          count.set(game, (count.get(game) ?? 0) + n);
        }
      }
      const games = [part.game as TrailGame, ...(part.extraGames ?? [])];
      expect([...count.keys()].sort()).toEqual([...games].sort());
      expect(games.map((g) => count.get(g)!)).toEqual([...count.values()].sort((a, b) => b - a));
    }
  });

  it('is built and stays closed in production', () => {
    expect(stage.substages.every((s) => s.assetsReady)).toBe(true);
    expect(AUTHORIZED_STAGES).not.toContain('T10');
  });
});

// ---- every question

describe('T10 · every question', () => {
  it('has one right answer, by the music alone', () => {
    for (const { question: q, family } of all) {
      if (q.kind === 'noteInterval') {
        const right = q.options.flatMap((o, i) => (answers(q, o) ? [i] : []));
        expect(right, `${family} ${JSON.stringify(q)}`).toEqual([q.correctIndex]);
        const shown = q.options.map((o) => JSON.stringify(o));
        expect(new Set(shown).size, family).toBe(shown.length);
      } else if (q.kind === 'listen') {
        expect(heardAnswers(q), `${family} ${JSON.stringify(q)}`).toEqual([q.correctIndex]);
      }
    }
  });

  it('is graded right, goes to the device without its answer and comes back whole from the database', () => {
    for (const { question: q, game } of all) {
      const right = rightAnswerOf(q);
      expect(answerFits(q, right)).toBe(true);
      expect(gradeAnswer(q, right).result).toBe('correct');
      expect(gameOf(q)).toBe(game);
      const open = publicQuestion(q);
      for (const secret of ['correctIndex', 'targets', 'targetSign', 'matches', 'answer']) {
        expect(open).not.toHaveProperty(secret);
      }
      const stored = parseTrailQuestion(JSON.parse(JSON.stringify(q)));
      expect(stored.ok && stored.value, stored.ok ? '' : stored.problem).toEqual(q);
    }
  });

  it('writes only what the staffs of T10 hold, with one sign at most', () => {
    for (const { question: q, family } of all) {
      if (q.kind !== 'noteInterval') continue;
      const visuals = [q.visual, ...q.options.map((o) => (o.kind === 'card' ? o.visual : undefined))];
      for (const v of visuals) {
        if (v?.type === 'staff') for (const n of v.pair) expect(writableAndPlayable(n, v.clef), family).toBe(true);
      }
      for (const o of q.options) {
        if (o.kind === 'pair' && o.clef) for (const n of o.pair) expect(writableAndPlayable(n, o.clef)).toBe(true);
      }
    }
  });
});

describe('T10 · what is built', () => {
  const written = (q: Extract<TrailQuestion, { kind: 'place' }>) => {
    const base = noteAtStep(q.targets[0]!, q.clefSign!);
    const accidental = { none: 0, natural: 0, sharp: 1, flat: -1 }[q.targetSign!] as 0;
    return { ...base, note: { ...base.note, accidental } };
  };

  it('taps the key a distance away, and an octave off is wrong, never partial', () => {
    for (const { question: q } of all) {
      if (q.kind !== 'find') continue;
      const p = q.prompt;
      const [target] = q.targets as [number];
      if (p.type !== 'semitones' && p.type !== 'interval' && p.type !== 'heard') throw new Error(p.type);
      const from = midi(p.from);
      expect(q.keyboard.lit).toEqual([from]);
      if (p.type === 'heard') {
        const [a, b] = p.sound.events.map((e) => midiOfPitchName(e.pitch!));
        expect([a, b]).toEqual([from, target]);
        expect(q).toMatchObject({ confirm: true, mustHear: true, soundRequired: true });
      } else {
        const s = p.type === 'semitones' ? p.value : TABLE[short(p.interval)]!;
        expect(target).toBe(from + (p.direction === 'down' ? -s : s));
        if (s > 0) expect(p.direction).toBeDefined();
      }
      expect(gradeAnswer(q, { keys: [target + 12] }).result).toBe('wrong');
    }
  });

  it('writes the note the request asks for, from the fixed one', () => {
    for (const { question: q, family } of all) {
      if (q.kind !== 'place') continue;
      const p = q.prompt;
      const target = written(q);
      expect(writableAndPlayable(target, q.clefSign!)).toBe(true);
      expect(q.targets[0]).toBeGreaterThanOrEqual(q.minStep);
      expect(q.targets[0]).toBeLessThanOrEqual(q.maxStep);
      if (p.type === 'interval') expect(named([p.from, target]), family).toBe(short(p.interval));
      else if (p.type === 'change') {
        expect(named([p.from, target]), family).toBe(short(p.interval));
        expect(target.note.letter).toBe(p.to.note.letter);
        expect(Math.abs(midi(target) - midi(p.to))).toBe(1);
      } else if (p.type === 'number') {
        expect(number([p.from, target])).toBe(p.number);
        expect(target.note.accidental).toBe(0);
      } else if (p.type === 'invert') {
        expect(midi(target) - midi(p.moved)).toBe(p.direction === 'up' ? 12 : -12);
        expect(named([p.moved, p.kept])).toBe(inversionOf(named([p.kept, target])));
      } else throw new Error(p.type);
      const fixed = p.type === 'invert' ? p.kept : 'from' in p ? p.from : undefined;
      expect(staffPosition(fixed!, q.clefSign!).step).toBe(q.context!.step);
      // where the note starts is not the answer, or its sign still has to change
      if (q.start === q.targets[0]) expect(p.type).toBe('change');
    }
  });

  it('grades writing by the place and the sign: ~ another sign, octave or spelling of the key; ✗ the rest', () => {
    // De Fá, 3ª menor acima (clave de fá): Lá♭
    const q: Extract<TrailQuestion, { kind: 'place' }> = {
      kind: 'place',
      index: 0,
      clefSign: 'bass',
      prompt: {
        type: 'interval',
        from: { note: { letter: 'F', accidental: 0 }, octave: 3 },
        interval: { number: 3, quality: 'minor' },
        direction: 'up',
      },
      start: 5,
      minStep: -1,
      maxStep: 12,
      targets: [8],
      signs: true,
      context: { step: 6, sign: 'none' },
      targetSign: 'flat',
    };
    const grade = (step: number, sign: 'none' | 'sharp' | 'flat' | 'natural') => gradeAnswer(q, { step, sign }).result;
    expect(grade(8, 'flat')).toBe('correct');
    expect(grade(8, 'none')).toBe('partial');
    expect(grade(7, 'sharp')).toBe('partial'); // Sol♯: the same key, another name
    expect(grade(1, 'flat')).toBe('partial'); // Lá♭ an octave below
    expect(grade(7, 'none')).toBe('wrong');
    // isolated notes: the sign of the fixed note holds nothing for the one written on its place
    const unison = { ...q, targets: [6], context: { step: 6, sign: 'sharp' as const }, targetSign: 'none' as const };
    expect(gradeAnswer(unison, { step: 6, sign: 'none' }).result).toBe('correct');
    expect(gradeAnswer(unison, { step: 6, sign: 'natural' }).result).toBe('correct');
  });

  it('counts the names from the given one, with one name too many in the bank', () => {
    for (const q of ofFamily('IN08')) {
      if (q.kind !== 'scaleSequence') throw new Error(q.kind);
      const names = q.answer.map((i) => q.bank[i]!).map((n) => (n.kind === 'name' ? n.note : undefined)!);
      const row = [q.pair![0]!, ...names];
      expect(names.at(-1)).toEqual(q.pair![1]);
      expect(row).toHaveLength(number(q.pair!));
      row.slice(1).forEach((n, i) => expect(place(n) - place(row[i]!)).toBe(q.direction === 'up' ? 1 : -1));
      expect(q.bank).toHaveLength(names.length + 1);
    }
  });

  it('links each class to its distance or inversion, with no link in doubt', () => {
    for (const { question: q } of all) {
      if (q.kind !== 'keyPairs') continue;
      const fits = q.left.map((l) =>
        q.right.flatMap((r, i) => {
          if (l.kind !== 'interval') return [];
          if (r.kind === 'semitones') return TABLE[short(l.interval)] === r.value ? [i] : [];
          return r.kind === 'interval' && inversionOf(short(l.interval)) === short(r.interval) ? [i] : [];
        }),
      );
      expect(fits).toEqual(q.matches.map((m) => [m]));
    }
  });
});

describe('T10 · the sound', () => {
  it('is piano from Dó3 to Sol5, 500 ms a note, an attack every 650 ms, all alike', () => {
    for (const { question: q, modality } of all) {
      const sounds =
        q.kind === 'listen' ? q.sounds : q.kind === 'find' && q.prompt.type === 'heard' ? [q.prompt.sound] : [];
      expect(modality === 'auditory').toBe(sounds.length > 0);
      if (q.kind === 'listen') expect(q).toMatchObject({ mustHear: true, soundRequired: true });
      for (const { events, length } of sounds) {
        const together = events.length === 2 && events[1]!.at === 0;
        events.forEach((e, i) => {
          expect(e).toMatchObject({ instrument: 'piano', duration: 0.5, levelDb: together ? -3 : 0 });
          expect(e.at).toBeCloseTo(together ? 0 : i * 0.65, 6);
          const key = midiOfPitchName(e.pitch!);
          expect(key).toBeGreaterThanOrEqual(48);
          expect(key).toBeLessThanOrEqual(79);
        });
        // two together end on the screen when two in a row would
        expect(length).toBe(together ? 1.15 : undefined);
      }
    }
  });

  it('compares pairs from the same note and matches a model from another', () => {
    for (const { question: q } of all) {
      if (q.kind !== 'listen') continue;
      const starts = q.sounds.map((_, i) => heardKeys(q, i)[0]!);
      if (['t10Wider', 't10Narrower', 't10WhichDistance'].includes(q.prompt)) expect(new Set(starts).size).toBe(1);
      if (q.prompt === 't10SameDistance') {
        expect(starts[1]).toBe(starts[2]);
        expect(starts[0]).not.toBe(starts[1]);
      }
      if (q.prompt === 't10Widest') expect(new Set(starts).size).toBe(3);
    }
  });

  it('never lets the register tell the distance: every size starts high and low', () => {
    for (const id of ['IN65', 'IN67', 'IN69', 'IN71']) {
      const lows = new Map<number, number[]>();
      for (const q of ofFamily(id) as ListenQuestion[]) {
        const s = heardSize(q, 0);
        lows.set(s, [...(lows.get(s) ?? []), Math.min(...heardKeys(q, 0))]);
      }
      const means = [...lows.values()].map((v) => v.reduce((a, b) => a + b, 0) / v.length);
      expect(Math.max(...means) - Math.min(...means), id).toBeLessThan(5);
    }
  });

  it('never asks a class or a spelling by ear', () => {
    for (const { question: q } of all) {
      if (q.kind === 'listen') expect(q.options.every((o) => o.kind !== 'names' && o.kind !== 'staff')).toBe(true);
    }
  });
});

describe('T10 · the round', () => {
  it('has the recipe, 10 questions, no run too long and no yes-or-no', () => {
    for (const { name, questions } of rounds) {
      expect(questions, name).toHaveLength(10);
      const qs = questions.map((q) => q.question);
      expect(longestRun(questions.map((q) => q.family))).toBeLessThanOrEqual(3);
      expect(longestRun(qs.map(rightAnswerKey))).toBeLessThanOrEqual(3);
      expect(longestRun(qs.map(noteAsked))).toBeLessThanOrEqual(2);
      if (name.startsWith('T10.11')) {
        expect(new Set(questions.map((q) => q.family)).size).toBe(10);
        expect(questions.filter((q) => q.modality === 'auditory').length).toBeGreaterThanOrEqual(2);
        expect(questions.every((q) => q.origin && q.objective === (name.includes('N1') ? 'T10-O27' : 'T10-O28'))).toBe(
          true,
        );
      } else {
        expect(new Set(questions.map((q) => q.objective))).toEqual(new Set([T10_LEVEL_OBJECTIVES[name]]));
      }
    }
  });

  it('never repeats a question in a round (`noDuplicateSemanticStimulus`)', () => {
    for (const { name, questions } of rounds) {
      const musical = questions.map((q) => questionSignatures(q.question).musical);
      expect(new Set(musical).size, name).toBe(10);
    }
  });

  it('never shows the same two names twice in a round, whatever the drawing', () => {
    for (const { name, questions } of rounds) {
      const seen = questions.flatMap(({ question: q }) => {
        if (q.kind !== 'noteInterval' || (q.visual?.type !== 'names' && q.visual?.type !== 'staff')) return [];
        const [a, b] = q.visual.pair as [PitchedNote, PitchedNote];
        return [`${a.note.letter}${a.note.accidental}>${b.note.letter}${b.note.accidental}:${place(b) - place(a)}`];
      });
      expect(seen.length - new Set(seen).size, `${name} ${seen.join(' ')}`).toBe(0);
    }
  });

  it('never asks the example solved on the card of the level', () => {
    for (const { name, questions } of rounds) {
      const level = Object.keys(T10_CARD_PAIRS).find((l) => name.startsWith(l));
      if (!level) continue;
      const asked = questions.map((q) => askedPair(q.question));
      for (const solved of T10_CARD_PAIRS[level]!) expect(asked, name).not.toContain(solved);
    }
  });

  it('writes on both clefs, about as many times', () => {
    for (const { id } of sheet.levels) {
      const clefs = rounds
        .filter((r) => r.name.startsWith(id))
        .flatMap((r) => r.questions)
        .flatMap(({ question: q }) => {
          if (q.kind === 'place') return [q.clefSign!];
          if (q.kind === 'noteInterval' && q.visual?.type === 'staff') return [q.visual.clef];
          if (q.kind === 'noteInterval' && q.visual?.type === 'measure') return [q.visual.score.clef!];
          return [];
        });
      if (clefs.length === 0) continue;
      const bass = clefs.filter((c) => c === 'bass').length / clefs.length;
      expect(bass, id).toBeGreaterThan(0.38);
      expect(bass, id).toBeLessThan(0.62);
    }
  });
});

/**
 * The universe of each family against its quota, checked before the round engine has to cope with
 * it: how many different questions (by the musical signature) the family gives in the sample. Every
 * family has at least its quota; the ones with a small finite universe are listed with its size.
 */
describe('T10 · universes and quotas', () => {
  it('has, in every family, more different questions than its quota', () => {
    const quota = new Map<string, number>();
    for (const level of sheet.levels.filter((l) => !l.id.startsWith('T10.11'))) {
      for (const [id, n] of Object.entries(level.recipe)) quota.set(id, n);
    }
    const sizes = Object.fromEntries(
      [...quota].map(([id]) => [id, new Set(ofFamily(id).map((q) => questionSignatures(q).musical)).size]),
    );
    if (process.env.SHOW_UNIVERSES) console.log(JSON.stringify(sizes));
    for (const [id, n] of quota) expect(sizes[id], id).toBeGreaterThan(n);
  });
});
