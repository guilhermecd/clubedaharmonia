/**
 * T12 v2.1: the code against its sheet (`docs/trilha/T12-triades-e-cifras/CONFIGURACAO.yaml`) and every
 * question against the music. The oracle is the reference catalog of the sheet typed by hand, apart from
 * `triads.ts`; each question is solved again from what the student sees or hears.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { PitchedNote } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { publicQuestion } from '../contracts/public-question';
import { parseTrailQuestion } from '../contracts/stored-question';
import { type FindQuestion, type PlaceQuestion, answerFits, gradeAnswer, rightAnswerOf } from '../keyboard/questions';
import { gameOf, longestRun, rightAnswerKey } from '../keyboard/rounds';
import { midiOfPitchName } from '../listen/pitch';
import type { ListenQuestion, Sound } from '../listen/questions';
import type { NoteName } from '../pitch/questions';
import { type ScaleSequenceQuestion, rowPitches } from '../scale/questions';
import { AUTHORIZED_STAGES, STAGES, roundsNeededOnLastLevel } from '../trail/stages';
import type { TrailGame } from '../trail/types';
import { type V2Question, drawLevel, levelSpec } from '../v2';
import { playedCounts } from '../v2/played-recipes';
import { questionSignatures } from '../v2/signature';
import type { ChordOption, ChordQuestion, ChordSymbol, ChordVisual } from './questions';
import { t12Dimension, t12Modality } from './t12-v2';

type Form = 'A' | 'B' | 'C';
interface Yaml {
  substages: {
    id: string;
    dimension: string;
    levels: {
      id: string;
      objective: string;
      recipe?: Record<string, number>;
      recipes?: Record<Form, Record<string, number>>;
      good_rounds_D11: number;
    }[];
  }[];
  families: Record<string, { game: string; modality: string; dimension: string; arity?: number }>;
  reviewOrigins: Record<Form, Record<string, string>>;
}
const sheet = parse(
  readFileSync(resolve(import.meta.dirname, '../../../../docs/trilha/T12-triades-e-cifras/CONFIGURACAO.yaml'), 'utf8'),
) as Yaml;
const stage = STAGES.find((s) => s.id === 'T12')!;
const levels = sheet.substages.flatMap((s) => s.levels);

/** The objective a question records: T12-O01 to O25, one per level. */
const objectiveOf = (level: string) => `T12-${levels.find((l) => l.id === level)!.objective}`;

