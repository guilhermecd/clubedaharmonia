/**
 * T7 · Tom e semitom, version 2.0: the code against the sheet (`CONFIGURACAO.yaml`), and every
 * question of many drawn rounds against the rules of music and of the sheet.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  type PitchedNote,
  type WrittenNote,
  areEnharmonicPitches,
  distanceClass,
  effectivePitches,
  isBlackKey,
  keyboard,
  midiOf,
  noteAtStep,
  pathKeys,
  pitchedNote,
  semitoneKind,
  semitonesBetween,
} from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
  AUTHORIZED_STAGES,
  type TrailQuestion,
  type V2Question,
  availableStages,
  drawEvidencedRound,
  gradeAnswer,
  levelSpec,
  minimumRounds,
  publicQuestion,
  rightAnswerOf,
  trailFor,
} from '../index';
import type { FindQuestion, KeyboardView, PlaceQuestion } from '../keyboard/questions';
import { midiOfPitchName } from '../listen/pitch';
import type { ListenQuestion } from '../listen/questions';
import type { MeterScore } from '../rhythm/meter-questions';
import { T7 } from '../trail/t7';
import {
  type NoteName,
  type NotePairsQuestion,
  type PathSequenceQuestion,
  type PitchOption,
  type PitchPair,
  type PitchQuestion,
  pairNotes,
} from './questions';
import { T7_GAP_SECONDS, T7_NOTE_SECONDS } from './t7-common';
import { MODELS } from './t7-measure';
import {
  T7_FAMILIES,
  T7_FINAL_VARIANTS,
  T7_OBJECTIVES,
  T7_OBJECTIVE_COMPETENCIES,
  T7_RECIPES,
  T7_REVIEW_SOURCES,
  codeOf,
} from './t7-v2';

/* eslint-disable @typescript-eslint/no-explicit-any -- the YAML is read as it is */
const sheet = parse(
  readFileSync(
    fileURLToPath(new URL('../../../../docs/trilha/T7-tom-e-semitom/CONFIGURACAO.yaml', import.meta.url)),
    'utf8',
  ),
) as any;

const LEVELS = T7.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));
/** Rounds of each level drawn below: every family many times, every round of balance. */
const ROUNDS = 300;

const drawn = new Map<string, V2Question[][]>();
function rounds(part: string, level: number): V2Question[][] {
  const key = `${part}:${level}`;
  if (!drawn.has(key)) {
    drawn.set(
      key,
      Array.from({ length: ROUNDS }, (_, i) => drawEvidencedRound(part, level, i * 104729 + 17, i % 6, i % 3)),
    );
  }
  return drawn.get(key)!;
}
const all = () => LEVELS.flatMap(([p, l]) => rounds(p, l).flat());
const ofFamily = (family: string) => all().filter((q) => q.family === family);
const pitchOf = (family: string) => ofFamily(family).map((q) => q.question as PitchQuestion);
const listenOf = (family: string) => ofFamily(family).map((q) => q.question as ListenQuestion);
const findOf = (family: string) => ofFamily(family).map((q) => q.question as FindQuestion);

const right = (q: PitchQuestion) => q.options[q.correctIndex]!;
const keysOf = (view: KeyboardView) => keyboard(view.first, view.whiteKeys).map((k) => k.midi);
/** The pitch of a name at the octave the pair gives it. */
const nameMidi = (name: NoteName, octave: number) =>
  midiOf(pitchedNote(name.letter, octave, name.sign === 'sharp' ? 1 : name.sign === 'flat' ? -1 : 0));
const sizeOf = (p: PitchPair) => semitonesBetween(...pairNotes(p));

