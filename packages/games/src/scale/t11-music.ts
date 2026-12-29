/**
 * T11.9, a menor na música (sheet `docs/trilha/T11-escalas-menores/FICHA.md`): EMN43 the note that is
 * (or is not) of a form, EMN44 a motif with the degrees asked, many right ways, EMN45 the degrees 6 and
 * 7 that come both ways in one melody, EMN46 the degrees 1, 3 and 5 on the keyboard, EMN47 the same
 * three among other groups. No chord nor two notes together: the three degrees are for T12.
 */
import { belongsToMode, midiOf, type PitchedNote, sameNote } from '@clube/theory';
import { evenly, one, placed } from '../drawing';
import type { FindQuestion } from '../keyboard/questions';
import { nameOf } from '../pitch/names';
import { pitchQuestion } from '../pitch/pitch-question';
import type { PitchOption, PitchWord } from '../pitch/questions';
import { shuffle } from '../random';
import { keyboardFor } from '../keysig/staff';
import type { Family } from '../v2/rounds';
import { lowMinorTonic, MINOR_SCALES, minorName, minorTonic, runOn } from './minor-scales';
import { type MotifRule } from './questions';
import { bankItem, scaleSequence, SPELLING_BANK } from './scale-sequence';
import { family, tonicFor, type Tonics } from './t11-common';

const FORMS = ['natural', 'harmonic', 'melodic'] as const;

/** EMN43: "Qual nota é (ou não é) de Ré menor natural?": four names, one right by the command. */
export const EMN43 = (tonics: Tonics) =>
  family(
    'EMN43',
    'lightning',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN43', tonics);
      const mode = evenly(state, 'EMN43:mode', FORMS);
      const direction = mode === 'melodic' ? evenly(state, 'EMN43:way', ['up', 'down'] as const) : 'up';
      const inside = runOn(tonic, mode, direction).slice(0, 7);
      const belongs = (p: PitchedNote) => belongsToMode(minorTonic(tonic), mode, p.note, direction);
      // the other forms' 6 and 7 first, then the major's 3: the notes the forms are told apart by
      const outside = [...runOn(tonic, 'natural'), ...runOn(tonic, 'melodic'), ...runOn(tonic, 'major')].filter(
        (p, i, all) => !belongs(p) && all.findIndex((q) => sameNote(q.note, p.note)) === i,
      );
      const no = evenly(state, 'EMN43:ask', ['notInScale', 'inScale'] as const) === 'notInScale';
      const moving = inside.filter((p) => {
        const degree = inside.indexOf(p);
        return midiOf(p) !== midiOf(lowMinorTonic(tonic)) && [5, 6].includes(direction === 'up' ? degree : 7 - degree);
      });
      const right = no ? one(state, outside.slice(0, 2)) : one(state, moving);
      const wrong = no
        ? [
            ...moving.slice(0, 2),
            ...shuffle(
              state.random,
              inside.filter((p) => !moving.includes(p)),
            ),
          ]
        : shuffle(state.random, outside);
      const options = placed(state, want, right, wrong.slice(0, 3));
      return pitchQuestion(
        state,
        no ? 'notInScale' : 'inScale',
        undefined,
        options.map((p) => ({ kind: 'name', name: nameOf(p) })),
        want,
        { scale: minorName(tonic), mode, ...(mode === 'melodic' ? { direction } : {}) },
      );
    },
    4,
  );

/** The motifs of the sheet (`questionTemplates`): the degree given, the ones asked, and one right way. */
export const MOTIFS = ['Q01', 'Q02', 'Q03', 'Q04', 'Q05', 'Q06'] as const;
export type MotifId = (typeof MOTIFS)[number];
const RULES: Readonly<Record<MotifId, { readonly rule: MotifRule; readonly solution: readonly number[] }>> = {
  Q01: { rule: { from: 5, places: [[7], [8]], order: 'rising' }, solution: [7, 8] },
  Q02: { rule: { from: 1, places: [[2, 3], [3, 4], [5]], order: 'rising' }, solution: [2, 3, 5] },
  Q03: { rule: { from: 8, places: [[7, 6], [6, 5], [5]], order: 'falling' }, solution: [7, 6, 5] },
  Q04: { rule: { from: 1, places: [[3], [5], [3, 1]], order: 'free' }, solution: [3, 5, 1] },
  Q05: { rule: { from: 5, places: [[6, 7], [7], [8]], order: 'rising' }, solution: [6, 7, 8] },
  Q06: { rule: { from: 1, places: [[3, 5], [3, 5], [1]], order: 'changing' }, solution: [5, 3, 1] },
};
/** The motifs only the harmonic has (sheet). */
const HARMONIC_ONLY: readonly MotifId[] = ['Q01', 'Q05'];