const ROUNDS = 30;
/** The rounds of every level (the review in its three forms), drawn once for every test. */
const rounds: { name: string; questions: V2Question[] }[] = levels.flatMap(({ id }) => {
  const [, part, n] = /^(T12\.\d+)\.N(\d)$/.exec(id)!;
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
const chords = all.flatMap(({ question: q, family }) => (q.kind === 'chord' ? [{ q, family }] : []));

// ---- the oracle: the 34 triads of the sheet, typed by hand

type Quality = 'major' | 'minor' | 'dim' | 'aug';
const CATALOG: Readonly<Record<string, Partial<Record<Quality, string>>>> = {
  C: { major: 'C E G', minor: 'C Eb G', dim: 'C Eb Gb', aug: 'C E G#' },
  D: { major: 'D F# A', minor: 'D F A', dim: 'D F Ab', aug: 'D F# A#' },
  E: { major: 'E G# B', minor: 'E G B', dim: 'E G Bb', aug: 'E G# B#' },
  F: { major: 'F A C', minor: 'F Ab C', dim: 'F Ab Cb', aug: 'F A C#' },
  G: { major: 'G B D', minor: 'G Bb D', dim: 'G Bb Db', aug: 'G B D#' },
  A: { major: 'A C# E', minor: 'A C E', dim: 'A C Eb', aug: 'A C# E#' },
  B: { major: 'B D# F#', minor: 'B D F#', dim: 'B D F' },
  Bb: { major: 'Bb D F', minor: 'Bb Db F', dim: 'Bb Db Fb', aug: 'Bb D F#' },
  Eb: { major: 'Eb G Bb', minor: 'Eb Gb Bb', aug: 'Eb G B' },
};
const VECTOR: Readonly<Record<Quality, readonly [number, number]>> = {
  major: [4, 7],
  minor: [3, 7],
  dim: [3, 6],
  aug: [4, 8],
};
const QUALITY_OF_MARK: Readonly<Record<string, Quality>> = {
  major: 'major',
  maj: 'major',
  capitalM: 'major',
  minor: 'minor',
  min: 'minor',
  minus: 'minor',
  flatFifth: 'dim',
  degree: 'dim',
  dim: 'dim',
  sharpFifth: 'aug',
  plus: 'aug',
  aug: 'aug',
  aum: 'aug',
};
const PC: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SIGN: Readonly<Record<string, number>> = { '': 0, '#': 1, b: -1 };

const nameOf = (n: NoteName) => `${n.letter}${{ none: '', natural: '', sharp: '#', flat: 'b' }[n.sign]}`;
const nameOfPitch = (p: PitchedNote) => `${p.note.letter}${{ 0: '', 1: '#', [-1]: 'b' }[p.note.accidental as 0]}`;
const midi = (p: PitchedNote) => 12 * (p.octave + 1) + PC[p.note.letter]! + p.note.accidental;
const pc = (name: string) => (PC[name[0]!]! + SIGN[name.slice(1)]! + 12) % 12;
const triad = (root: string, quality: Quality): string[] | undefined => CATALOG[root]?.[quality]?.split(' ');
const same = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const sameSet = (a: readonly string[], b: readonly string[]) => same([...a].sort(), [...b].sort());

interface Read {
  root: string;
  quality: Quality;
  /** The bass: 0 the root, 1 the third, 2 the fifth. */
  state: number;
}
/** The triad of three written notes, the lowest first, looked up in the table. */
function read(notes: readonly PitchedNote[]): Read | undefined {
  const names = notes.map(nameOfPitch);
  for (const [root, qualities] of Object.entries(CATALOG))
    for (const [quality, spelled] of Object.entries(qualities)) {
      const right = spelled.split(' ');
      if (sameSet(names, right)) return { root, quality: quality as Quality, state: right.indexOf(names[0]!) };
    }
  return undefined;
}
const ofSymbol = ({ root, mark, bass }: ChordSymbol): Read => {
  const quality = QUALITY_OF_MARK[mark]!;
  const names = triad(nameOf(root), quality);
  return { root: nameOf(root), quality, state: bass ? (names?.indexOf(nameOf(bass)) ?? -1) : 0 };
};
const eq = (a: Read | undefined, b: Read | undefined) =>
  Boolean(a && b) && a!.root === b!.root && a!.quality === b!.quality && a!.state === b!.state;
const notesOf = (v: ChordVisual | undefined): readonly PitchedNote[] =>
  v?.type === 'names' || v?.type === 'staff' ? v.notes : [];
const rising = (notes: readonly PitchedNote[]) => notes.every((n, i) => i === 0 || midi(n) > midi(notes[i - 1]!));

const STATE_WORD = ['rootPosition', 'firstInversion', 'secondInversion'];
const PARTS = ['root', 'third', 'fifth'];
const MOVES: Readonly<Record<string, readonly [number, number]>> = {
  lowerThird: [-1, 0],
  raiseThird: [1, 0],
  lowerFifth: [0, -1],
  raiseFifth: [0, 1],
};

/** Whether an option answers a question, from what is written alone. */
function answers(q: ChordQuestion, o: ChordOption): boolean {
  const v = q.visual;
  const shown = read(notesOf(v));
  const symbol = v?.type === 'symbol' ? v.symbol : undefined;
  const told = symbol && ofSymbol(symbol);
  const value = o.kind === 'word' ? o.value : undefined;
  const name = o.kind === 'name' || o.kind === 'letter' ? nameOf(o.name) : undefined;
  const asked = shown ?? told;
  const parts = asked && triad(asked.root, asked.quality)!;
  switch (q.ask) {
    case 'stacksInThirds': {
      if (o.kind !== 'names') return false;
      const letters = o.notes.map((n) => 'CDEFGAB'.indexOf(n.note.letter) + 7 * n.octave);
      return letters.some((_, i) => {
        const from = letters[i]!;
        const steps = letters.map((l) => (((l - from) % 7) + 7) % 7);
        return same([...steps].sort(), [0, 2, 4]);
      });
    }
    case 'presentation': {
      if (v?.type !== 'attacks') return false;
      return value === `${v.heights.length === 2 ? 'two' : 'three'}${v.together ? 'Together' : 'InARow'}`;
    }
    case 'markedPart': {
      const marked = v?.type === 'names' || v?.type === 'staff' ? v.marked! : -1;
      return value === PARTS[parts!.indexOf(nameOfPitch(notesOf(v)[marked]!))];
    }
    case 'noteOfPart':
    case 'spellPart':
      return name === parts![PARTS.indexOf(q.part!)];
    case 'letterOfNote': {
      const note = v?.type === 'note' ? nameOf(v.name) : nameOfPitch(notesOf(v)[0]!);
      return name === note;
    }
    case 'noteOfLetter':
      return v?.type === 'letter' && name === nameOf(v.name);
    case 'intervals': {
      if (o.kind !== 'intervals') return false;
      const size = { '3 major': 4, '3 minor': 3, '5 perfect': 7, '5 diminished': 6, '5 augmented': 8 };
      const of = (i: { number: number; quality: string }) => size[`${i.number} ${i.quality}` as keyof typeof size];
      return same([of(o.third), of(o.fifth)], VECTOR[shown!.quality]);
    }
    case 'notesOfTriad':
      return (
        o.kind === 'names' && same(o.notes.map(nameOfPitch), triad(nameOf(q.triad!.root), q.triad!.quality as Quality)!)
      );
    case 'notesOfSymbol':
    case 'staffOfSymbol':
      return (o.kind === 'names' || o.kind === 'staff') && eq(read(o.notes), told) && rising(o.notes);
    case 'symbolOfNotes':
      return o.kind === 'symbol' && eq(ofSymbol(o.symbol), shown);
    case 'newThird':
      return name === triad(shown!.root, 'minor')![1];
    case 'quality':
      return value === shown!.quality;
    case 'wrongLabel':
    case 'wrongStaff':
      return o.kind === 'card' && o.claim.type === 'symbol' && !eq(read(notesOf(o.visual)), ofSymbol(o.claim.symbol));
    case 'thirdsOfSymbol': {
      const [third, fifth] = VECTOR[told!.quality];
      return o.kind === 'thirds' && same(o.semitones, [third, fifth - third]);
    }
    case 'operation': {
      if (v?.type !== 'change') return false;
      const [a, b] = [VECTOR[ofSymbol(v.from).quality], VECTOR[ofSymbol(v.to).quality]];
      return same(MOVES[value!]!, [b[0] - a[0], b[1] - a[1]]);
    }
    case 'whatItTells': {
      const open = ['degree', 'dim'].includes(symbol!.mark) && q.context !== 'threeNotes';
      if (open) return value === 'threeOrFour';
      return value === { major: 'isMajor', minor: 'isMinor', dim: 'isDim', aug: 'isAug' }[told!.quality];
    }
    case 'wrongReading': {
      if (o.kind !== 'card' || o.visual.type !== 'symbol') return false;
      const { claim } = o;
      const seen = ofSymbol(o.visual.symbol);
      if (claim.type === 'rootIs') return nameOf(claim.name) !== seen.root;
      if (claim.type === 'triad') return nameOf(claim.triad.root) !== seen.root || claim.triad.quality !== seen.quality;
      return claim.type === 'sameAs' && !eq(ofSymbol(claim.symbol), seen);
    }
    case 'rootOfNotes':
      return name === shown!.root;
    case 'bassOfNotes': {
      const lowest = [...notesOf(v)].sort((a, b) => midi(a) - midi(b))[0]!;
      return name === nameOfPitch(lowest);
    }
    case 'sameState':
      return o.kind === 'names' && eq(read(o.notes), shown) && rising(o.notes);
    case 'state':
      return value === STATE_WORD[shown!.state];
    case 'bassOfInversion':
      return name === parts![q.inversion!];
    case 'qualityInScale':
      return v?.type === 'scale' && value === read(v.marked.map((i) => v.notes[i]!))!.quality;
    case 'symbolInScale': {
      if (v?.type !== 'scale' || o.kind !== 'symbol') return false;
      const [at] = v.marked;
      return eq(ofSymbol(o.symbol), read([at!, at! + 2, at! + 4].map((i) => v.notes[i]!)));
    }
    case 'realization': {
      if (o.kind !== 'score') return false;
      const [struck, ...rest] = o.score.notes;
      const beats = { whole: 4, half: struck!.dotted ? 3 : 2 }[struck!.figure as 'whole' | 'half'];
      expect(rest.every((n) => n.rest)).toBe(true);
      return beats === q.beats && eq(read([struck!.pitch!, ...struck!.above!]), told);
    }
    case 'factOfExcerpt': {
      if (v?.type !== 'excerpt' || o.kind !== 'fact') return false;
      const marked = ofSymbol(v.symbols[v.marked]!);
      if (o.fact === 'rootIs') return nameOf(o.name!) === marked.root;
      if (o.fact === 'tonicIs') return nameOf(o.name!) === nameOf(v.tonic);
      // one chord never changes the key of a stretch
      return o.fact === 'qualityIs' && o.quality === marked.quality;
    }
  }
}

// ---- by ear

/** The keys of a sound, attack by attack. */
function attacksOf(sound: ListenQuestion['sounds'][number]): number[][] {
  const at = new Map<number, number[]>();
  for (const e of sound.events) at.set(e.at, [...(at.get(e.at) ?? []), midiOfPitchName(e.pitch!)]);
  return [...at].sort(([a], [b]) => a - b).map(([, keys]) => keys.sort((a, b) => a - b));
}
const heard = (q: ListenQuestion, i = 0) => attacksOf(q.sounds[i]!).flat();
/** The quality of a closed chord from its root. */
const heardQuality = (keys: readonly number[]): Quality | undefined => {
  const [root, third, fifth] = [...keys].sort((a, b) => a - b);
  return (Object.keys(VECTOR) as Quality[]).find((k) => same(VECTOR[k], [third! - root!, fifth! - root!]));
};
/** The part in the bass, against a root told: its distance in semitones, whatever the octave. */
const heardState = (keys: readonly number[], root: string, quality: Quality): number => {
  const above = (Math.min(...keys) - pc(root) + 120) % 12;
  return [0, ...VECTOR[quality]].indexOf(above);
};

/** The options right by what is heard alone. */
function heardAnswers(q: ListenQuestion): number[] {
  const text = (value: string) => q.options.flatMap((o, i) => (o.kind === 'text' && o.value === value ? [i] : []));
  const chord = q.chord && { root: nameOf(q.chord.root), quality: q.chord.quality as Quality };
  const tests = q.sounds.slice(q.reference ? 1 : 0).map((_, i) => heard(q, i + (q.reference ? 1 : 0)));
  const which = (test: (keys: number[]) => boolean) => tests.flatMap((keys, i) => (test(keys) ? [i] : []));
  switch (q.prompt) {
    case 'soundsAndTime': {
      const attacks = attacksOf(q.sounds[0]!);
      return q.options.flatMap((o, i) =>
        o.kind === 'attacks' && o.value.length === attacks.flat().length && o.together === (attacks.length === 1)
          ? [i]
          : [],
      );
    }
    case 'sameQuality':
      return which((keys) => heardQuality(keys) === heardQuality(heard(q, 0)));
    case 'whichMinorTriad':
      return which((keys) => heardQuality(keys) === 'minor');
    case 'whichLowerFifth':
    case 'whichHigherFifth': {
      const model = heard(q, 0);
      const by = q.prompt === 'whichLowerFifth' ? -1 : 1;
      return which((keys) => same(keys, [model[0], model[1], model[2]! + by]));
    }
    case 'triadQuality':
      return text(
        { major: 'triadMajor', minor: 'triadMinor', dim: 'triadDim', aug: 'triadAug' }[heardQuality(heard(q))!],
      );
    case 'triadThirds': {
      const [a, b, c] = heard(q);
      return q.options.flatMap((o, i) => (o.kind === 'thirds' && same(o.value, [b! - a!, c! - b!]) ? [i] : []));
    }
    case 'triadKeys':
      return q.options.flatMap((o, i) => (o.kind === 'keys' && same(o.value.lit, heard(q)) ? [i] : []));
    case 'whatMoved': {
      const [a, b] = [heard(q, 0), heard(q, 1)];
      const moved = b.map((k, i) => k - a[i]!);
      return text(
        { '0,-1,0': 'thirdDown', '0,1,0': 'thirdUp', '0,0,-1': 'fifthDown', '0,0,1': 'fifthUp' }[moved.join()]!,
      );
    }
    case 'bassPart':
      return text(['partRoot', 'partThird', 'partFifth'][heardState(tests[0]!, chord!.root, chord!.quality)]!);
    case 'triadState':
      return text(['stateRoot', 'stateFirst', 'stateSecond'][heardState(tests[0]!, chord!.root, chord!.quality)]!);
    case 'whichInversion':
      return which((keys) => heardState(keys, chord!.root, chord!.quality) === q.chord!.inversion);
    case 'chordOfBar': {
      const attacks = attacksOf(q.sounds[0]!);
      const [first, again] = attacks.slice((q.chord!.bar! - 1) * 2);
      expect(first).toEqual(again);
      return q.options.flatMap((o, i) =>
        o.kind === 'symbol' &&
        first![0]! % 12 === pc(nameOf(o.value.root)) &&
        ofSymbol(o.value).quality === heardQuality(first!)
          ? [i]
          : [],
      );
    }
    default:
      throw new Error(`no oracle for ${q.prompt}`);
  }
}

// ---- the sheet

describe('T12 · the code and the sheet agree', () => {
  it('has the parts, the levels, the dimensions and the recipes of the YAML', () => {
    expect(stage.substages.map((s) => [s.id, s.levels])).toEqual(sheet.substages.map((p) => [p.id, p.levels.length]));
    expect(levels).toHaveLength(25);
    expect(new Set(levels.map((l) => l.objective)).size).toBe(25);
    for (const part of sheet.substages) {
      for (const level of part.levels.filter((l) => l.recipe)) {
        const [id, n] = level.id.split('.N') as [string, string];
        expect(playedCounts(id, Number(n)), level.id).toEqual(level.recipe);
        expect([...new Set(Object.keys(level.recipe!).map(t12Dimension))], level.id).toEqual([`C24.${part.dimension}`]);
      }
    }
  });

  it('has the 73 families with their dimension, game, number of answers and way of answering', () => {
    expect(Object.keys(sheet.families)).toHaveLength(73);
    expect(new Set(all.map((q) => q.family))).toEqual(new Set(Object.keys(sheet.families)));
    for (const [id, f] of Object.entries(sheet.families)) {
      expect(t12Dimension(id), id).toBe(`C24.${f.dimension}`);
      expect(t12Modality(id) === 'auditory', id).toBe(f.modality === 'auditiva');
      const drawn = all.filter((q) => q.family === id);
      expect(new Set(drawn.map((q) => q.game)), id).toEqual(new Set([f.game]));
      for (const { question: q } of drawn) if (f.arity && 'options' in q) expect(q.options, id).toHaveLength(f.arity);
    }
  });

  it('has the three review forms with their origins', () => {
    const { recipes } = levels.find((l) => l.recipes)!;
    (['A', 'B', 'C'] as const).forEach((form, i) => {
      expect(playedCounts('T12.11', 1, i)).toEqual(recipes![form]);
      expect(Object.keys(sheet.reviewOrigins[form]).sort()).toEqual(Object.keys(recipes![form]).sort());
      for (const { questions } of rounds.filter((r) => r.name === `T12.11.N1 ${form}`))
        for (const q of questions) {
          expect(q.origin).toBe(sheet.reviewOrigins[form][q.family]);
          expect(q.objective).toBe(objectiveOf('T12.11.N1'));
        }
    });
  });

  it('asks for the good rounds of D11, 37 in all', () => {
    for (const part of stage.substages)
      expect(roundsNeededOnLastLevel(part), part.id).toBe(
        levels.find((l) => l.id === `${part.id}.N${part.levels}`)!.good_rounds_D11,
      );
    expect(levels.reduce((sum, l) => sum + l.good_rounds_D11, 0)).toBe(37);
  });

  it('names as the game of each part one with the most questions', () => {
    for (const part of sheet.substages.filter((p) => p.levels[0]!.recipe)) {
      const count = new Map<string, number>();
      for (const [id, n] of part.levels.flatMap((l) => Object.entries(l.recipe!)))
        count.set(sheet.families[id]!.game, (count.get(sheet.families[id]!.game) ?? 0) + n);
      const built = stage.substages.find((s) => s.id === part.id)!;
      const games = [built.game as TrailGame, ...(built.extraGames ?? [])];
      expect([...count.keys()].sort(), part.id).toEqual([...games].sort());
      expect(count.get(games[0]!), part.id).toBe(Math.max(...count.values()));
    }
  });

  it('is built and stays closed in production', () => {
    expect(stage.substages.every((s) => s.assetsReady)).toBe(true);
    expect(AUTHORIZED_STAGES).not.toContain('T12');
  });
});

// ---- every question

describe('T12 · every question', () => {
  it('has one right answer, by the writing alone', () => {
    for (const { q, family } of chords) {
      const where = `${family} ${JSON.stringify(q)}`;
      expect(
        q.options.flatMap((o, i) => (answers(q, o) ? [i] : [])),
        where,
      ).toEqual([q.correctIndex]);
      expect(new Set(q.options.map((o) => JSON.stringify(o))).size, where).toBe(q.options.length);
    }
  });

  it('has one right answer, by the ear alone', () => {
    for (const { question: q, family } of all)
      if (q.kind === 'listen') expect(heardAnswers(q), `${family} ${JSON.stringify(q)}`).toEqual([q.correctIndex]);
  });

  it('is graded right, goes to the device without its answer and comes back whole from the database', () => {
    for (const { question: q, game } of all) {
      const right = rightAnswerOf(q);
      expect(answerFits(q, right)).toBe(true);
      expect(gradeAnswer(q, right).result).toBe('correct');
      expect(gameOf(q)).toBe(game);
      const open = publicQuestion(q);
      for (const secret of ['correctIndex', 'targets', 'targetSigns', 'matches', 'answer'])
        expect(open).not.toHaveProperty(secret);
      const stored = parseTrailQuestion(JSON.parse(JSON.stringify(q)));
      expect(stored.ok && stored.value, stored.ok ? '' : stored.problem).toEqual(q);
    }
  });

  it('writes on the staffs only between Lá3 and Dó6, Dó2 and Mi4, in simple accidentals', () => {
    const fits = (clef: string, n: PitchedNote) => {
      const step = 'CDEFGAB'.indexOf(n.note.letter) + 7 * n.octave;
      const [low, high] = clef === 'treble' ? [5 + 21, 42] : [14, 2 + 28];
      return step >= low! && step <= high! && Math.abs(n.note.accidental) <= 1;
    };
    let seen = 0;
    const check = (v: { clef: string; notes: readonly PitchedNote[] }, family: string) => {
      seen++;
      for (const n of v.notes) expect(fits(v.clef, n), `${family} ${JSON.stringify(v)}`).toBe(true);
    };
    for (const { q, family } of chords) {
      if (q.visual?.type === 'staff') check(q.visual, family);
      for (const o of q.options) {
        if (o.kind === 'staff') check(o, family);
        if (o.kind === 'card' && o.visual.type === 'staff') check(o.visual, family);
        if (o.kind === 'score') {
          const [n] = o.score.notes;
          check({ clef: o.score.clef!, notes: [n!.pitch!, ...n!.above!] }, family);
        }
      }
    }
    expect(seen).toBeGreaterThan(1000);
  });
});

describe('T12 · symbols and what the material says of them', () => {
  const CANONICAL = ['major', 'minor', 'flatFifth', 'sharpFifth'];
  const marksIn = (value: unknown): string[] =>
    [...JSON.stringify(value).matchAll(/"mark":"(\w+)"/g)].map((m) => m[1]!);
  const OPEN = ['degree', 'dim'];

  it('writes C, Cm, Cm(♭5) and C(♯5) everywhere but in TR70–73', () => {
    for (const { question, family } of all)
      if (!['TR70', 'TR71', 'TR72', 'TR73'].includes(family))
        for (const mark of marksIn(question)) expect(CANONICAL, family).toContain(mark);
  });

  it('gives the note on three notes only with ° or dim, and never explains the other marks', () => {
    for (const { question: q, family } of all) {
      if (family === 'TR70' && q.kind === 'keyPairs')
        expect(q.context).toBe(marksIn(q).some((m) => OPEN.includes(m)) ? 'threeNotes' : undefined);
      if (family === 'TR72' && q.kind === 'chord')
        expect(q.context).toBe(marksIn(q).some((m) => OPEN.includes(m)) ? 'threeNotes' : undefined);
      if (family === 'TR73' && q.kind === 'find' && q.prompt.type === 'chord')
        expect(q.prompt.context).toBe(OPEN.includes(q.prompt.symbol.mark) ? 'threeNotes' : undefined);
    }
  });

  it('TR70: one root, three qualities, never M beside a minor chord, and one pairing', () => {
    for (const q of ofFamily('TR70')) {
      if (q.kind !== 'keyPairs') continue;
      const symbols = (cards: typeof q.left) => cards.flatMap((c) => (c.kind === 'symbol' ? [c.symbol] : []));
      const [left, right] = [symbols(q.left), symbols(q.right)];
      expect(new Set([...left, ...right].map((s) => nameOf(s.root))).size).toBe(1);
      expect(new Set(left.map((s) => ofSymbol(s).quality)).size).toBe(3);
      if (left.some((s) => ofSymbol(s).quality === 'minor')) expect(left.map((s) => s.mark)).not.toContain('capitalM');
      expect(left.map((s) => right.findIndex((r) => eq(ofSymbol(r), ofSymbol(s))))).toEqual(q.matches);
      expect(right.every((s) => CANONICAL.includes(s.mark))).toBe(true);
    }
  });

  it('M is asked in TR70 (never beside a minor chord) and never shown in TR72, where maj stands for the major', () => {
    const marksOf = (id: string) => new Set(ofFamily(id).flatMap((q) => marksIn(q)));
    expect(marksOf('TR70')).toContain('capitalM');
    expect(marksOf('TR72')).toContain('maj');
    expect(marksOf('TR72')).not.toContain('capitalM');
  });

  it('TR71: the three cases once in each regular round; B and C under the same words, "pode ser" always there', () => {
    const caseOf = (q: ChordQuestion) =>
      q.context === 'threeNotes' ? 'told' : OPEN.includes(marksIn(q.visual)[0]!) ? 'untold' : 'plain';
    const words = (q: ChordQuestion) => q.options.map((o) => (o.kind === 'word' ? o.value : ''));
    for (const { name, questions } of rounds) {
      const asked = questions.flatMap(({ question: q, family }) =>
        family === 'TR71' && q.kind === 'chord' ? [q] : [],
      );
      if (name === 'T12.7.N3') expect(asked.map(caseOf).sort()).toEqual(['plain', 'told', 'untold']);
      for (const q of asked) {
        expect(words(q)).toContain('threeOrFour');
        if (caseOf(q) !== 'told') expect(q.context).toBe('unexplained');
        if (caseOf(q) === 'untold') expect(words(q)).toEqual(expect.arrayContaining(['alwaysThree', 'alwaysFour']));
        if (caseOf(q) === 'plain') expect(['maj', 'capitalM']).not.toContain(marksIn(q.visual)[0]);
      }
    }
    // the review draws any of the three, never only the open one
    const review = rounds
      .filter((r) => r.name === 'T12.11.N1 B')
      .flatMap((r) =>
        r.questions.flatMap(({ question: q }) => (q.kind === 'chord' && q.ask === 'whatItTells' ? [caseOf(q)] : [])),
      );
    expect(new Set(review)).toEqual(new Set(['told', 'untold', 'plain']));
  });

  it('TR73: one diminished and one augmented in each round', () => {
    for (const { questions } of rounds.filter((r) => r.name === 'T12.7.N3')) {
      const marks = questions.flatMap(({ question: q, family }) => (family === 'TR73' ? marksIn(q) : []));
      expect(marks.map((m) => QUALITY_OF_MARK[m]).sort()).toEqual(['aug', 'dim']);
    }
  });
});

// ---- what is built

describe('T12 · what is built', () => {
  const finds = all.flatMap(({ question: q, family }) => (q.kind === 'find' ? [{ q, family }] : []));
  const lit = (q: FindQuestion) => q.keyboard.lit.at(-1)!;

  it('asks for the two other keys over the lit one, which is never among them', () => {
    for (const { q, family } of finds) {
      expect(q, family).toMatchObject({ multiSelect: true, confirm: true });
      expect(q.targets).not.toContain(lit(q));
      if (q.prompt.type === 'chord') {
        const told = ofSymbol(q.prompt.symbol);
        const parts = triad(told.root, told.quality)!;
        expect(lit(q)).toBe(midi(q.prompt.from));
        expect(nameOfPitch(q.prompt.from)).toBe(parts[told.state]);
        if (!q.prompt.anyOctave) expect(q.targets.map((k) => k - lit(q))).toEqual(VECTOR[told.quality]);
        else {
          // C/E: every key above the bass with one of the two other names
          const others = parts.filter((_, i) => i !== told.state).map(pc);
          expect(q.targets.every((k) => k > lit(q) && others.includes(k % 12))).toBe(true);
          expect(new Set(q.targets.map((k) => k % 12)).size).toBe(2);
        }
      } else if (q.prompt.type === 'heardChord') {
        const [root, ...chord] = attacksOf(q.prompt.sound);
        expect(root).toEqual([lit(q)]);
        expect(chord.flat().sort((a, b) => a - b)).toEqual([lit(q), ...q.targets]);
      }
    }
  });

  it('grades the keys: two right ✓, one ~ (alone or with a wrong one), none or a third key ✗, in any order', () => {
    for (const { q } of finds.slice(0, 300)) {
      if (q.prompt.type === 'chord' && q.prompt.anyOctave) continue;
      const [a, b] = q.targets as [number, number];
      const result = (...keys: number[]) => gradeAnswer(q, { keys }).result;
      expect([result(a, b), result(b, a), result(a), result(b)]).toEqual(['correct', 'correct', 'partial', 'partial']);
      expect([result(a, b + 1), result(b + 1, a)]).toEqual(['partial', 'partial']);
      expect([result(a + 1), result(a, b, b + 1), result(a + 1, b + 1)]).toEqual(['wrong', 'wrong', 'wrong']);
    }
  });

  it('TR54: any octave above the bass, one key of each note; what was tapped right stays right', () => {
    for (const { q } of finds.filter((f) => f.family === 'TR54')) {
      const classes = [...new Set(q.targets.map((k) => k % 12))];
      const [one, two] = classes.map((c) => q.targets.filter((k) => k % 12 === c)) as [number[], number[]];
      for (const a of one) {
        for (const b of two) expect(gradeAnswer(q, { keys: [a, b] }).result).toBe('correct');
        const half = gradeAnswer(q, { keys: [a] });
        expect(half.result).toBe('partial');
        expect(half.correctKeys).toContain(a);
      }
      if (one.length > 1) expect(gradeAnswer(q, { keys: [one[0]!, one[1]!, two[0]!] }).result).toBe('wrong');
    }
    expect(finds.some((f) => f.family === 'TR54' && f.q.targets.length > 2)).toBe(true);
  });

  it('writes the third and the fifth of the symbol on the staff, in any order (TR43)', () => {
    const LINES = { treble: 2 + 28, bass: 4 + 14 };
    const ACC = { none: '', natural: '', sharp: '#', flat: 'b' };
    const places = ofFamily('TR43') as PlaceQuestion[];
    expect(places.length).toBeGreaterThan(50);
    for (const q of places) {
      if (q.prompt.type !== 'chord') continue;
      const told = ofSymbol(q.prompt.symbol);
      const base = LINES[q.clefSign!];
      const name = (n: { step: number; sign: keyof typeof ACC }) => `${'CDEFGAB'[(base + n.step) % 7]}${ACC[n.sign]}`;
      const right = q.targets.map((step, i) => ({ step, sign: q.targetSigns![i]! }));
      expect([name(q.context!), ...right.map(name)]).toEqual(triad(told.root, told.quality));
      expect(right.map((n) => n.step - q.context!.step)).toEqual([2, 4]);
      expect(q.minStep).toBeLessThan(right[0]!.step);
      expect(q.maxStep).toBeGreaterThanOrEqual(right[1]!.step);
      const result = (...notes: typeof right) => gradeAnswer(q, { notes }).result;
      const [third, fifth] = right as [(typeof right)[0], (typeof right)[0]];
      const off = { ...fifth, sign: fifth.sign === 'sharp' ? ('none' as const) : ('sharp' as const) };
      expect(result(fifth, third)).toBe('correct');
      expect(result(third, off)).toBe('partial');
      expect(result({ ...third, step: third.step + 1 }, { ...fifth, step: fifth.step + 1 })).toBe('wrong');
    }
    expect(new Set(places.map((q) => q.clefSign))).toEqual(new Set(['treble', 'bass']));
  });

  it('completes the names of a triad from its symbol, its scale or its letters, and sounds them going up', () => {
    const rows = all.flatMap(({ question: q, family }) =>
      q.kind === 'scaleSequence' ? [{ q: q as ScaleSequenceQuestion, family }] : [],
    );
    for (const { q, family } of rows) {
      const pitches = rowPitches(q, q.answer);
      const row = pitches.map(nameOfPitch);
      const where = `${family} ${JSON.stringify(q)}`;
      expect(rising(pitches), where).toBe(true);
      expect(midi(pitches.at(-1)!) - midi(pitches[0]!), where).toBeLessThan(12);
      if (q.ask === 'triadLetters') {
        const at = row.map((n) => 'CDEFGAB'.indexOf(n));
        expect([(at[1]! - at[0]! + 7) % 7, (at[2]! - at[0]! + 7) % 7], where).toEqual([2, 4]);
        continue;
      }
      const found = read(pitches)!;
      if (q.ask === 'triadOfScale') expect(found.state, where).toBe(0);
      else expect(found, where).toEqual({ ...ofSymbol(q.chord!), state: q.inversion ?? 0 });
      if (q.ask === 'changeTriad') {
        // the notes it starts with make another quality of the same root
        const before = [row[0]!, ...q.filled!.map((i) => nameOfPitch((q.bank[i] as { note: PitchedNote }).note))];
        const start = Object.entries(CATALOG[before[0]!]!).find(([, s]) => s === before.join(' '));
        expect(start, where).toBeDefined();
        expect(start![0]).not.toBe(found.quality);
        expect(gradeAnswer(q, { order: q.filled! }).result, where).not.toBe('correct');
      }
    }
  });
});

describe('T12 · the sound', () => {
  const sounds = all.flatMap(({ question: q, family }): { sound: Sound; family: string }[] =>
    q.kind === 'listen'
      ? q.sounds.map((sound) => ({ sound, family }))
      : q.kind === 'find' && q.prompt.type === 'heardChord'
        ? [{ sound: q.prompt.sound, family }]
        : [],
  );

  it('is piano, in the range of the sheet (Dó3 to Sol5), a block of 900 ms or notes every 500 ms', () => {
    for (const { sound, family } of sounds) {
      for (const e of sound.events) {
        expect(e, family).toMatchObject({ instrument: 'piano', levelDb: 0 });
        const key = midiOfPitchName(e.pitch!);
        expect(key, family).toBeGreaterThanOrEqual(48);
        expect(key, family).toBeLessThanOrEqual(79);
      }
      if (family === 'TR67') continue;
      const attacks = attacksOf(sound);
      const start = family === 'TR58' ? 1 : 0;
      const chord = sound.events.filter((e) => start === 0 || e.at > 0);
      const from = chord[0]!.at;
      if (attacks.length - start === 1) expect(chord.every((e) => e.at === from && e.duration === 0.9)).toBe(true);
      else
        [...chord].forEach((e, i) => {
          expect(e.at - from, family).toBeCloseTo(i * 0.5, 6);
          expect(e.duration, family).toBeCloseTo(0.4, 6);
        });
    }
  });

  it('TR67: two bars of 4/4, each chord struck twice, a mínima each time', () => {
    for (const { sound, family } of sounds.filter((s) => s.family === 'TR67')) {
      const at = [...new Set(sound.events.map((e) => e.at))];
      expect(at, family).toHaveLength(4);
      expect(new Set(at.slice(1).map((t, i) => (t - at[i]!).toFixed(4))).size).toBe(1);
      expect(sound.length).toBeCloseTo(4 * (at[1]! - at[0]!), 6);
    }
  });

  it('compares only what is asked: the same root, the same way of playing, the same length', () => {
    for (const { question: q, family } of all) {
      if (q.kind !== 'listen' || q.chord) continue;
      const tests = q.sounds.slice(q.reference ? 1 : 0);
      expect(new Set(q.sounds.map((s) => attacksOf(s).length)).size, family).toBe(1);
      expect(new Set(q.sounds.map((s) => s.length)).size, family).toBe(1);
      expect(new Set(tests.map((s) => attacksOf(s)[0]![0])).size, family).toBe(1);
    }
  });

  it('never asks for the root or the state of a chord without telling and playing its root first', () => {
    for (const { question: q } of all) {
      if (q.kind !== 'listen' || !['bassPart', 'whichInversion', 'triadState'].includes(q.prompt)) continue;
      expect(q.reference).toBe(true);
      expect(heard(q, 0)).toHaveLength(1);
      expect(heard(q, 0)[0]! % 12).toBe(pc(nameOf(q.chord!.root)));
    }
  });
});

describe('T12 · the round', () => {
  it('has 10 questions, no run of a family nor of an answer above 3, and the evidence of the sheet', () => {
    for (const { name, questions } of rounds) {
      expect(questions, name).toHaveLength(10);
      expect(longestRun(questions.map((q) => q.family)), name).toBeLessThanOrEqual(3);
      expect(longestRun(questions.map((q) => rightAnswerKey(q.question))), name).toBeLessThanOrEqual(3);
      if (name.startsWith('T12.11')) {
        expect(new Set(questions.map((q) => q.family)).size).toBe(10);
        expect(questions.filter((q) => q.modality === 'auditory')).toHaveLength(2);
      } else expect(new Set(questions.map((q) => q.objective))).toEqual(new Set([objectiveOf(name)]));
    }
  });

  it('never repeats a question in a round', () => {
    for (const { name, questions } of rounds)
      expect(new Set(questions.map((q) => questionSignatures(q.question).musical)).size, name).toBe(10);
  });

  it('never asks what the card of the level solved', () => {
    const SOLVED: Readonly<Record<string, readonly string[]>> = {
      'T12.3.N2': ['F major'],
      'T12.4.N2': ['G minor'],
      'T12.5.N2': ['E dim'],
      'T12.6.N2': ['D aug'],
      'T12.8.N2': ['F major'],
      'T12.8.N3': ['G major'],
      'T12.7.N4': ['D aug'],
    };
    for (const { name, questions } of rounds) {
      for (const { question: q } of questions) {
        const asked =
          q.kind === 'chord' && !q.spot
            ? (read(notesOf(q.visual)) ?? (q.visual?.type === 'symbol' ? ofSymbol(q.visual.symbol) : undefined))
            : q.kind === 'find' && q.prompt.type === 'chord'
              ? ofSymbol(q.prompt.symbol)
              : q.kind === 'scaleSequence' && q.chord
                ? ofSymbol(q.chord)
                : undefined;
        if (asked) expect(SOLVED[name] ?? [], name).not.toContain(`${asked.root} ${asked.quality}`);
      }
    }
  });
});
