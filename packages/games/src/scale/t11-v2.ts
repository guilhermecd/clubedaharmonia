/**
 * T11 · Escalas menores, v1.1 (specification approved on 20/12/2026): how each family of the 23 levels
 * is drawn (sheet `docs/trilha/T11-escalas-menores/FICHA.md`; the recipes and the review forms come
 * from its `CONFIGURACAO.yaml`). The families are in `t11-structure.ts`, `t11-key.ts`, `t11-forms.ts`,
 * `t11-listen.ts` and `t11-music.ts`; here, the tonics and the ways of each level.
 *
 * Evidence (`EVIDENCIAS-POR-FAMILIA.md`): the objective is the level, and the competency the dimension
 * of the family (C23.a–i). The review records its own objective, with the level of origin of each
 * family and its dimension: it gives no credit of its own.
 */
import { type Random, shuffle } from '../random';
import type { RecipeLine } from '../recipe';
import { T11_SHEET } from '../trail/generated/t11';
import type { SheetLine } from '../trail/sheet';
import { levelsFrom, regularLevel, reviewLevel, sheetLevels } from '../v2/from-sheet';
import { answerRunAtMost, recordedAs } from '../v2/level-rules';
import type { Family, LevelSpec, Modality, V2Question } from '../v2/rounds';
import { MINOR_SCALES, type MinorId } from './minor-scales';
import type { Tonics } from './t11-common';
import {
  EMN18,
  EMN19,
  EMN19_FIRST,
  EMN20,
  EMN21,
  EMN22,
  EMN24,
  EMN25,
  EMN26,
  EMN27,
  EMN28,
  EMN29,
  EMN30,
} from './t11-forms';
import { type ContextCase, EMN14, EMN15, EMN16, EMN17, EMN31, EMN32, EMN33, EMN34, EMN35 } from './t11-key';
import { EMN01, EMN23, EMN36, EMN37, EMN38, EMN39, EMN40, EMN41, EMN42 } from './t11-listen';
import { EMN43, EMN44, EMN45, EMN46, EMN47, MOTIFS } from './t11-music';
import {
  EMN02,
  EMN03,
  EMN04,
  EMN05,
  EMN06,
  EMN07,
  EMN07_FLATS,
  EMN08,
  EMN09,
  EMN10,
  EMN11,
  EMN12,
  EMN13,
  EMN48,
} from './t11-structure';

const ALL: Tonics = MINOR_SCALES;
const FIRST: Tonics = ['A', 'D', 'G'];
const SHARPS: Tonics = ['A', 'E', 'B'];
const SIGNED: Tonics = ['E', 'B', 'D', 'G'];

