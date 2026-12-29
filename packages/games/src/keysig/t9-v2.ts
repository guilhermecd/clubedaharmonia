/**
 * T9 · Armaduras de clave, v1.1 (consolidation of 21/12/2026 over the approved v1.0): how each
 * family of the 22 levels is drawn (sheet `docs/trilha/T9-armaduras-de-clave/FICHA.md`; the recipes,
 * CC01 and the review come from its `CONFIGURACAO.yaml`; `cotas_T9_4_N2`, `variantes_AC53` and
 * `excecoes` are rules of the round, written here). The families are in
 * `t9-function.ts`, `t9-signs.ts`, `t9-scales.ts`, `t9-build.ts`, `t9-read.ts`, `t9-local.ts` and
 * `t9-listen.ts`.
 *
 * Evidence (`EVIDENCIAS-POR-FAMILIA.md`): T9 has 25 objectives in 22 levels, so each question records
 * the objective of its family (`T9-O14`), never all of its level's; AC53 records O18 or O19 by the
 * operation drawn (`variantes_AC53`). The competency is the dimension of the family (C21.a–f, one
 * competency). The recovery lines of CC01 keep their origin (O02, O03); the review records O24 (items
 * 1 to 9) or O25 (the integrating item 10) with the objective of origin, never both dimensions.
 * `LevelSpec.objective` stays the level (the cards and the "Nesta parte" list are by level).
 */
import { type Random, shuffle } from '../random';
import type { PlannedSlot, RecipeLine } from '../recipe';
import type { ScaleId } from '../scale/scales';
import { T9_SHEET } from '../trail/generated/t9';
import type { SheetLevel, SheetLine } from '../trail/sheet';
import { familyObjectives, levelsFrom, objectiveDimensions, regularLevel, reviewLevel } from '../v2/from-sheet';
import { answerRunAtMost, recordedAs } from '../v2/level-rules';
import type { Family, LevelSpec, Modality } from '../v2/rounds';
import { buildKey, completeKey, convertKey } from './t9-build';
import { T9_KEYS } from './t9-common';
import { AC01, AC02, AC03, AC04, AC05, AC06, AC07, AC08, type KeyChoice, keysIn } from './t9-function';
import { AC56, AC57, AC59, AC60, AC61, AC62, AC63 } from './t9-listen';
import { AC46, AC47, AC48, AC49, AC50, AC51, AC52, AC53, AC54, AC55, type ContextOperation } from './t9-local';
import { AC37, AC38, AC39, AC40, AC41, AC42, AC43, AC44, AC45 } from './t9-read';
import { AC23, AC24, AC25, AC26, AC27, AC28, AC29, AC30 } from './t9-scales';
import { orderGap, otherClefKey, signCounts, signOrder, signPlace, whichSigns, wrongKey } from './t9-signs';

/** The objective of each family (AC53: the one of its variant). */
export const T9_FAMILY_OBJECTIVES = familyObjectives(T9_SHEET);

/** The dimension of C21 of each objective. */
export const T9_OBJECTIVE_DIMENSIONS = objectiveDimensions(T9_SHEET);

/** How each family is answered (`EVIDENCIAS-POR-FAMILIA.md`, "Modalidades e atribuição v1.1"). */
export const T9_MODALITIES: Readonly<Record<string, Modality>> = {
  ...Object.fromEntries(
    [
      ...['AC01', 'AC02', 'AC03', 'AC04', 'AC05', 'AC07', 'AC08'],
      ...['AC09', 'AC10', 'AC11', 'AC12', 'AC15', 'AC16', 'AC17', 'AC18', 'AC19', 'AC22'],
      ...['AC24', 'AC26', 'AC27'],
      ...['AC37', 'AC39', 'AC42'],
      ...['AC46', 'AC48', 'AC49', 'AC51', 'AC52', 'AC53', 'AC54', 'AC55'],
    ].map((id) => [id, 'visual' as const]),
  ),
  ...Object.fromEntries(['AC14', 'AC21', 'AC23', 'AC29', 'AC30'].map((id) => [id, 'conceptual' as const])),
  ...Object.fromEntries(
    [
      ...['AC06', 'AC38', 'AC41', 'AC47'],
      ...['AC13', 'AC20', 'AC25'],
      ...['AC28', 'AC31', 'AC32', 'AC33', 'AC34', 'AC35', 'AC36'],
      ...['AC40', 'AC43', 'AC44', 'AC45', 'AC50'],
    ].map((id) => [id, 'constructive' as const]),
  ),
  ...Object.fromEntries(
    ['AC56', 'AC57', 'AC59', 'AC60', 'AC61', 'AC62', 'AC63'].map((id) => [id, 'auditory' as const]),
  ),
};

/** The dimension of a family (its objective's). */
const dimensionOf = (id: string): string => {
  const objective = T9_FAMILY_OBJECTIVES[id];
  const dimension = objective && T9_OBJECTIVE_DIMENSIONS[objective];
  if (!dimension) throw new Error(`T9 has no objective for ${id}`);
  return dimension;
};