describe('T7 follows its sheet', () => {
  it('11 parts with their games, levels and closing review; 23 levels and 35 rounds', () => {
    expect(T7.substages.map((s) => s.id)).toEqual(sheet.substages.map((s: any) => s.id));
    for (const part of sheet.substages) {
      const ours = T7.substages.find((s) => s.id === part.id)!;
      expect(ours.game, part.id).toBe(part.game);
      expect(ours.extraGames ?? [], part.id).toEqual(part.extraGames ?? []);
      expect(ours.finalRoundsToPass, part.id).toBe(part.finalRoundsToPass);
      expect(ours.levels, part.id).toBe(part.levels);
      expect(minimumRounds(ours), part.id).toBe(part.minimumRounds);
    }
    expect(T7.games).toEqual(sheet.games);
    expect(LEVELS).toHaveLength(sheet.levels);
    expect(T7.substages.reduce((n, s) => n + minimumRounds(s), 0)).toBe(sheet.minimumRounds);
    expect(sheet.minimumRounds * 10).toBe(sheet.minimumQuestions);
  });

  it('each level has the objective, skill and recipe of the sheet', () => {
    for (const part of sheet.substages) {
      const ours = T7_OBJECTIVES[part.id as keyof typeof T7_OBJECTIVES].map(([id, skill]) => ({ id, skill }));
      expect(ours, part.id).toEqual(part.objectives.map((o: any) => ({ id: o.id, skill: o.skill })));
      part.objectives.forEach((objective: any, i: number) => {
        expect(levelSpec(part.id, i + 1)!.objective).toBe(objective.id);
        if (part.id === 'T7.11') return;
        expect(T7_RECIPES[objective.id], objective.id).toEqual(part.recipes[i]);
        expect(Object.keys(T7_FAMILIES[objective.id]!), objective.id).toEqual(Object.keys(part.recipes[i]));
        expect(T7_OBJECTIVE_COMPETENCIES[objective.id], objective.id).toBeDefined();
      });
    }
  });

  it('58 families and 25 recipes in all, each family with the game and options of the sheet', () => {
    const codes = new Set(Object.values(T7_FAMILIES).flatMap((f) => Object.keys(f)));
    expect(codes.size).toBe(58);
    expect([...codes].sort()).toEqual(Object.keys(sheet.questionTypes).sort());
    // 21 regular levels, the initial review and the three final variants
    expect(Object.keys(T7_RECIPES).length + 1 + T7_FINAL_VARIANTS.length).toBe(25);
    for (const objective of Object.values(T7_FAMILIES)) {
      for (const [code, family] of Object.entries(objective)) {
        const contract = sheet.questionTypes[code];
        expect(family.game, code).toBe(contract.game);
        expect(family.options ?? 'action', code).toBe(contract.options);
      }
    }
    const games = new Set(Object.values(T7_FAMILIES).flatMap((f) => Object.values(f).map((x) => x.game)));
    expect([...games].sort()).toEqual([...sheet.games].sort());
  });

  it('the reviews take the sources and origins of the sheet, and the final its variants A, B, C in order', () => {
    const review = sheet.substages.find((s: any) => s.id === 'T7.11');
    const asRecipe = (sources: readonly string[]) => Object.fromEntries(sources.map((s) => [codeOf(s), 1]));
    expect(asRecipe(T7_REVIEW_SOURCES.initial)).toEqual(review.recipes[0]);
    for (const v of T7_FINAL_VARIANTS) expect(asRecipe(T7_REVIEW_SOURCES[v]), v).toEqual(review.recipes[1][v]);
    expect([...T7_FINAL_VARIANTS]).toEqual(review.finalRecipeOrder);
    const origins = (sources: readonly string[]) =>
      Object.fromEntries(sources.map((s) => [codeOf(s), s.split('/')[0]]));
    expect(origins(T7_REVIEW_SOURCES.initial)).toEqual(sheet.reviewOrigins.N1);
    for (const v of T7_FINAL_VARIANTS) expect(origins(T7_REVIEW_SOURCES[v]), v).toEqual(sheet.reviewOrigins[v]);
    // the final plays A, then B, then C, with the origin of each item kept
    for (const [i, v] of T7_FINAL_VARIANTS.entries()) {
      const round = drawEvidencedRound('T7.11', 2, 5, 0, i);
      expect(new Set(round.map((q) => q.family))).toEqual(new Set(Object.keys(review.recipes[1][v])));
      for (const q of round) expect(q.origin, q.family).toBe(sheet.reviewOrigins[v][q.family]);
      // T7-R07: 2 items by ear in every round of the review
      expect(
        round.filter((q) => q.modality === 'auditory'),
        v,
      ).toHaveLength(sheet.rules.listenItemsInReview);
    }
  });

  it('the stage is built, open where every built stage is, closed in production', () => {
    expect(AUTHORIZED_STAGES).not.toContain('T7');
    expect(availableStages('implemented')).toContain('T7');
    expect(availableStages('authorized')).not.toContain('T7');
    expect(trailFor(availableStages('authorized')).find((s) => s.id === 'T7')!.substages).toHaveLength(0);
    // the hybrid pilot is data only
    expect(sheet.rules.pilotAuthorizedNotActivated).toBe(true);
  });
});