/** The families of each level, by the tonics, the ways and the help the sheet gives it. */
const LEVEL_FAMILIES: Readonly<Record<string, readonly Family[]>> = {
  'T11.1.N1': [EMN01(FIRST), EMN02(FIRST), EMN03(FIRST)],
  'T11.1.N2': [EMN04(FIRST), EMN02(FIRST), EMN01(FIRST)],
  'T11.2.N1': [EMN05(['A']), EMN06(['A']), EMN08(['A'])],
  'T11.2.N2': [EMN07(SHARPS), EMN08(SHARPS, true), EMN09(SHARPS, ['up'])],
  'T11.2.N3': [EMN07_FLATS, EMN48(ALL), EMN09(ALL, ['down', 'up'])],
  'T11.3.N1': [EMN10(true), EMN11(true), EMN12],
  'T11.3.N2': [EMN10(false), EMN11(false), EMN13(ALL)],
  'T11.4.N1': [EMN14(ALL), EMN15(ALL), EMN17(ALL)],
  'T11.4.N2': [EMN16(ALL), EMN15(ALL), EMN17(ALL)],
  'T11.5.N1': [EMN18(['A']), EMN19_FIRST, EMN23(['A'])],
  'T11.5.N2': [EMN19(SIGNED, ['up', 'down']), EMN20(SIGNED), EMN22(SIGNED)],
  'T11.5.N3': [EMN21(ALL), EMN22(ALL), EMN18(ALL)],
  'T11.6.N1': [EMN24(ALL), EMN25(ALL), EMN26(ALL, ['up'])],
  'T11.6.N2': [EMN27(ALL), EMN26(ALL, ['up', 'down']), EMN28(ALL)],
  'T11.6.N3': [EMN29(ALL), EMN30(ALL), EMN28(ALL)],
  'T11.7.N1': [EMN31(ALL), EMN35(ALL), EMN33(ALL)],
  'T11.7.N2': [EMN32(ALL), EMN34(ALL), EMN33(ALL)],
  'T11.8.N1': [EMN36(ALL), EMN37(ALL, ['major', 'natural', 'harmonic'], ['up', 'down']), EMN38(ALL)],
  'T11.8.N2': [EMN39(ALL), EMN40(ALL), EMN37(ALL, ['natural', 'harmonic', 'melodic'], ['up'])],
  'T11.8.N3': [EMN41(ALL), EMN42(ALL), EMN40(ALL)],
  'T11.9.N1': [EMN43(ALL), EMN44(ALL, MOTIFS), EMN45(ALL)],
  'T11.9.N2': [EMN46(ALL), EMN47(ALL), EMN44(ALL, ['Q02', 'Q04', 'Q06'])],
};

/** The families of the review forms, on the one tonic the sheet gives to each. */
const REVIEW_FAMILIES: Readonly<Record<string, (tonics: Tonics) => Family>> = {
  EMN02,
  EMN03,
  EMN04: (t) => EMN04(t, true),
  EMN07,
  EMN09: (t) => EMN09(t, ['up', 'down']),
  EMN10: (t) => EMN10(false, t),
  EMN11: (t) => EMN11(false, t),
  EMN13: (t) => EMN13(t, true),
  EMN14,
  EMN15,
  EMN16,
  EMN20: (t) => EMN20(t, true),
  EMN21,
  EMN22,
  EMN25,
  EMN27,
  EMN29,
  EMN31,
  EMN32,
  EMN34,
  EMN36,
  EMN38,
  EMN39,
  EMN40,
  EMN41,
  EMN42,
  EMN44: (t) => EMN44(t, MOTIFS),
  EMN45,
  EMN47,
  EMN48: (t) => EMN48(t, true),
};

const numberOf = (id: string) => Number(id.slice(3));

/** The dimension of C23 of a family (sheet, `familias[].dimensao`). */
const DIMENSIONS: readonly (readonly [last: number, dimension: string])[] = [
  [4, 'C23.a'],
  [9, 'C23.b'],
  [13, 'C23.c'],
  [17, 'C23.d'],
  [23, 'C23.e'],
  [30, 'C23.f'],
  [35, 'C23.g'],
  [42, 'C23.h'],
  [47, 'C23.i'],
  [48, 'C23.b'],
];
export const t11Dimension = (id: string): string => DIMENSIONS.find(([last]) => numberOf(id) <= last)![1];

/** How a family is answered: by ear, by making something, or by reading. */
export const t11Modality = (id: string): Modality => {
  const game = T11_SHEET.families[id as keyof typeof T11_SHEET.families].game;
  if (game === 'listen') return 'auditory';
  return ['sequence', 'find', 'place'].includes(game) ? 'constructive' : 'visual';
};

const recorded = (family: Family): Family =>
  recordedAs(family, { central: t11Dimension(family.id), modality: t11Modality(family.id) });

/** The families of each regular level as they are recorded. */
export const T11_FAMILIES: Readonly<Record<string, readonly Family[]>> = Object.fromEntries(
  Object.entries(LEVEL_FAMILIES).map(([level, families]) => [level, families.map(recorded)]),
);