/** A family with what its questions record: its objective, its dimension, how it is answered. */
function recorded(family: Family): Family {
  const modality = T9_MODALITIES[family.id];
  if (!modality) throw new Error(`T9 has no evidence for ${family.id}`);
  return recordedAs(family, {
    central: dimensionOf(family.id),
    modality,
    objective: T9_FAMILY_OBJECTIVES[family.id]!,
  });
}

const ANY = keysIn(T9_KEYS);
const SIGNED = keysIn(['G', 'D', 'F', 'Bb']);
const ONE_SIGN = keysIn(['G', 'F']);
const G = keysIn(['G'], 'G');
const F = keysIn(['F'], 'F');
const SHARPS = keysIn(['G', 'D'], 'sharps');
const FLATS = keysIn(['F', 'Bb'], 'flats');
const D_BB = keysIn(['D', 'Bb'], 'D,Bb');

/** The families of each level, by the sheet's code. */
const families = (...list: Family[]): Readonly<Record<string, Family>> =>
  Object.fromEntries(list.map((f) => [f.id, recorded(f)]));

/** The families of the signs part of one level: one sign (N1) or both key signatures (N2). */
const signsN1 = (sign: 'sharp' | 'flat', key: KeyChoice) =>
  families(whichSigns(sign, key), signPlace(sign, key), otherClefKey(sign, key), AC05(key), AC06(key));
const signsN2 = (sign: 'sharp' | 'flat', keys: KeyChoice) =>
  families(
    whichSigns(sign, keys),
    signPlace(sign, keys),
    signCounts(sign),
    otherClefKey(sign, keys),
    signOrder(sign),
    orderGap(sign),
    wrongKey(sign),
  );

export const T9_FAMILIES: Readonly<Record<string, Readonly<Record<string, Family>>>> = {
  'T9.1.N1': families(AC01(ONE_SIGN), AC02(ONE_SIGN), AC03(ONE_SIGN), AC04(ONE_SIGN), AC05(ONE_SIGN)),
  'T9.1.N2': families(AC04(ONE_SIGN), AC05(ONE_SIGN), AC06(ONE_SIGN), AC07(ONE_SIGN), AC08(ONE_SIGN)),
  'T9.2.N1': signsN1('sharp', G),
  'T9.2.N2': signsN2('sharp', SHARPS),
  'T9.3.N1': signsN1('flat', F),
  'T9.3.N2': signsN2('flat', FLATS),
  'T9.4.N1': families(AC23(ANY), AC24(ANY), AC25(D_BB)),
  'T9.4.N2': families(AC26(ANY), AC27, AC28(ANY)),
  'T9.4.N3': families(AC23(ANY), AC24(ANY), AC26(ANY), AC29(ANY), AC30(ANY)),
  'T9.5.N1': families(buildKey('AC31'), completeKey('AC32'), buildKey('AC33'), completeKey('AC34')),
  'T9.5.N2': families(buildKey('AC31'), buildKey('AC33'), convertKey('AC35'), convertKey('AC36')),
  'T9.6.N1': families(AC37(ANY), AC38(ANY), AC39),
  'T9.6.N2': families(AC37(ANY), AC40(SIGNED), AC41(SIGNED), AC42(SIGNED)),
  'T9.6.N3': families(AC37(ANY), AC42(SIGNED), AC43(SIGNED), AC44(SIGNED), AC45(SIGNED)),
  'T9.7.N1': families(AC46(SIGNED), AC47(SIGNED), AC48(SIGNED)),
  'T9.7.N2': families(AC49(SIGNED), AC50(SIGNED), AC53(SIGNED, 'intracompasso')),
  'T9.7.N3': families(AC51(SIGNED), AC52(SIGNED), AC53(SIGNED, 'alcance')),
  'T9.7.N4': families(AC54(SIGNED), AC55(SIGNED), AC52(SIGNED), AC53(SIGNED)),
  'T9.8.N1': families(AC56, AC57),
  'T9.8.N2': families(AC59, AC60, AC61),
  'T9.8.N3': families(AC62, AC63, AC59),
};

/** The semantic answer of a question: three in a row at most. */
const answerRunOk = answerRunAtMost(3);

/** Indexes of the slots of a family. */
const slotsOf = (slots: readonly PlannedSlot<Family>[], id: string) =>
  slots.flatMap((s, i) => (s.id === id ? [i] : []));

/**
 * P312 (`cotas_T9_4_N2`): seven individual questions (AC26 and AC28) cover the five scales, two of
 * them a second time (two different ones, in turn by round: "alternância prospectiva"); each of the
 * three Pares has three different scales, the three together all five.
 */
export function p312Prepare(random: Random, slots: readonly PlannedSlot<Family>[], round: number): unknown[] {
  const extras: unknown[] = slots.map(() => ({}));
  const reinforced = [T9_KEYS[round % 5]!, T9_KEYS[(round + 2) % 5]!];
  const individual = shuffle(random, [...slotsOf(slots, 'AC26'), ...slotsOf(slots, 'AC28')]);
  const keys = shuffle(random, [...T9_KEYS, ...reinforced]);
  individual.forEach((slot, i) => (extras[slot] = { key: keys[i] }));
  const all = shuffle(random, T9_KEYS);
  const triples: ScaleId[][] = [
    all.slice(0, 3),
    [all[3]!, all[4]!, shuffle(random, all.slice(0, 3))[0]!],
    shuffle(random, T9_KEYS).slice(0, 3),
  ];
  shuffle(random, slotsOf(slots, 'AC27')).forEach((slot, i) => (extras[slot] = { keys: triples[i] }));
  return extras;
}