/** EMN44 (Monte a sequência): a motif by its degrees; every way that keeps the conditions is right. */
export const EMN44 = (tonics: Tonics, motifs: readonly MotifId[]): Family =>
  family('EMN44', 'sequence', (input) => {
    const { state } = input;
    const tonic = tonicFor(input, 'EMN44', tonics);
    const id = tonics.length === 1 ? motifs[input.round % motifs.length]! : evenly(state, 'EMN44:motif', motifs);
    const mode = HARMONIC_ONLY.includes(id) ? 'harmonic' : evenly(state, 'EMN44:mode', FORMS);
    const { rule, solution } = RULES[id];
    const direction = id === 'Q03' ? 'down' : 'up';
    const run = runOn(tonic, mode, direction);
    const at = (degree: number) => run[direction === 'up' ? degree - 1 : 8 - degree]!;
    const rights = solution.map((d) => bankItem(at(d)));
    return scaleSequence(
      state,
      {
        ask: 'motif',
        scale: minorName(tonic),
        mode,
        direction,
        motif: rule,
        slots: [{ kind: 'name', note: at(rule.from) }, ...rights.map(() => null)],
        bank: SPELLING_BANK,
        reusable: true,
        spelling: true,
      },
      rights,
    );
  });

const VARYING: readonly PitchWord[] = ['onlySixth', 'onlySeventh', 'sixthAndSeventh', 'noDegree'];
/** A degree of a melody: `r` for the raised 6 or 7. */
type Tone = number | '6r' | '7r';
/** Melodies in minor for each answer of EMN45, in degrees; all start or end on 5 or 8. */
const MELODIES: readonly (readonly (readonly Tone[])[])[] = [
  [
    [5, '6r', '7r', 8, 6, 5],
    [8, 7, 6, 5, '6r', 5],
    [5, 6, 5, '6r', '7r', 8],
  ],
  [
    [8, 7, 6, 5, '7r', 8],
    [5, 6, '7r', 8, 7, 5],
    [8, '7r', 8, 7, 6, 5],
  ],
  [
    [5, '6r', '7r', 8, 7, 6, 5],
    [8, 7, 6, 5, '6r', '7r', 8],
    [6, '7r', 8, 7, '6r', 5],
  ],
  [
    [5, 6, 5, '7r', 8, 5],
    [8, '7r', '6r', 5, '7r', 8],
    [8, 7, 6, 5, 6, 5],
  ],
];

/** EMN45: a melody in a minor key: which of the degrees 6 and 7 come both natural and raised. */
export const EMN45 = (tonics: Tonics) =>
  family(
    'EMN45',
    'lightning',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN45', tonics);
      const natural = runOn(tonic, 'natural');
      const raised = runOn(tonic, 'melodic');
      const melody = evenly(state, `EMN45:${want}`, MELODIES[want]!);
      const notes = melody.map((t) => (t === '6r' ? raised[5]! : t === '7r' ? raised[6]! : natural[t - 1]!));
      return pitchQuestion(
        state,
        'variesInMotif',
        { type: 'run', notes },
        VARYING.map((value) => ({ kind: 'word', value })),
        want,
        { scale: minorName(tonic), mode: 'minor' },
      );
    },
    4,
  );

/** EMN46: the lower tonic lit: the key of the degree 1 (the upper one), 3 or 5, the exact one. */
export const EMN46 = (tonics: Tonics) =>
  family('EMN46', 'find', (input): FindQuestion => {
    const { state } = input;
    const tonic = tonicFor(input, 'EMN46', tonics);
    const clef = evenly(state, 'EMN46:register', ['treble', 'bass'] as const);
    const mode = evenly(state, 'EMN46:mode', FORMS);
    const degree = evenly(state, 'EMN46:degree', [3, 5, 8]);
    const run = runOn(tonic, mode, 'up', clef).map(midiOf);
    return {
      kind: 'find',
      index: state.index,
      keyboard: { ...keyboardFor(state, [run[0]!, run[7]!]), lit: [run[0]!] },
      prompt: { type: 'scaleDegree', scale: minorName(tonic), mode, degree },
      taps: 1,
      targets: [run[degree - 1]!],
      confirm: true,
    };
  });

/** Other groups of three degrees, in order. */
const OTHER_GROUPS = [
  [1, 2, 3],
  [1, 4, 5],
  [2, 4, 6],
  [3, 5, 7],
  [1, 3, 6],
  [1, 4, 6],
] as const;

/** EMN47: a scale is given: the group with its degrees 1, 3 and 5, in order (never sounded together). */
export const EMN47 = (tonics: Tonics) =>
  family(
    'EMN47',
    'lightning',
    (input) => {
      const { state, want } = input;
      const tonic = tonicFor(input, 'EMN47', tonics);
      const mode = evenly(state, 'EMN47:mode', FORMS);
      const run = runOn(tonic, mode);
      const group = (degrees: readonly number[]) => degrees.map((d) => run[d - 1]!);
      const others = shuffle(state.random, OTHER_GROUPS).slice(0, 2).map(group);
      const major = [run[0]!, runOn(tonic, 'major')[2]!, run[4]!];
      const options = placed(state, want, group([1, 3, 5]), [...others, major]);
      return pitchQuestion(
        state,
        'degreeGroup',
        { type: 'run', notes: run },
        options.map((notes): PitchOption => ({ kind: 'run', notes })),
        want,
        { scale: minorName(tonic), mode },
      );
    },
    4,
  );

/** The five tonics: every level of T11.9. */
export const ALL_TONICS: Tonics = MINOR_SCALES;