/** The dimensions each level may evidence. */
export const T11_LEVEL_DIMENSIONS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  Object.entries(LEVEL_FAMILIES).map(([level, families]) => [
    level,
    [...new Set(families.map((f) => t11Dimension(f.id)))],
  ]),
);

const answerRunOk = answerRunAtMost(3);

/** The clef a question is read or written on, when it has one. */
export function clefOfQuestion({ question: q }: V2Question): 'treble' | 'bass' | undefined {
  if (q.kind === 'place') return q.clefSign ?? 'treble';
  if (q.kind === 'keySignature') return q.clef;
  if (q.kind === 'find') return q.prompt.type === 'measure' ? q.prompt.score.clef : undefined;
  if (q.kind !== 'pitch') return undefined;
  const card = q.options[0];
  const visual = card?.kind === 'card' ? card.visual : q.visual;
  if (visual?.type === 'measure') return visual.score.clef;
  return visual?.type === 'keyStaff' ? visual.clef : undefined;
}

const bassCount = (questions: readonly V2Question[]) => questions.filter((q) => clefOfQuestion(q) === 'bass').length;

/** What a round of a level must keep besides the run of answers (sheet, `constraints`). */
const CHECKS: Readonly<Record<string, (questions: readonly V2Question[]) => boolean>> = {
  // both clefs written on
  'T11.4.N2': (questions) =>
    new Set(questions.filter((q) => q.question.kind === 'keySignature').map(clefOfQuestion)).size === 2,
  // five and five
  'T11.7.N1': (questions) => bassCount(questions) === 5,
};

/**
 * The written cases of the three EMN34 of T11.7.N2: a ♭ back after a ♮, a bar line crossed, and the
 * cases left over by turns, so all five come in two rounds.
 */
const CASE_ROUNDS: readonly (readonly ContextCase[])[] = [
  ['S1', 'S5', 'S3'],
  ['S2', 'S4', 'S5'],
  ['S2', 'S3', 'S1'],
  ['S5', 'S1', 'S4'],
];
const contexts = (random: Random, slots: readonly { readonly id: string }[], round: number) => {
  const cases = shuffle(random, CASE_ROUNDS[round % CASE_ROUNDS.length]!);
  let next = 0;
  return slots.map((slot) => (slot.id === 'EMN34' ? { context: cases[next++] } : undefined));
};

const TONIC_OF: Readonly<Record<string, MinorId>> = { Lá: 'A', Mi: 'E', Si: 'B', Ré: 'D', Sol: 'G' };

/** A review form: each family on its tonic, with the level it comes from; the objective is the review's. */
const reviewRecipe = (objective: string, lines: readonly SheetLine[]): RecipeLine<Family>[] =>
  lines.map(({ id, count, origin, scale }) => {
    const make = REVIEW_FAMILIES[id];
    const tonic = TONIC_OF[scale ?? ''];
    if (!make || !tonic || !origin) throw new Error(`T11 review: ${id} has no code, tonic or origin`);
    return {
      family: { ...recorded(make([tonic])), objectiveOf: () => objective, originOf: () => origin },
      id,
      count,
    };
  });

/** The levels of each part of T11: the ones with variants are the reviews. */
export const T11_V2 = levelsFrom(T11_SHEET, (level): LevelSpec => {
  if (level.variants) {
    return reviewLevel(level, (lines) => reviewRecipe(level.objective, lines), T11_LEVEL_DIMENSIONS, {
      check: answerRunOk,
    });
  }
  const check = CHECKS[level.id];
  return regularLevel(level, T11_FAMILIES[level.id]!, T11_LEVEL_DIMENSIONS[level.id]!, {
    ...(level.id === 'T11.7.N2' ? { prepare: contexts } : {}),
    check: (questions) => answerRunOk(questions) && (check?.(questions) ?? true),
  });
});

/** The levels of T11, in order (`T11.1.N1`…). */
export const T11_LEVELS: readonly string[] = sheetLevels(T11_SHEET).map((level) => level.id);