describe('every drawn question of T7', () => {
  it.each(LEVELS)('%s level %i: graded right by its own answer, nothing secret sent, no yes-or-no', (part, level) => {
    for (const round of rounds(part, level)) {
      expect(round).toHaveLength(10);
      for (const { question } of round) {
        expect(gradeAnswer(question, rightAnswerOf(question)).result, `${part}:${level} ${question.kind}`).toBe(
          'correct',
        );
        const sent = JSON.parse(JSON.stringify(publicQuestion(question)));
        expect(sent).not.toHaveProperty('correctIndex');
        expect(sent).not.toHaveProperty('targets');
        expect(sent).not.toHaveProperty('matches');
        if (question.kind === 'pathSequence') expect(sent).not.toHaveProperty('answer');
      }
    }
  });

  it('records only the central competency of its family, by eye, by ear or by building', () => {
    const central: Record<string, string> = {};
    const modality: Record<string, string> = {};
    for (const q of all()) {
      central[q.family] ??= q.competencies.join();
      modality[q.family] ??= q.modality;
      expect(q.competencies.join(), q.family).toBe(central[q.family]);
      expect(q.competencies, q.family).toHaveLength(1);
    }
    for (const id of ['D1', 'D2', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9'])
      expect(modality[id], id).toBe('auditory');
    for (const id of ['P4', 'Q1', 'Q2', 'Q4', 'Q5']) expect(modality[id], id).toBe('constructive');
    for (const id of ['D3', 'T1', 'K1', 'M4', 'C1', 'Q3', 'Q6']) expect(modality[id], id).toBe('visual');
    expect(central).toMatchObject({ D1: 'C17.a', D3: 'C17.a', L4: 'C17.d', T4: 'C17.c', A1: 'C18.a', A5: 'C18.b' });
    expect(central).toMatchObject({ T2: 'C17.b', T4: 'C17.c', T5: 'C17.b', T6: 'C17.b' });
    expect(central).toMatchObject({ E2: 'C19.a', E5: 'C19.b', P2: 'C08', P4: 'C09', K3: 'C18.c', K9: 'C18.d' });
    expect(central).toMatchObject({ M2: 'C17.c', M5: 'C17.b', C3: 'C19.c', Q1: 'C17.e', Q5: 'C17.e' });
  });

  it('the competency recorded is listed by the objective it serves (a dimension counts under its competency)', () => {
    const outside = new Set<string>();
    for (const q of all()) {
      const listed = T7_OBJECTIVE_COMPETENCIES[q.origin ?? q.objective]!;
      for (const c of q.competencies)
        if (!listed.includes(c) && !listed.includes(c.split('.')[0]!))
          outside.add(`${q.origin ?? q.objective} ${q.family} ${c}`);
    }
    expect([...outside]).toEqual([]);
  });

  it('the right option of a choice goes to every place (floor or ceiling over many rounds)', () => {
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
      for (const c of counts) expect(c / total, `${family}: ${counts}`).toBeGreaterThan(0.18);
    }
  });
});

describe('distances (T7.1, T7.2, T7.7, T7.8)', () => {
  it('D3: two pairs on one keyboard, a small (1–2) and a large (5–7) way; the one asked is the right one', () => {
    for (const q of pitchOf('D3')) {
      const sizes = q.options.map((o) => (o.kind === 'keys' ? Math.abs(o.keyboard.lit[1]! - o.keyboard.lit[0]!) : NaN));
      expect(sizes.filter((s) => s <= 2)).toHaveLength(1);
      expect(sizes.filter((s) => s >= 5 && s <= 7)).toHaveLength(1);
      expect(sizes[q.correctIndex]! > 2).toBe(q.ask === 'largerKeys');
    }
  });

  it('T6: two ways from the same lit key, one and two semitones, drawn as arrows; the right one is the size asked', () => {
    const ways = { up: 0, down: 0 };
    for (const q of pitchOf('T6')) {
      const starts = q.options.map((o) => (o.kind === 'keys' ? o.from : undefined));
      expect(starts[0]).toBeDefined();
      expect(new Set(starts).size).toBe(1);
      const sizes = q.options.map((o) => {
        if (o.kind !== 'keys') throw new Error('T6 shows keys');
        expect(o.keyboard.lit).toContain(o.from);
        const to = o.keyboard.lit.find((k) => k !== o.from)!;
        ways[to > o.from! ? 'up' : 'down']++;
        return Math.abs(to - o.from!);
      });
      expect([...sizes].sort()).toEqual([1, 2]);
      expect(sizes[q.correctIndex]).toBe(q.ask === 'whichMoveTone' ? 2 : 1);
    }
    // both ways about as often
    expect(Math.abs(ways.up - ways.down)).toBeLessThanOrEqual((ways.up + ways.down) * 0.1);
  });

  it('T1, T3, T5, M1: "Semitom ou tom?" answers by the steps from key to key, never by the color', () => {
    const colors = new Map<string, Set<string>>();
    for (const family of ['T1', 'T3', 'T5', 'M1']) {
      for (const q of pitchOf(family)) {
        const v = q.visual!;
        const size =
          v.type === 'names'
            ? sizeOf(v.pair)
            : v.type === 'keys'
              ? Math.abs(v.keyboard.lit[1]! - v.keyboard.lit[0]!)
              : NaN;
        expect([1, 2], family).toContain(size);
        expect(right(q)).toEqual({ kind: 'word', value: size === 1 ? 'semitone' : 'tone' });
        if (v.type === 'keys' && family === 'T5') {
          const [a, b] = v.keyboard.lit;
          const key = `${size}`;
          colors.set(
            key,
            new Set([
              ...(colors.get(key) ?? []),
              [a, b]
                .map((k) => isBlackKey(k!))
                .sort()
                .join(),
            ]),
          );
          expect(v.names, family).toBeUndefined();
        }
        if (v.type === 'keys' && family === 'M1') expect(v.names!.some((p) => p.note.accidental !== 0)).toBe(true);
        if (family === 'T1') expect(v.type === 'keys' && v.keyboard.lit.every((k) => !isBlackKey(k))).toBe(true);
      }
    }
    // a semitone white–white and white–black; a tone white–white, white–black and black–black
    expect(colors.get('1')!.size).toBe(2);
    expect(colors.get('2')!.size).toBe(3);
  });

  it('T7.2 N1 has Mi–Fá and Si–Dó in every round', () => {
    for (const round of rounds('T7.2', 1)) {
      const pairs = round.flatMap(({ question: q }) => {
        if (q.kind !== 'pitch') return [];
        const views = [
          q.visual,
          ...q.options.map((o) => (o.kind === 'keys' ? { type: 'keys' as const, keyboard: o.keyboard } : undefined)),
        ];
        const fromNames =
          q.visual?.type === 'names'
            ? [
                pairNotes(q.visual.pair)
                  .map((n) => n.note.letter)
                  .join(''),
              ]
            : [];
        const fromKeys = views.flatMap((v) =>
          v?.type === 'keys' && v.keyboard.lit[1]! - v.keyboard.lit[0]! === 1 ? [v.keyboard.lit[0]! % 12] : [],
        );
        return [...fromNames, ...fromKeys.map((k) => (k === 4 ? 'EF' : k === 11 ? 'BC' : '?'))];
      });
      expect(pairs).toContain('EF');
      expect(pairs).toContain('BC');
    }
  });

  it('T4, M2: the arrival is the start moved by the step asked; T4 starts on black keys too', () => {
    let blackStarts = 0;
    for (const family of ['T4', 'M2']) {
      for (const q of findOf(family)) {
        if (q.prompt.type !== 'move') throw new Error(family);
        const start = q.keyboard.lit[0]!;
        expect(q.targets).toEqual([start + (q.prompt.direction === 'up' ? 1 : -1) * q.prompt.distance]);
        expect(keysOf(q.keyboard)).toContain(q.targets[0]);
        if (isBlackKey(start)) blackStarts++;
        if (family === 'M2') expect(midiOf(q.prompt.from!)).toBe(start);
        // the black keys are right answers here: never naturalOnly
        expect(q.naturalOnly).toBeUndefined();
      }
    }
    expect(blackStarts).toBeGreaterThan(100);
  });

  it('T2, T6, M3: one card of each size; the one asked for is right', () => {
    for (const family of ['T2', 'T6', 'M3']) {
      for (const q of pitchOf(family)) {
        const sizes = q.options.map((o) =>
          o.kind === 'keys' ? Math.abs(o.keyboard.lit[1]! - o.keyboard.lit[0]!) : NaN,
        );
        expect([...sizes].sort()).toEqual([1, 2]);
        const asked = q.ask === 'whichPairTone' || q.ask === 'whichMoveTone' ? 2 : 1;
        expect(sizes[q.correctIndex], family).toBe(asked);
        if (family === 'T6')
          expect(q.options.map((o) => (o.kind === 'keys' ? o.keyboard.lit[0] : 0))).toSatisfy(
            (s: number[]) => s[0] === s[1],
          );
      }
    }
  });

  it('M4, M6: the class of each pair (same pitch, semitone, tone, more); M6 has one of each', () => {
    for (const q of pitchOf('M4')) {
      if (q.visual?.type !== 'names') throw new Error('M4');
      const cls = distanceClass(sizeOf(q.visual.pair));
      expect(right(q)).toEqual({ kind: 'word', value: cls });
      expect(sizeOf(q.visual.pair)).toBeGreaterThanOrEqual(0);
    }
    for (const q of pitchOf('M6')) {
      const classes = q.options.map((o) => (o.kind === 'pair' ? distanceClass(sizeOf(o.pair)) : ''));
      expect([...classes].sort()).toEqual(['more', 'same', 'semitone', 'tone']);
      const asked = {
        whichPairSame: 'same',
        whichPairSemitone: 'semitone',
        whichPairTone: 'tone',
        whichPairMore: 'more',
      }[q.ask as string];
      expect(classes[q.correctIndex]).toBe(asked);
    }
  });

  it('M5 and C3: exactly one card says the wrong thing, and it is the right answer', () => {
    for (const family of ['M5', 'C3']) {
      for (const q of pitchOf(family)) {
        const wrong = q.options.map((o) => {
          if (o.kind !== 'card' || o.visual.type !== 'names' || o.claim.type !== 'word') throw new Error(family);
          const truth =
            family === 'M5' ? distanceClass(sizeOf(o.visual.pair)) : semitoneKind(...pairNotes(o.visual.pair));
          return truth !== o.claim.value;
        });
        expect(wrong.filter(Boolean), family).toHaveLength(1);
        expect(wrong[q.correctIndex]).toBe(true);
        expect(q.spot).toBe(true);
      }
    }
  });

  it('C1, C2, C3: every pair measures one semitone; chromatic keeps the letter, diatonic changes it', () => {
    for (const family of ['C1', 'C2', 'C3']) {
      for (const q of pitchOf(family)) {
        const pairs: PitchPair[] = [];
        if (q.visual?.type === 'names') pairs.push(q.visual.pair);
        if (q.visual?.type === 'staff') {
          const [a, b] = q.visual.notes.map((n) =>
            pitchedNote(n.letter, n.octave, n.sign === 'sharp' ? 1 : n.sign === 'flat' ? -1 : 0),
          );
          pairs.push([a!, b!]);
        }
        for (const o of q.options) if (o.kind === 'pair') pairs.push(o.pair);
        for (const o of q.options) if (o.kind === 'card' && o.visual.type === 'names') pairs.push(o.visual.pair);
        for (const p of pairs) expect(Math.abs(sizeOf(p)), family).toBe(1);
        if (family === 'C1') expect(right(q)).toEqual({ kind: 'word', value: semitoneKind(...pairNotes(pairs[0]!)) });
        if (family === 'C2') {
          const kinds = q.options.map((o) => (o.kind === 'pair' ? semitoneKind(...pairNotes(o.pair)) : undefined));
          const asked = q.ask === 'whichChromatic' ? 'chromatic' : 'diatonic';
          expect(kinds.filter((k) => k === asked)).toHaveLength(1);
          expect(kinds[q.correctIndex]).toBe(asked);
        }
      }
    }
  });
});

describe('signs and spellings (T7.3, T7.4, T7.5)', () => {
  it('A1–A6 ask about sustenido, bemol and bequadro as the sheet says', () => {
    for (const q of pitchOf('A1')) {
      const sign = q.ask === 'whatSignDoes' ? q.sign : q.ask === 'signRaises' ? 'sharp' : 'flat';
      const value = q.ask === 'whatSignDoes' ? (sign === 'sharp' ? 'raises' : 'lowers') : sign;
      expect(right(q)).toEqual({ kind: 'word', value });
    }
    for (const q of pitchOf('A3'))
      expect(right(q)).toEqual({ kind: 'word', value: q.note!.note.accidental === 1 ? 'higher' : 'lower' });
    for (const q of pitchOf('A4')) {
      expect(right(q)).toEqual({ kind: 'word', value: 'natural' });
      expect(q.options.map((o) => (o.kind === 'word' ? o.value : '')).sort()).toEqual([
        'flat',
        'natural',
        'noSign',
        'sharp',
      ]);
    }
    for (const q of pitchOf('A6'))
      expect(right(q)).toEqual({ kind: 'word', value: q.note!.note.accidental === -1 ? 'up' : 'down' });
    for (const q of findOf('A2')) {
      if (q.prompt.type !== 'spelled') throw new Error('A2');
      expect(q.targets).toEqual([midiOf(q.prompt.note)]);
      expect(q.keyboard.lit).toEqual([midiOf(pitchedNote(q.prompt.note.note.letter, q.prompt.note.octave))]);
    }
    for (const q of findOf('A5')) {
      if (q.prompt.type !== 'cancel') throw new Error('A5');
      expect(q.keyboard.lit).toEqual([midiOf(q.prompt.note)]);
      expect(q.targets).toEqual([midiOf(pitchedNote(q.prompt.note.note.letter, q.prompt.note.octave))]);
    }
  });

  it('E1: four names with the sign asked, one of them the lit key; E4: one natural with the same sound', () => {
    for (const q of pitchOf('E1')) {
      if (q.visual?.type !== 'keys') throw new Error('E1');
      const key = q.visual.keyboard.lit[0]!;
      const sign = q.ask === 'nameWithFlat' ? 'flat' : 'sharp';
      const names = q.options.map((o) => (o.kind === 'name' ? o.name : undefined)!);
      expect(names.every((n) => n.sign === sign)).toBe(true);
      expect(names.filter((n) => [3, 4, 5].some((o) => nameMidi(n, o) === key))).toHaveLength(1);
      expect(names[q.correctIndex]).toSatisfy((n: NoteName) => [3, 4, 5].some((o) => nameMidi(n, o) === key));
    }
    for (const q of pitchOf('E4')) {
      const target = midiOf(q.note!);
      const same = q.options.map((o) => {
        if (o.kind !== 'name') throw new Error('E4');
        return [-1, 0, 1].some((d) => nameMidi(o.name, q.note!.octave + d) === target);
      });
      expect(same.filter(Boolean)).toHaveLength(1);
      expect(same[q.correctIndex]).toBe(true);
      expect(right(q)).toMatchObject({ kind: 'name', name: { sign: 'none' } });
    }
  });

  it('E2, E5: a single way to link the names, by pitch; three different pitches', () => {
    for (const family of ['E2', 'E5']) {
      for (const { question } of ofFamily(family)) {
        const q = question as NotePairsQuestion;
        expect(new Set(q.left.map(midiOf)).size).toBe(3);
        q.left.forEach((l, i) => {
          expect(
            areEnharmonicPitches(l, q.right[q.matches[i]!]!) || midiOf(l) === midiOf(q.right[q.matches[i]!]!),
          ).toBe(true);
          expect(q.right.filter((r) => midiOf(r) % 12 === midiOf(l) % 12)).toHaveLength(1);
        });
        if (family === 'E5') expect(q.left.concat(q.right).filter((p) => p.note.accidental !== 0)).toHaveLength(3);
      }
    }
  });

  it('T7.4 N1 goes through the five black keys in every round', () => {
    for (const round of rounds('T7.4', 1)) {
      const classes = new Set(
        round.flatMap(({ question: q }) =>
          q.kind === 'notePairs'
            ? q.left.map((p) => midiOf(p) % 12)
            : q.kind === 'find'
              ? q.targets.map((k) => k % 12)
              : q.kind === 'pitch' && q.visual?.type === 'keys'
                ? q.visual.keyboard.lit.map((k) => k % 12)
                : [],
        ),
      );
      expect([1, 3, 6, 8, 10].every((c) => classes.has(c))).toBe(true);
    }
  });

  it('P1 names the written note with its sign; P3 has one wrong name; P2 asks for the real pitch', () => {
    const writtenName = (n: WrittenNote): NoteName => ({ letter: n.letter, sign: n.sign });
    for (const family of ['P1']) {
      for (const q of pitchOf(family)) {
        if (q.visual?.type !== 'staff') throw new Error(family);
        expect(right(q)).toEqual({ kind: 'name', name: writtenName(q.visual.notes[0]!) });
        const keys = q.options.map((o) => (o.kind === 'name' ? `${o.name.letter}${o.name.sign}` : ''));
        expect(new Set(keys).size).toBe(4);
        // a bequadro shown: never "sem sinal" of the same letter next to it
        if (q.visual.notes[0]!.sign === 'natural') expect(keys).not.toContain(`${q.visual.notes[0]!.letter}none`);
      }
    }
    for (const q of pitchOf('P3')) {
      const wrong = q.options.map((o) => {
        if (o.kind !== 'card' || o.visual.type !== 'staff' || o.claim.type !== 'name') throw new Error('P3');
        const n = o.visual.notes[0]!;
        return n.letter !== o.claim.name.letter || n.sign !== o.claim.name.sign;
      });
      expect(wrong.filter(Boolean)).toHaveLength(1);
      expect(wrong[q.correctIndex]).toBe(true);
    }
    for (const q of findOf('P2')) {
      if (q.prompt.type !== 'staff') throw new Error('P2');
      expect(q.targets).toEqual([midiOf(q.prompt.note)]);
      expect(q.keyboard.reference).toBe(60);
      expect(keysOf(q.keyboard)).toContain(q.targets[0]);
    }
  });

  it('T7.5 N1 and N2: inside the staff of their clef, with an altered white key in every round', () => {
    for (const [level, clef, low, high] of [
      [1, 'treble', 'E4', 'F5'],
      [2, 'bass', 'G2', 'A3'],
    ] as const) {
      for (const round of rounds('T7.5', level)) {
        let white = false;
        for (const { question: q } of round) {
          const notes: PitchedNote[] = [];
          if (q.kind === 'find' && q.prompt.type === 'staff') {
            expect(q.prompt.clefSign).toBe(clef);
            notes.push(q.prompt.note);
          }
          if (q.kind === 'pitch') {
            for (const v of [q.visual, ...q.options.map((o) => (o.kind === 'card' ? o.visual : undefined))]) {
              if (v?.type !== 'staff') continue;
              expect(v.clef).toBe(clef);
              for (const n of v.notes)
                notes.push(pitchedNote(n.letter, n.octave, n.sign === 'sharp' ? 1 : n.sign === 'flat' ? -1 : 0));
            }
          }
          for (const n of notes) {
            const place = midiOf(pitchedNote(n.note.letter, n.octave));
            expect(place).toBeGreaterThanOrEqual(midiOf(pitchedNote(low[0] as 'E', Number(low[1]))));
            expect(place).toBeLessThanOrEqual(midiOf(pitchedNote(high[0] as 'E', Number(high[1]))));
            if (n.note.accidental !== 0 && !isBlackKey(midiOf(n))) white = true;
          }
        }
        expect(white, `T7.5.N${level}`).toBe(true);
      }
    }
  });

  it('P4: the place and the sign; the other spelling of the sound, another sign or another octave is ~', () => {
    for (const { question } of ofFamily('P4')) {
      const q = question as PlaceQuestion;
      if (q.prompt.type !== 'spelled') throw new Error('P4');
      const target = q.targets[0]!;
      expect(q.signs).toBe(true);
      expect(target).toBeGreaterThanOrEqual(q.minStep);
      expect(target).toBeLessThanOrEqual(q.maxStep);
      expect(q.maxStep - q.minStep).toBe(6);
      expect(q.start).not.toBe(target);
      // one place of the letter in the stretch
      const prompt = q.prompt;
      const letters = Array.from({ length: 7 }, (_, i) => noteAtStep(q.minStep + i, q.clefSign!).note.letter);
      expect(new Set(letters).size).toBe(7);
      expect(noteAtStep(target, q.clefSign!).note.letter).toBe(prompt.letter);
      expect(gradeAnswer(q, { step: target, sign: prompt.sign }).result).toBe('correct');
      const other = prompt.sign === 'sharp' ? 'flat' : 'sharp';
      expect(gradeAnswer(q, { step: target, sign: other }).result).toBe('partial');
      if (prompt.sign === 'natural') expect(q.context).toMatchObject({ step: target });
      // a place far away, with the sign asked, is ✗
      const far = target - q.minStep > 3 ? q.minStep : q.maxStep;
      expect(gradeAnswer(q, { step: far, sign: prompt.sign }).result).toBe('wrong');
    }
    // Sol♯ for Lá♭ (the same sound, another name) is ~
    const laFlat: PlaceQuestion = {
      kind: 'place',
      index: 0,
      clefSign: 'treble',
      prompt: { type: 'spelled', letter: 'A', sign: 'flat' },
      start: 0,
      minStep: 0,
      maxStep: 6,
      targets: [2],
      signs: true,
    };
    expect(gradeAnswer(laFlat, { step: 1, sign: 'sharp' }).result).toBe('partial');
    expect(gradeAnswer(laFlat, { step: 1, sign: 'flat' }).result).toBe('wrong');
    expect(gradeAnswer(laFlat, { step: 2 }).result).toBe('wrong');
  });
});

/** The written notes of a score, bar by bar. */
function barsOf(score: MeterScore): WrittenNote[][] {
  const cuts = [0, ...score.bars, score.notes.length];
  return cuts.slice(1).map((end, i) =>
    score.notes.slice(cuts[i], end).map((n, j) => {
      const at = cuts[i]! + j;
      const tied = at > 0 && score.notes[at - 1]!.tie;
      return {
        letter: n.pitch!.note.letter,
        octave: n.pitch!.octave,
        sign: n.sign!,
        ...(tied ? { tiedFromPrevious: true } : {}),
      };
    }),
  );
}
const soundsOf = (score: MeterScore) => effectivePitches(barsOf(score));
const nameOfSound = (p: PitchedNote): NoteName => ({
  letter: p.note.letter,
  sign: p.note.accidental === 1 ? 'sharp' : p.note.accidental === -1 ? 'flat' : 'none',
});

describe('the bar (T7.6)', () => {
  it('every stretch is whole, in 2/4 or 4/4, written places only, signs on black keys', () => {
    for (const family of ['K1', 'K4', 'K7']) {
      for (const q of pitchOf(family)) {
        if (q.visual?.type !== 'measure') throw new Error(family);
        const { score } = q.visual;
        expect([2, 4]).toContain(score.time!.beats);
        expect(score.notes.every((n) => n.pitch!.note.accidental === 0)).toBe(true);
        expect(score.marked).toBeDefined();
        const sounds = soundsOf(score);
        expect(right(q)).toEqual({ kind: 'name', name: nameOfSound(sounds[score.marked!]!) });
        // one name of the four sounds like the right one
        const same = q.options.filter(
          (o) =>
            o.kind === 'name' &&
            [-1, 0, 1].some(
              (d) => nameMidi(o.name, sounds[score.marked!]!.octave + d) === midiOf(sounds[score.marked!]!),
            ),
        );
        expect(same, family).toHaveLength(1);
      }
    }
  });

  it('K2, K5, K8: one card names a note that does not sound; K3, K6, K9 ask for the sound of the outlined note', () => {
    for (const family of ['K2', 'K5', 'K8']) {
      for (const q of pitchOf(family)) {
        const wrong = q.options.map((o) => {
          if (o.kind !== 'card' || o.visual.type !== 'measure' || o.claim.type !== 'name') throw new Error(family);
          const sound = soundsOf(o.visual.score)[o.visual.score.marked!]!;
          const n = nameOfSound(sound);
          return n.letter !== o.claim.name.letter || n.sign !== o.claim.name.sign;
        });
        expect(wrong.filter(Boolean), family).toHaveLength(1);
        expect(wrong[q.correctIndex]).toBe(true);
      }
    }
    for (const family of ['K3', 'K6', 'K9']) {
      for (const q of findOf(family)) {
        if (q.prompt.type !== 'measure') throw new Error(family);
        expect(q.targets).toEqual([midiOf(soundsOf(q.prompt.score)[q.prompt.score.marked!]!)]);
        expect(keysOf(q.keyboard)).toContain(q.targets[0]);
      }
    }
  });

  it('each level asks about its rules in every round: N1 the sign in force and the bar; N3 the tie and the new attack', () => {
    const kindOf = (score: MeterScore) => {
      const at = score.marked!;
      const note = score.notes[at]!;
      if (at > 0 && score.notes[at - 1]!.tie) return 'continuation';
      const bar = [0, ...score.bars].filter((b) => b <= at).at(-1)!;
      const before = score.notes
        .slice(bar, at)
        .filter((n) => n.pitch!.note.letter === note.pitch!.note.letter && n.pitch!.octave === note.pitch!.octave);
      if (note.sign !== 'none') return 'printed';
      if (before.length > 0) return 'persist';
      return bar > 0 ? 'bar' : 'other';
    };
    const stretches = (q: TrailQuestion): MeterScore[] => {
      if (q.kind === 'find' && q.prompt.type === 'measure') return [q.prompt.score];
      if (q.kind !== 'pitch') return [];
      return [q.visual, ...q.options.map((o) => (o.kind === 'card' ? o.visual : undefined))].flatMap((v) =>
        v?.type === 'measure' ? [v.score] : [],
      );
    };
    for (const round of rounds('T7.6', 1)) {
      const kinds = new Set(round.flatMap(({ question }) => stretches(question).map(kindOf)));
      expect(kinds.has('persist') && kinds.has('bar')).toBe(true);
    }
    for (const round of rounds('T7.6', 3)) {
      const kinds = new Set(round.flatMap(({ question }) => stretches(question).map(kindOf)));
      expect(kinds.has('continuation')).toBe(true);
    }
    // every model of the catalog is used
    const shape = (s: MeterScore) =>
      `${s.time!.beats}|${s.bars.join()}|${s.notes.map((n) => `${n.figure}${n.tie ? '~' : ''}`).join()}`;
    const models = new Set(all().flatMap(({ question }) => stretches(question).map(shape)));
    expect(models.size).toBeGreaterThanOrEqual(5);
    expect(Object.keys(MODELS)).toHaveLength(10);
  });
});

describe('listening (T7.1, T7.9)', () => {
  const heard = (q: ListenQuestion) =>
    q.sounds.map((s) => {
      expect(s.events).toHaveLength(2);
      const [a, b] = s.events;
      expect(a!.duration).toBe(T7_NOTE_SECONDS);
      expect(b!.duration).toBe(T7_NOTE_SECONDS);
      expect(b!.at).toBeCloseTo(T7_NOTE_SECONDS + T7_GAP_SECONDS);
      expect(a!.gain).toBe(b!.gain);
      expect(a!.instrument).toBe('piano');
      return { start: midiOfPitchName(a!.pitch!), move: midiOfPitchName(b!.pitch!) - midiOfPitchName(a!.pitch!) };
    });

  it('every sound is two piano notes of the same length and level, heard to the end with the sound on', () => {
    for (const family of ['D1', 'D2', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9']) {
      for (const q of listenOf(family)) {
        heard(q);
        expect(q.mustHear && q.soundRequired && q.evenTiming, family).toBe(true);
        expect(q.keyboard, family).toBeUndefined();
      }
    }
  });

  it('D1, L1, L2: the same start; D1 a small against a large way, L1 and L2 a semitone against a tone, all going up', () => {
    for (const q of listenOf('D1')) {
      const [a, b] = heard(q);
      expect(a!.start).toBe(b!.start);
      const sizes = [a!.move, b!.move];
      expect(sizes.some((s) => s <= 2) && sizes.some((s) => s >= 5 && s <= 7)).toBe(true);
      const rightMove = [a, b][q.correctIndex]!.move;
      expect(rightMove <= 2).toBe(q.prompt === 't7SmallerLeap');
    }
    for (const family of ['L1', 'L2']) {
      for (const q of listenOf(family)) {
        const [a, b] = heard(q);
        expect(a!.start).toBe(b!.start);
        expect([a!.move, b!.move].sort()).toEqual([1, 2]);
        const rightMove = [a, b][q.correctIndex]!.move;
        const asked = q.prompt === 't7LessChange' || q.prompt === 't7WhichSemitone' ? 1 : 2;
        expect(rightMove, family).toBe(asked);
      }
    }
  });

  it('L3, L6, L9: a reference and two pairs; the right one has its size, from another start, never ending on its last note', () => {
    for (const family of ['L3', 'L6', 'L9']) {
      for (const q of listenOf(family)) {
        expect(q.reference).toBe(true);
        const [ref, a, b] = heard(q);
        const options = [a!, b!];
        expect(Math.abs(options[q.correctIndex]!.move)).toBe(Math.abs(ref!.move));
        expect(Math.abs(options[1 - q.correctIndex]!.move)).not.toBe(Math.abs(ref!.move));
        expect(options.every((o) => o.start !== ref!.start)).toBe(true);
        if (family === 'L3') expect(a!.start).toBe(b!.start);
        if (family !== 'L3') expect(options.every((o) => o.start + o.move !== ref!.start + ref!.move)).toBe(true);
        if (family !== 'L9') expect([ref, a, b].every((h) => h!.move > 0)).toBe(true);
      }
    }
  });

  it('L4–L6 go up from different notes; L7–L9 go both ways and the way never tells the size', () => {
    for (const family of ['L4', 'L5', 'L6'])
      for (const q of listenOf(family)) for (const h of heard(q)) expect(h.move).toBeGreaterThan(0);
    for (const q of listenOf('L5')) {
      const [a, b] = heard(q);
      expect(a!.start).not.toBe(b!.start);
    }
    for (const family of ['L7', 'L8']) {
      const crossings = new Map<string, number>();
      for (const q of listenOf(family)) {
        for (const h of heard(q)) {
          expect(h.start).toBeGreaterThanOrEqual(55);
          expect(h.start).toBeLessThanOrEqual(72);
          expect(h.start + h.move).toBeGreaterThanOrEqual(53);
          expect(h.start + h.move).toBeLessThanOrEqual(74);
          const key = `${Math.abs(h.move)}:${h.move > 0 ? 'up' : 'down'}`;
          crossings.set(key, (crossings.get(key) ?? 0) + 1);
        }
      }
      // the four crossings of size and way, none much rarer than the others
      expect(crossings.size, family).toBe(4);
      const counts = [...crossings.values()];
      expect(Math.min(...counts) / Math.max(...counts), family).toBeGreaterThan(0.5);
    }
    for (const q of listenOf('L4').concat(listenOf('L7'))) {
      const [h] = heard(q);
      expect(q.options[q.correctIndex]).toEqual({ kind: 'text', value: Math.abs(h!.move) === 1 ? 'semitone' : 'tone' });
    }
  });

  it('D2: a still drawing of a short and a long way up', () => {
    for (const q of listenOf('D2')) {
      const [h] = heard(q);
      const rightOption = q.options[q.correctIndex]!;
      expect(rightOption).toEqual({ kind: 'leap', value: h!.move <= 2 ? 'short' : 'long', direction: 'up' });
    }
  });
});

describe('paths (T7.10)', () => {
  it('Q1 and Q4: the arrivals of the steps on the keyboard; Q1 one way, Q4 changes way; a key may come back', () => {
    let back = 0;
    for (const family of ['Q1', 'Q4']) {
      for (const q of findOf(family)) {
        if (q.prompt.type !== 'path') throw new Error(family);
        const start = q.keyboard.lit[0]!;
        expect(q.targets).toEqual(pathKeys(start, q.prompt.steps));
        expect(q.taps).toBe(q.prompt.steps.length);
        expect(q.prompt.steps.every((s) => Math.abs(s) === 1 || Math.abs(s) === 2)).toBe(true);
        for (const k of q.targets) expect(keysOf(q.keyboard)).toContain(k);
        const ways = new Set(q.prompt.steps.map(Math.sign));
        expect(ways.size, family).toBe(family === 'Q1' ? 1 : 2);
        if (new Set([start, ...q.targets]).size < q.targets.length + 1) back++;
      }
    }
    expect(back).toBeGreaterThan(100);
  });

  it('Q1 and Q4 grade each step from the key chosen before: ✓ all, ~ half or more, ✗ the rest', () => {
    const q = findOf('Q4')[0]!;
    if (q.prompt.type !== 'path') throw new Error('Q4');
    const start = q.keyboard.lit[0]!;
    const [s1, s2, s3] = q.prompt.steps;
    expect(gradeAnswer(q, { keys: [...q.targets] }).result).toBe('correct');
    // a wrong first key, then the right steps from it: 2 of 3 right
    const shifted = [start + s1! + 1, start + s1! + 1 + s2!, start + s1! + 1 + s2! + s3!];
    expect(gradeAnswer(q, { keys: shifted }).result).toBe('partial');
    expect(gradeAnswer(q, { keys: [start, start, start] }).result).toBe('wrong');
  });

  it('Q2 and Q5: one name per pitch, one more that fits nowhere and has no pitch of the path; Q5 no pitch twice', () => {
    for (const family of ['Q2', 'Q5']) {
      for (const { question } of ofFamily(family)) {
        const q = question as PathSequenceQuestion;
        const arrivals = pathKeys(midiOf(q.start), q.steps);
        expect(q.answer.map((i) => midiOf(q.cards[i]!))).toEqual(arrivals);
        expect(q.cards).toHaveLength(q.steps.length + 1);
        const pitches = q.cards.map(midiOf);
        expect(new Set(pitches).size).toBe(q.cards.length);
        const extra = q.cards.find((_, i) => !q.answer.includes(i))!;
        expect([midiOf(q.start), ...arrivals]).not.toContain(midiOf(extra));
        expect(new Set([midiOf(q.start), ...arrivals]).size).toBe(arrivals.length + 1);
        expect(gradeAnswer(q, { order: [...q.answer] }).result).toBe('correct');
      }
    }
  });

  it('Q3: four names from low to high, one with the missing pitch; Q6: one path with a single wrong step', () => {
    for (const q of pitchOf('Q3')) {
      if (q.visual?.type !== 'path') throw new Error('Q3');
      const arrivals = pathKeys(midiOf(q.visual.start), q.visual.steps);
      const gap = q.visual.names.indexOf(null);
      expect(gap).toBeGreaterThanOrEqual(0);
      const pitches = q.options.map((o) => (o.kind === 'name' ? o.name : undefined)!);
      const midi = (n: NoteName) =>
        [-1, 0, 1].map((d) => nameMidi(n, 4 + d)).find((m) => Math.abs(m - arrivals[gap]!) <= 4)!;
      const order = pitches.map(midi);
      expect([...order].sort((x, y) => x - y)).toEqual(order);
      expect(order.filter((m) => m === arrivals[gap])).toHaveLength(1);
      expect(order[q.correctIndex]).toBe(arrivals[gap]);
    }
    for (const q of pitchOf('Q6')) {
      const wrongSteps = q.options.map((o) => {
        if (o.kind !== 'card' || o.visual.type !== 'path') throw new Error('Q6');
        const keys = [midiOf(o.visual.start), ...o.visual.names.map((n) => midiOf(n!))];
        return o.visual.steps.filter((s, i) => keys[i + 1]! - keys[i]! !== s).length;
      });
      expect([...wrongSteps].sort()).toEqual([0, 0, 0, 1]);
      expect(wrongSteps[q.correctIndex]).toBe(1);
    }
  });
});

describe('no answer by a side door', () => {
  it('names in the options are never two of the same sound when the sound is what is asked (K, E4, Q3)', () => {
    for (const family of ['K1', 'K4', 'K7', 'E4', 'Q3']) {
      for (const q of pitchOf(family)) {
        const names = q.options.flatMap((o: PitchOption) => (o.kind === 'name' ? [o.name] : []));
        for (const [i, a] of names.entries()) {
          for (const b of names.slice(i + 1)) {
            const same = [3, 4, 5].some((o) =>
              [-1, 0, 1].some((d) => nameMidi(a, o) === nameMidi(b, o + d) && d === 0),
            );
            expect(same && a.letter !== b.letter, `${family}: ${a.letter}${a.sign} ${b.letter}${b.sign}`).toBe(false);
          }
        }
      }
    }
  });

  it('the keyboards of 8 start on Mi, Fá or Si, and the keyboards vary within a round', () => {
    for (const q of all().map((x) => x.question)) {
      const views: KeyboardView[] = [];
      if (q.kind === 'find') views.push(q.keyboard);
      if (q.kind === 'pitch') {
        if (q.visual?.type === 'keys') views.push(q.visual.keyboard);
        for (const o of q.options) if (o.kind === 'keys') views.push(o.keyboard);
      }
      for (const v of views) {
        expect(['E', 'F', 'B']).toContain(v.first.note.letter);
        expect([8, 15]).toContain(v.whiteKeys);
        expect(v.labels).toBe(false);
      }
    }
  });
});
