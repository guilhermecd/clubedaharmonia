/**
 * T11 v1.1: the code against its sheet (`docs/trilha/T11-escalas-menores/CONFIGURACAO.yaml`) and every
 * question against the music. The oracle is a table of the scales typed by hand, apart from
 * `minor-scale.ts`; each question is solved again from what the student sees or hears.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { type KeySignSymbol, type PitchedNote, noteAtStep } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { publicQuestion } from '../contracts/public-question';
import { parseTrailQuestion } from '../contracts/stored-question';
import type { KeyStaff } from '../keysig/questions';
import { type TrailQuestion, answerFits, gradeAnswer, rightAnswerOf } from '../keyboard/questions';
import { gameOf, longestRun, rightAnswerKey } from '../keyboard/rounds';
import { midiOfPitchName } from '../listen/pitch';
import type { ListenQuestion } from '../listen/questions';
import type { NoteName, PitchOption, PitchQuestion } from '../pitch/questions';
import type { MeterScore } from '../rhythm/meter-questions';
import { AUTHORIZED_STAGES, STAGES, roundsNeededOnLastLevel } from '../trail/stages';
import type { TrailGame } from '../trail/types';
import { type V2Question, drawLevel, levelSpec } from '../v2';
import { playedCounts } from '../v2/played-recipes';
import { questionSignatures } from '../v2/signature';
import { type ScaleSequenceQuestion, rowPitches } from './questions';
import { clefOfQuestion, t11Dimension, t11Modality } from './t11-v2';

interface Yaml {
  substages: {
    id: string;
    levels: number;
    objectives: {
      id: string;
      dimensoes?: string[];
      recipe?: Record<string, number>;
      recipes?: Record<'A' | 'B' | 'C', Record<string, number>>;
      rodadas_boas_d11: number;
    }[];
  }[];
  families: Record<string, { game: string; modalidade: string; dimensao: string }>;
  reviewOrigins: Record<'A' | 'B' | 'C', { family: string; origin: string; tonica: string }[]>;
}
const sheet = parse(
  readFileSync(resolve(import.meta.dirname, '../../../../docs/trilha/T11-escalas-menores/CONFIGURACAO.yaml'), 'utf8'),
) as Yaml;
const stage = STAGES.find((s) => s.id === 'T11')!;
const levels = sheet.substages.flatMap((s) => s.objectives);

const ROUNDS = 40;
/** The rounds of every level (the review in its three forms), drawn once for every test. */
const rounds: { name: string; questions: V2Question[] }[] = levels.flatMap(({ id }) => {
  const [, part, n] = /^(T11\.\d+)\.N(\d)$/.exec(id)!;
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

// ---- the oracle: the notes of every scale, typed by hand

type Mode = 'major' | 'natural' | 'harmonic' | 'melodic' | 'minor';
type Way = 'up' | 'down';
const SCALES: Readonly<Record<string, Readonly<Record<'natural' | 'harmonic' | 'melodic' | 'major', string>>>> = {
  A: {
    natural: 'A B C D E F G',
    harmonic: 'A B C D E F G#',
    melodic: 'A B C D E F# G#',
    major: 'A B C# D E F# G#',
  },
  E: {
    natural: 'E F# G A B C D',
    harmonic: 'E F# G A B C D#',
    melodic: 'E F# G A B C# D#',
    major: 'E F# G# A B C# D#',
  },
  B: {
    natural: 'B C# D E F# G A',
    harmonic: 'B C# D E F# G A#',
    melodic: 'B C# D E F# G# A#',
    major: 'B C# D# E F# G# A#',
  },
  D: {
    natural: 'D E F G A Bb C',
    harmonic: 'D E F G A Bb C#',
    melodic: 'D E F G A B C#',
    major: 'D E F# G A B C#',
  },
  G: {
    natural: 'G A Bb C D Eb F',
    harmonic: 'G A Bb C D Eb F#',
    melodic: 'G A Bb C D E F#',
    major: 'G A B C D E F#',
  },
};
const RELATIVES: Readonly<Record<string, string>> = { A: 'C', E: 'G', B: 'D', D: 'F', G: 'Bb' };
/** The key signature of each scale: the names altered, in their order. */
const KEYS: Readonly<Record<string, string[]>> = { A: [], E: ['F#'], B: ['F#', 'C#'], D: ['Bb'], G: ['Bb', 'Eb'] };

/** The seven names by degree; the melodic going down is the natural again. */
const scaleOf = (tonic: string, mode: Mode = 'natural', way: Way = 'up'): string[] => {
  const form = mode === 'minor' || (mode === 'melodic' && way === 'down') ? 'natural' : mode;
  return SCALES[tonic]![form].split(' ');
};
const degree = (tonic: string, d: number, mode?: Mode, way?: Way) => scaleOf(tonic, mode, way)[(d - 1) % 7]!;
/** The names of the degrees `from` to `to`, going there. */
const stretch = (tonic: string, from: number, to: number, mode?: Mode, way?: Way) =>
  Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => degree(tonic, to > from ? from + i : from - i, mode, way));

const ALTERED: Readonly<Record<number, string>> = { 0: '', 1: '#', [-1]: 'b' };
const nameOfPitch = (p: PitchedNote) => `${p.note.letter}${ALTERED[p.note.accidental]}`;
const nameOf = (n: NoteName) => `${n.letter}${{ none: '', natural: '', sharp: '#', flat: 'b' }[n.sign]}`;
const midi = (p: PitchedNote) =>
  12 * (p.octave + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[p.note.letter] + p.note.accidental;
const names = (notes: readonly (PitchedNote | null)[]) => notes.map((n) => nameOfPitch(n!));
const same = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((x, i) => x === b[i]);
/** Every step of a row goes the way told, and the whole row spans an octave at most. */
const goes = (notes: readonly (PitchedNote | null)[], way: Way) =>
  notes.slice(1).every((n, i) => (way === 'up' ? midi(n!) > midi(notes[i]!) : midi(n!) < midi(notes[i]!))) &&
  Math.abs(midi(notes.at(-1)!) - midi(notes[0]!)) <= 12;

/** The names altered by a drawn key signature, by their places typed by hand (bottom line = 0). */
const KEY_PLACES: Readonly<Record<string, string>> = {
  'treble sharp 8': 'F#',
  'treble sharp 5': 'C#',
  'treble flat 4': 'Bb',
  'treble flat 7': 'Eb',
  'bass sharp 6': 'F#',
  'bass sharp 3': 'C#',
  'bass flat 2': 'Bb',
  'bass flat 5': 'Eb',
};
const keyNames = (signs: readonly KeySignSymbol[], clef: string) =>
  signs.map((s) => KEY_PLACES[`${clef} ${s.sign} ${s.step}`] ?? 'misplaced');

/** What sounds, bar by bar: the sign of the note, the last one on its place in the bar, or the key. */
function sounding(bars: { letter: string; octave: number; sign?: string | undefined }[][], key: string[]): string[] {
  return bars.flatMap((bar) => {
    const held = new Map<string, string>();
    return bar.map(({ letter, octave, sign }) => {
      const at = `${letter}${octave}`;
      if (sign && sign !== 'none') held.set(at, { sharp: '#', flat: 'b', natural: '' }[sign]!);
      return `${letter}${held.get(at) ?? key.find((k) => k[0] === letter)?.slice(1) ?? ''}`;
    });
  });
}
const staffSounds = (s: KeyStaff) => sounding([[...s.notes]], keyNames(s.signs, s.clef));
const scoreSounds = (s: MeterScore) => {
  const written = s.notes.map((n) => ({ letter: n.pitch!.note.letter, octave: n.pitch!.octave, sign: n.sign }));
  const cuts = [0, ...s.bars, written.length];
  return sounding(
    cuts.slice(1).map((end, i) => written.slice(cuts[i], end)),
    keyNames(s.key ?? [], s.clef!),
  );
};
/** The form of a pair of names for the degrees 6 and 7. */
const formsOf = (tonic: string, sixth: string, seventh: string, way: Way) =>
  (['natural', 'harmonic', 'melodic'] as const).filter(
    (m) => degree(tonic, 6, m, way) === sixth && degree(tonic, 7, m, way) === seventh,
  );

/** True when an option answers a `pitch` question, from what is shown. */
function answers(q: PitchQuestion, o: PitchOption): boolean {
  const v = q.visual;
  const tonic = q.scale ? nameOf(q.scale) : '';
  const mode = q.mode as Mode | undefined;
  const way = q.direction ?? 'up';
  const word = o.kind === 'word' ? o.value : undefined;
  const name = o.kind === 'name' ? nameOf(o.name) : undefined;
  switch (q.ask) {
    case 'noteOfDegree':
      return name === degree(tonic, q.degree!, mode);
    case 'degreeChange': {
      if (o.kind !== 'degreeChange') return false;
      const [major, minor] = [degree(tonic, o.degree, 'major'), degree(tonic, o.degree)];
      expect([3, 6, 7].includes(o.degree)).toBe(major !== minor);
      return major !== minor && o.semitones === -1;
    }
    case 'stepBetween': {
      const pair = v?.type === 'names' ? v.pair : [];
      expect(names(pair)).toEqual(stretch(tonic, q.degree!, q.toDegree!, mode));
      return word === (midi(pair[1]!) - midi(pair[0]!) === 1 ? 'semitone' : 'tone');
    }
    case 'breaksScale':
    case 'wrongWriting': {
      if (o.kind !== 'card' || o.claim.type !== 'degrees') return false;
      const { from, to } = o.claim;
      const shown =
        o.visual.type === 'run' ? names(o.visual.notes) : o.visual.type === 'keyStaff' ? staffSounds(o.visual) : [];
      if (o.visual.type === 'keyStaff') expect(keyNames(o.visual.signs, o.visual.clef)).toEqual(KEYS[tonic]);
      return !same(shown, stretch(tonic, from, to, mode, way));
    }
    case 'breaksForm': {
      if (o.kind !== 'card' || o.claim.type !== 'scale' || o.visual.type !== 'run') return false;
      const { tonic: t, mode: form, direction = 'up' } = o.claim;
      expect(goes(o.visual.notes, direction)).toBe(true);
      const [from, to] = direction === 'up' ? [5, 8] : [8, 5];
      return !same(names(o.visual.notes), stretch(nameOf(t), from!, to!, form as Mode, direction));
    }
    case 'stepsDown':
      return o.kind === 'steps' && same(o.steps, [2, 2, 1, 2, 2, 1, 2]);
    case 'segmentDown':
      return (
        o.kind === 'run' &&
        goes(o.notes, 'down') &&
        same(names(o.notes), stretch(tonic, q.degree!, q.toDegree!, mode, 'down'))
      );
    case 'relativeMinor':
      return o.kind === 'scale' && o.mode === 'minor' && RELATIVES[nameOf(o.tonic)] === tonic;
    case 'relativeMajor':
      return o.kind === 'scale' && o.mode === 'major' && RELATIVES[tonic] === nameOf(o.tonic);
    case 'scaleRelation': {
      const scales = v?.type === 'scales' ? v.scales : [];
      const major = nameOf(scales.find((s) => s.mode === 'major')!.tonic);
      const minor = nameOf(scales.find((s) => s.mode === 'natural')!.tonic);
      return word === (RELATIVES[minor] === major ? 'relative' : major === minor ? 'parallel' : 'otherRelation');
    }
    case 'keyOfScale':
      return o.kind === 'run' && same(names(o.notes), KEYS[tonic]!);
    case 'scaleOfKey': {
      const key = v?.type === 'keyStaff' ? keyNames(v.signs, v.clef) : v?.type === 'run' ? names(v.notes) : ['?'];
      return o.kind === 'scale' && same(KEYS[nameOf(o.tonic)]!, key);
    }
    case 'wrongKeyOfScale':
      if (o.kind !== 'card' || o.claim.type !== 'scale' || o.visual.type !== 'keyStaff') return false;
      expect(o.visual.signs.length).toBeLessThanOrEqual(2);
      return !same(keyNames(o.visual.signs, o.visual.clef), KEYS[nameOf(o.claim.tonic)]!);
    case 'raisedDegree': {
      const given = v?.type === 'run' ? names(v.notes) : v?.type === 'keyStaff' ? staffSounds(v) : [];
      for (const n of given) expect(scaleOf(tonic)).toContain(n);
      return name === degree(tonic, 7, 'harmonic');
    }
    case 'raisedDegrees':
      return o.kind === 'pair' && same(names(o.pair), stretch(tonic, 6, 7, 'melodic'));
    case 'whichForm': {
      const pair = names(v?.type === 'names' ? v.pair : []);
      const [sixth, seventh] = way === 'up' ? pair : [...pair].reverse();
      const forms = formsOf(tonic, sixth!, seventh!, way);
      if (word === 'formNaturalOrMelodic') return same(forms, ['natural', 'melodic']);
      return forms.length === 1 && word === `form${forms[0]![0]!.toUpperCase()}${forms[0]!.slice(1)}`;
    }
    case 'melodicNote': {
      if (o.kind !== 'noteStep') return false;
      const wanted = degree(tonic, q.degree!, 'melodic', way);
      // 6 and 7 raised: 5-6 T, 6-7 T, 7-8 ST; the natural back: 7-8 T, 6-7 T, 5-6 ST
      const low = Math.min(q.degree!, q.toDegree!);
      const size = way === 'up' ? { 5: 2, 6: 2, 7: 1 }[low] : { 5: 1, 6: 2, 7: 2 }[low];
      return nameOf(o.name) === wanted && o.semitones === size;
    }
    case 'soundsHere': {
      const sounds = v?.type === 'measure' ? scoreSounds(v.score) : v?.type === 'keyStaff' ? staffSounds(v) : [];
      return name === sounds[v?.type === 'measure' ? v.score.marked! : 0];
    }
    case 'signToWrite': {
      const { score } = v as { score: MeterScore };
      const before = scoreSounds(score);
      const wanted = nameOf({ letter: q.note!.note.letter, sign: 'none' }) + ALTERED[q.note!.note.accidental];
      const fits = (sign: string) => {
        const notes = score.notes.map((n, i) => (i === score.marked ? { ...n, sign: sign as 'none' } : n));
        return scoreSounds({ ...score, notes })[score.marked!] === wanted;
      };
      expect(before[score.marked!]).not.toBe(wanted);
      return word === 'noSign' ? fits('none') : fits(word!);
    }
    case 'inScale':
      return scaleOf(tonic, mode, way).includes(name!);
    case 'notInScale':
      return !scaleOf(tonic, mode, way).includes(name!);
    case 'variesInMotif': {
      const run = names(v?.type === 'run' ? v.notes : []);
      const both = (d: number) => run.includes(degree(tonic, d)) && run.includes(degree(tonic, d, 'melodic'));
      return word === (both(6) ? (both(7) ? 'sixthAndSeventh' : 'onlySixth') : both(7) ? 'onlySeventh' : 'noDegree');
    }
    case 'degreeGroup':
      expect(names(v?.type === 'run' ? v.notes : [])).toEqual(stretch(tonic, 1, 8, mode));
      return (
        o.kind === 'run' &&
        same(
          names(o.notes),
          [1, 3, 5].map((d) => degree(tonic, d)),
        )
      );
    default:
      throw new Error(q.ask);
  }
}

// ---- by ear, from the keys alone

const heard = (q: ListenQuestion, i: number) => q.sounds[i]!.events.map((e) => midiOfPitchName(e.pitch!));
/** Semitones above the lower tonic, going up. */
const shape = (keys: readonly number[]) => {
  const up = keys[0]! < keys.at(-1)! ? keys : [...keys].reverse();
  return up.map((k) => k - up[0]!).join(' ');
};
const SHAPES: Readonly<Record<string, string>> = {
  '0 2 4 5 7 9 11 12': 'major',
  '0 2 3 5 7 8 10 12': 'natural',
  '0 2 3 5 7 8 11 12': 'harmonic',
  '0 2 3 5 7 9 11 12': 'melodic',
  // the degrees 5 to 8
  '0 1 3 5': 'natural',
  '0 1 4 5': 'harmonic',
};
const formHeard = (q: ListenQuestion, i: number) => {
  const form = SHAPES[shape(heard(q, i))];
  expect(form, shape(heard(q, i))).toBeDefined();
  return form!;
};

function heardAnswers(q: ListenQuestion): number[] {
  const fits = q.options.map((o, i): boolean => {
    switch (q.prompt) {
      case 'whichMinorThird':
      case 'whichMinorScale':
        return formHeard(q, i) !== 'major';
      case 'whichMajorScale':
        return formHeard(q, i) === 'major';
      case 'whichLeadingTone':
      case 'whichHarmonicForm':
        return formHeard(q, i) === 'harmonic';
      case 'scaleMode':
        return o.value === (formHeard(q, 0) === 'major' ? 'modeMajor' : 'modeMinor');
      case 'minorForm':
        return String(o.value).toLowerCase() === `form${formHeard(q, 0)}`;
      case 'scaleOfRun':
        return o.kind === 'run' && shape(o.value.map(midi)) === shape(heard(q, 0)) && goesAs(o.value, heard(q, 0));
      case 'scaleThereAndBack': {
        const middle = heard(q, 0).slice(4, 11);
        if (o.kind !== 'run') return false;
        const written = o.value.map(midi);
        return same(
          written.map((k) => k - written[0]!),
          middle.map((k) => k - middle[0]!),
        );
      }
      case 'nearerToTonic':
      case 'fartherFromTonic': {
        const [first, last] = heard(q, i + 1);
        expect(last).toBe(heard(q, 0)[0]);
        return last! - first! === (q.prompt === 'nearerToTonic' ? 1 : 2);
      }
      default:
        throw new Error(q.prompt);
    }
  });
  return fits.flatMap((fit, i) => (fit ? [i] : []));
}
const goesAs = (written: readonly PitchedNote[], keys: readonly number[]) =>
  midi(written.at(-1)!) > midi(written[0]!) === keys.at(-1)! > keys[0]!;

// ---- the sheet

describe('T11 · the code and the sheet agree', () => {
  it('has the parts, the levels, the dimensions and the recipes of the YAML', () => {
    expect(stage.substages.map((s) => [s.id, s.levels])).toEqual(sheet.substages.map((p) => [p.id, p.levels]));
    for (const level of levels.filter((l) => l.recipe)) {
      const [part, n] = level.id.split('.N') as [string, string];
      expect(playedCounts(part, Number(n)), level.id).toEqual(level.recipe);
      const played = Object.keys(level.recipe!).map(t11Dimension);
      expect([...new Set(played)].sort(), level.id).toEqual(level.dimensoes!.map((d) => `C23.${d}`).sort());
    }
  });

  it('has the 48 families with their dimension, game and way of answering', () => {
    expect(Object.keys(sheet.families)).toHaveLength(48);
    expect(new Set(all.map((q) => q.family))).toEqual(new Set(Object.keys(sheet.families)));
    for (const [id, f] of Object.entries(sheet.families)) {
      expect(t11Dimension(id), id).toBe(`C23.${f.dimensao}`);
      expect(t11Modality(id) === 'auditory', id).toBe(f.modalidade === 'auditiva');
      expect(all.find((q) => q.family === id)!.game, id).toBe(f.game);
    }
  });

  it('has the three review forms with their origins and tonics', () => {
    const { recipes } = levels.find((l) => l.recipes)!;
    (['A', 'B', 'C'] as const).forEach((form, i) => {
      expect(playedCounts('T11.10', 1, i)).toEqual(recipes![form]);
      for (const { questions } of rounds.filter((r) => r.name === `T11.10.N1 ${form}`)) {
        for (const q of questions) {
          const line = sheet.reviewOrigins[form].find((o) => o.family === q.family)!;
          expect(q.origin).toBe(line.origin);
          expect(q.objective).toBe('T11.10.N1');
        }
      }
    });
  });

  it('asks for the good rounds of D11', () => {
    for (const part of stage.substages) {
      const last = levels.find((l) => l.id === `${part.id}.N${part.levels}`)!;
      expect(roundsNeededOnLastLevel(part), part.id).toBe(last.rodadas_boas_d11);
    }
  });

  it('names as the game of each part the one with the most questions', () => {
    for (const part of stage.substages.filter((s) => s.game !== 'mixed')) {
      const count = new Map<TrailGame, number>();
      for (const level of levels.filter((l) => l.id.startsWith(`${part.id}.N`))) {
        for (const [id, n] of Object.entries(level.recipe!)) {
          const game = sheet.families[id]!.game as TrailGame;
          count.set(game, (count.get(game) ?? 0) + n);
        }
      }
      const games = [part.game as TrailGame, ...(part.extraGames ?? [])];
      expect([...count.keys()].sort()).toEqual([...games].sort());
      expect(count.get(games[0]!)).toBe(Math.max(...count.values()));
    }
  });

  it('is built and stays closed in production', () => {
    expect(stage.substages.every((s) => s.assetsReady)).toBe(true);
    expect(AUTHORIZED_STAGES).not.toContain('T11');
  });
});

// ---- every question

describe('T11 · every question', () => {
  it('has one right answer, by the music alone', () => {
    for (const { question: q, family } of all) {
      const where = `${family} ${JSON.stringify(q)}`;
      if (q.kind === 'pitch') {
        const right = q.options.flatMap((o, i) => (answers(q, o) ? [i] : []));
        expect(right, where).toEqual([q.correctIndex]);
        expect(new Set(q.options.map((o) => JSON.stringify(o))).size, where).toBe(q.options.length);
      } else if (q.kind === 'listen') expect(heardAnswers(q), where).toEqual([q.correctIndex]);
    }
  });

  it('measures the intervals of a scale by its names and its keys (EMN04, EMN20)', () => {
    const SIZE: Readonly<Record<string, number>> = {
      '2 minor': 1,
      '2 major': 2,
      '2 augmented': 3,
      '3 minor': 3,
      '3 major': 4,
      '6 minor': 8,
      '6 major': 9,
      '7 minor': 10,
      '7 major': 11,
    };
    for (const { question: q } of all) {
      if (q.kind !== 'noteInterval' || q.visual?.type !== 'scale') continue;
      const v = q.visual;
      const run = v.notes;
      const way: Way = midi(run[0]!) < midi(run.at(-1)!) ? 'up' : 'down';
      const [first, last] = way === 'up' ? [1, 8] : [8, 1];
      expect(names(run)).toEqual(stretch(nameOf(v.tonic), first!, last!, v.mode as Mode, way));
      const [a, b] = [run[v.from]!, run[v.to]!];
      const letters = 'CDEFGAB';
      const place = (p: PitchedNote) => letters.indexOf(p.note.letter) + 7 * p.octave;
      const right = q.options.flatMap((o, i) => {
        if (o.kind !== 'class') return [];
        const size = SIZE[`${o.interval.number} ${o.interval.quality}`];
        // the distance written on an option is always the one of its interval
        if (o.semitones !== undefined) expect(o.semitones).toBe(size);
        return size === Math.abs(midi(b) - midi(a)) && o.interval.number === Math.abs(place(b) - place(a)) + 1
          ? [i]
          : [];
      });
      expect(right, JSON.stringify(q)).toEqual([q.correctIndex]);
    }
  });

  it('is graded right, goes to the device without its answer and comes back whole from the database', () => {
    for (const { question: q, game } of all) {
      const right = rightAnswerOf(q);
      expect(answerFits(q, right)).toBe(true);
      expect(gradeAnswer(q, right).result).toBe('correct');
      expect(gameOf(q)).toBe(game);
      const open = publicQuestion(q);
      for (const secret of ['correctIndex', 'targets', 'targetSign', 'matches', 'answer'])
        expect(open).not.toHaveProperty(secret);
      const stored = parseTrailQuestion(JSON.parse(JSON.stringify(q)));
      expect(stored.ok && stored.value, stored.ok ? '' : stored.problem).toEqual(q);
    }
  });

  it('writes on the staffs only between Lá3 and Dó6, Dó2 and Mi4, and never Mi♯, Fá♭, Si♯ nor Dó♭', () => {
    const LIMITS = { treble: [57, 84], bass: [36, 64] } as const;
    const natural = (letter: string, octave: number) =>
      midi({ note: { letter: letter as 'C', accidental: 0 }, octave });
    for (const { question: q, family } of all) {
      if (q.kind !== 'pitch') continue;
      const visuals = [q.visual, ...q.options.map((o) => (o.kind === 'card' ? o.visual : undefined))];
      for (const v of visuals) {
        const clef = v?.type === 'keyStaff' ? v.clef : v?.type === 'measure' ? v.score.clef! : undefined;
        if (!clef) continue;
        const written =
          v?.type === 'keyStaff'
            ? v.notes.map((n) => natural(n.letter, n.octave))
            : v?.type === 'measure'
              ? v.score.notes.map((n) => natural(n.pitch!.note.letter, n.pitch!.octave))
              : [];
        for (const k of written) {
          expect(k, family).toBeGreaterThanOrEqual(LIMITS[clef][0]);
          expect(k, family).toBeLessThanOrEqual(LIMITS[clef][1]);
        }
      }
      for (const text of q.options.flatMap((o) => (o.kind === 'name' ? [nameOf(o.name)] : [])))
        expect(['E#', 'Fb', 'B#', 'Cb'], family).not.toContain(text);
    }
  });
});

describe('T11 · what is built', () => {
  const answerNames = (q: ScaleSequenceQuestion) => names(rowPitches(q, q.answer));

  it('spells each scale, stretch and way back as the table has it, and sounds it in one register', () => {
    for (const { question: q, family } of all) {
      if (q.kind !== 'scaleSequence') continue;
      const tonic = nameOf(q.scale!);
      const mode = q.mode as Mode;
      const where = `${family} ${JSON.stringify(q.scale)} ${mode} ${q.direction}`;
      if (q.ask === 'buildSteps') {
        const steps = q.slots.map((s) => s);
        let next = 0;
        const row = steps.map((s) => s ?? q.bank[q.answer[next++]!]!).map((s) => (s.kind === 'step' ? s.value : 0));
        expect(row, where).toEqual([2, 1, 2, 2, 1, 2, 2]);
        continue;
      }
      if (q.ask === 'motif') continue;
      const row = rowPitches(q, q.answer);
      if (q.ask === 'thereAndBack') {
        expect(answerNames(q), where).toEqual([
          ...stretch(tonic, 5, 8, 'melodic', 'up'),
          ...stretch(tonic, 7, 5, 'melodic', 'down'),
        ]);
        expect(goes(row.slice(0, 4), 'up') && goes(row.slice(3), 'down'), where).toBe(true);
        expect(midi(row[0]!)).toBe(midi(row[6]!));
        continue;
      }
      const [from, to] = q.ask === 'spellScale' ? [1, 8] : [5, 8];
      const [a, b] = q.direction === 'up' ? [from, to] : [to, from];
      expect(answerNames(q), where).toEqual(stretch(tonic, a!, b!, mode, q.direction));
      expect(goes(row, q.direction), where).toBe(true);
    }
  });

  it('accepts every motif that keeps its conditions and only those', () => {
    const seen = new Set<string>();
    for (const q of ofFamily('EMN44')) {
      if (q.kind !== 'scaleSequence' || !q.motif) throw new Error(q.kind);
      const key = `${nameOf(q.scale!)} ${q.mode} ${JSON.stringify(q.motif)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const tonic = nameOf(q.scale!);
      const { places, order, from } = q.motif;
      const cards = q.bank.map((b) => (b.kind === 'name' ? nameOfPitch(b.note) : ''));
      // every way to put one of the names of the scale in each place
      const inScale = cards.flatMap((c, i) => (scaleOf(tonic, q.mode as Mode, q.direction).includes(c) ? [i] : []));
      const ways = places.reduce<number[][]>((got) => got.flatMap((w) => inScale.map((i) => [...w, i])), [[]]);
      let right = 0;
      for (const way of ways) {
        let before = from;
        const ok = way.every((card, i) => {
          const d = places[i]!.find((p) => degree(tonic, p, q.mode as Mode, q.direction) === cards[card]);
          const kept =
            d !== undefined && { rising: d > before, falling: d < before, changing: d !== before, free: true }[order];
          before = d ?? before;
          return kept;
        });
        if (ok) right++;
        expect(
          gradeAnswer(q, { order: way }).result === 'correct',
          `${key} ${way.map((c) => cards[c]).join(' ')}`,
        ).toBe(ok);
      }
      expect(right).toBeGreaterThan(0);
    }
  });

  it('taps the keys of the scale, from its lit tonic or the last key', () => {
    for (const { question: q, family } of all) {
      if (q.kind !== 'find') continue;
      const p = q.prompt;
      const lit = q.keyboard.lit?.[0];
      const letters = (tonic: string, d: number, mode: Mode) =>
        ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[degree(tonic, d, mode)[0] as 'C'] +
        ({ '#': 1, b: -1 }[degree(tonic, d, mode)[1] ?? ''] ?? 0);
      const pc = (k: number) => k % 12;
      if (p.type === 'interval') expect(q.targets, family).toEqual([lit! + 3]);
      else if (p.type === 'scaleDegree') {
        const tonic = nameOf(p.scale);
        expect(pc(q.targets[0]!)).toBe((letters(tonic, p.degree, p.mode as Mode) + 12) % 12);
        expect(q.targets[0]! - lit!).toBe({ 3: 3, 5: 7, 8: 12 }[p.degree]);
      } else if (p.type === 'scalePath') {
        const keys = [lit!, ...q.targets];
        expect(keys.map((k) => k - lit!)).toEqual([0, 2, 3, 5, 7, 8, 10, 12]);
      } else if (p.type === 'path') {
        let at = lit!;
        expect(q.targets).toEqual(p.steps.map((s) => (at += s)));
        for (const k of [lit!, ...q.targets])
          expect(
            scaleOf(nameOf(p.scale!)).map((_, i) => (letters(nameOf(p.scale!), i + 1, 'natural') + 12) % 12),
          ).toContain(pc(k));
      } else if (p.type === 'measure') {
        const sound = scoreSounds(p.score)[p.score.marked!]!;
        const { pitch } = p.score.notes[p.score.marked!]!;
        const alter = { '#': 1, b: -1 }[sound[1] ?? ''] ?? 0;
        expect(q.targets).toEqual([midi({ ...pitch!, note: { ...pitch!.note, accidental: alter as 0 } })]);
      } else throw new Error(p.type);
    }
  });

  it('writes the key signature of the relative, in its places (EMN16)', () => {
    for (const q of ofFamily('EMN16')) {
      if (q.kind !== 'keySignature') throw new Error(q.kind);
      expect(keyNames(q.answer, q.clef)).toEqual(KEYS[nameOf(q.scale!)]);
    }
  });

  it('links each major to its relative minor and no other (EMN12)', () => {
    for (const q of ofFamily('EMN12')) {
      if (q.kind !== 'keyPairs') throw new Error(q.kind);
      const fits = q.left.map((l) =>
        q.right.flatMap((r, i) =>
          l.kind === 'scale' && r.kind === 'scale' && RELATIVES[nameOf(r.tonic)] === nameOf(l.tonic) ? [i] : [],
        ),
      );
      expect(fits).toEqual(q.matches.map((m) => [m]));
    }
  });

  it('writes the degree asked, with the sign it needs after the note before it (EMN32)', () => {
    const shapes = new Set<string>();
    for (const q of ofFamily('EMN32')) {
      if (q.kind !== 'place' || q.prompt.type !== 'scaleDegree') throw new Error(q.kind);
      const p = q.prompt;
      const at = (step: number, sign?: string) => {
        const { note, octave } = noteAtStep(step, q.clefSign!);
        return { letter: note.letter, octave, sign };
      };
      const [target] = q.targets as [number];
      const wanted = degree(nameOf(p.scale), p.degree, p.mode as Mode, p.direction);
      const context = at(q.context!.step, q.context!.sign);
      const written = (step: number, sign: string) =>
        sounding(
          q.context!.bar ? [[context], [at(step, sign)]] : [[context, at(step, sign)]],
          keyNames(q.key!, q.clefSign!),
        ).at(-1)!;
      expect(written(target, q.targetSign!)).toBe(wanted);
      shapes.add(`${q.context!.step === target} ${q.context!.bar ?? false} ${q.targetSign}`);
      // every sign on every place, graded by what sounds: the sign of precaution is right too
      for (const sign of ['none', 'sharp', 'flat', 'natural'] as const) {
        const { result } = gradeAnswer(q, { step: target, sign });
        expect(result, `${JSON.stringify(q)} ${sign}`).toBe(written(target, sign) === wanted ? 'correct' : 'partial');
      }
      if (target > q.minStep) expect(gradeAnswer(q, { step: target - 1, sign: 'none' }).result).not.toBe('correct');
    }
    // raised by ♯ and by ♮, a ♭ back in the same bar, nothing after the bar line
    expect(shapes).toContain('false false sharp');
    expect(shapes).toContain('false false natural');
    expect(shapes).toContain('true false flat');
    expect(shapes).toContain('true true none');
  });
});

describe('T11 · the sound', () => {
  it('is piano, a note every 500 ms lasting 400 ms, from Dó2 to Dó6, starting below Dó5', () => {
    for (const { question: q, family, modality } of all) {
      expect(modality === 'auditory').toBe(q.kind === 'listen');
      if (q.kind !== 'listen') continue;
      expect(q).toMatchObject({ mustHear: true, soundRequired: true });
      for (const { events } of q.sounds) {
        const held = q.prompt === 'scaleThereAndBack' ? events.length - 1 : -1;
        events.forEach((e, i) => {
          expect(e, family).toMatchObject({ instrument: 'piano', levelDb: 0 });
          expect(e.at).toBeCloseTo(i * 0.5, 6);
          expect(e.duration).toBeCloseTo(i === held ? 0.9 : 0.4, 6);
          const key = midiOfPitchName(e.pitch!);
          expect(key).toBeGreaterThanOrEqual(36);
          expect(key).toBeLessThanOrEqual(84);
        });
        expect(midiOfPitchName(events[0]!.pitch!)).toBeLessThan(72);
      }
    }
  });

  it('compares only the scales: same tonic, same register, same way, same number of notes', () => {
    for (const { question: q } of all) {
      if (q.kind !== 'listen' || q.sounds.length !== 2) continue;
      const [a, b] = [heard(q, 0), heard(q, 1)];
      expect(a).toHaveLength(b.length);
      expect(a[0]).toBe(b[0]);
      expect(a.at(-1)).toBe(b.at(-1));
    }
  });

  it('never asks by ear to tell the natural from the melodic going down', () => {
    for (const { question: q } of all) {
      if (q.kind !== 'listen') continue;
      if (q.prompt === 'minorForm') expect(heard(q, 0)[0]!).toBeLessThan(heard(q, 0).at(-1)!);
      if (q.prompt === 'scaleOfRun') {
        const written = q.options.map((o) => (o.kind === 'run' ? o.value.map(midi).join() : ''));
        expect(new Set(written).size).toBe(3);
      }
    }
  });
});

describe('T11 · the round', () => {
  it('has 10 questions, no run of a family nor of an answer above 3, and the evidence of the sheet', () => {
    for (const { name, questions } of rounds) {
      expect(questions, name).toHaveLength(10);
      expect(longestRun(questions.map((q) => q.family)), name).toBeLessThanOrEqual(3);
      expect(longestRun(questions.map((q) => rightAnswerKey(q.question))), name).toBeLessThanOrEqual(3);
      if (name.startsWith('T11.10')) {
        expect(new Set(questions.map((q) => q.family)).size).toBe(10);
        expect(questions.filter((q) => q.modality === 'auditory').length).toBeGreaterThanOrEqual(2);
      } else expect(new Set(questions.map((q) => q.objective))).toEqual(new Set([name]));
    }
  });

  it('never repeats a question in a round', () => {
    for (const { name, questions } of rounds) {
      const musical = questions.map((q) => questionSignatures(q.question).musical);
      expect(new Set(musical).size, name).toBe(10);
    }
  });

  it('plays every tonic of the level in each round when the questions are enough', () => {
    const tonicOf = (q: TrailQuestion) => ('scale' in q && q.scale ? nameOf(q.scale) : undefined);
    for (const level of ['T11.2.N2', 'T11.5.N3', 'T11.6.N2']) {
      for (const { questions } of rounds.filter((r) => r.name === level)) {
        const tonics = new Set(questions.flatMap((q) => tonicOf(q.question) ?? []));
        expect(tonics.size, level).toBeGreaterThanOrEqual(level === 'T11.2.N2' ? 2 : 3);
      }
    }
  });

  it('writes and reads on both clefs as the sheet asks (T11.4.N2, T11.7)', () => {
    for (const { name, questions } of rounds) {
      const bass = (kind?: string) =>
        questions.filter((q) => (!kind || q.question.kind === kind) && clefOfQuestion(q) === 'bass').length;
      if (name === 'T11.4.N2') expect([1, 2]).toContain(bass('keySignature'));
      if (name === 'T11.7.N1') expect(bass()).toBe(5);
      if (name === 'T11.7.N2') expect(bass('place')).toBe(2);
    }
  });
});