/** T9.5.N1: the eight built key signatures (AC31, AC33) cover all five, the empty one too. */
function buildPrepare(random: Random, slots: readonly PlannedSlot<Family>[]): unknown[] {
  const extras: unknown[] = slots.map(() => ({}));
  const keys = shuffle(random, T9_KEYS);
  const treble = keys.slice(0, 4);
  const bass = [keys[4]!, ...shuffle(random, keys.slice(0, 4)).slice(0, 3)];
  shuffle(random, slotsOf(slots, 'AC31')).forEach((slot, i) => (extras[slot] = { key: treble[i] }));
  shuffle(random, slotsOf(slots, 'AC33')).forEach((slot, i) => (extras[slot] = { key: bass[i] }));
  return extras;
}

/** The operations of AC53 a level prepares (T9.7.N2: two persistences and one substitution). */
const contextPrepare =
  (operations: (random: Random) => readonly ContextOperation[]) =>
  (random: Random, slots: readonly PlannedSlot<Family>[]): unknown[] => {
    const extras: unknown[] = slots.map(() => ({}));
    const ops = shuffle(random, operations(random));
    slotsOf(slots, 'AC53').forEach((slot, i) => (extras[slot] = { operation: ops[i] }));
    return extras;
  };

const PREPARE: Readonly<Record<string, LevelSpec['prepare']>> = {
  'T9.4.N2': p312Prepare,
  'T9.5.N1': buildPrepare,
  'T9.7.N2': contextPrepare(() => ['persist', 'persist', 'replace']),
  'T9.7.N3': contextPrepare(() => ['octave', 'bar']),
};

/** The dimensions of a level: the ones of its families, but for the recovery lines (CC01, P326–P329). */
const competenciesOf = (level: SheetLevel): string[] => [
  ...new Set(level.recipe.filter((line) => !line.origin).map((line) => dimensionOf(line.id))),
];

/** Origins of the recovery lines and of the review: the dimension of each objective. */
const ORIGIN_DIMENSIONS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  Object.entries(T9_OBJECTIVE_DIMENSIONS).map(([objective, dimension]) => [objective, [dimension]]),
);

/**
 * The level each family of the review is drawn as (sheet "T9.9 · Revisão"), when more than one level
 * has it: the sheet's review gives only the families.
 */
const REVIEW_LEVELS: Readonly<Record<string, string>> = {
  AC10: 'T9.2.N2',
  AC17: 'T9.3.N2',
  AC24: 'T9.4.N1',
  AC26: 'T9.4.N2',
  AC31: 'T9.5.N2',
  AC59: 'T9.8.N2',
};

/** TR-B: AC53 on "alcance entre registros", fixed before the draw. */
const OCTAVE_CONTEXT = recorded(AC53(SIGNED, 'alcance'));
const TR_B: Family = {
  ...OCTAVE_CONTEXT,
  draw: (input) => OCTAVE_CONTEXT.draw({ ...input, extra: { operation: 'octave' satisfies ContextOperation } }),
};

function reviewFamily(id: string): Family {
  if (id === 'AC53') return TR_B;
  const levels = Object.keys(T9_FAMILIES).filter((level) => id in T9_FAMILIES[level]!);
  const level = REVIEW_LEVELS[id] ?? (levels.length === 1 ? levels[0]! : undefined);
  if (!level) throw new Error(`the review of T9 must say the level of ${id}`);
  return T9_FAMILIES[level]![id]!;
}

/**
 * A variant of the review: items 1 to 9 recover (O24), item 10 integrates (O25). Each records that
 * as its objective and its family's objective as the origin (AC53: the one of its variant).
 */
const reviewRecipe = (lines: readonly SheetLine[]): RecipeLine<Family>[] =>
  lines.map(({ id, count }, i) => {
    const base = reviewFamily(id);
    const objective = i === lines.length - 1 ? 'T9-O25' : 'T9-O24';
    return { family: { ...base, objectiveOf: () => objective, originOf: base.objectiveOf! }, id, count };
  });

/** The levels of each part of T9: the one without families of its own is the review. */
export const T9_V2 = levelsFrom(T9_SHEET, (level) => {
  const families = T9_FAMILIES[level.id];
  if (!families) return reviewLevel(level, reviewRecipe, ORIGIN_DIMENSIONS, { check: answerRunOk });
  const prepare = PREPARE[level.id];
  return {
    ...regularLevel(level, families, competenciesOf(level), { ...(prepare ? { prepare } : {}), check: answerRunOk }),
    // the recovery lines keep their origin (O02, O03)
    originCompetencies: ORIGIN_DIMENSIONS,
  };
});
