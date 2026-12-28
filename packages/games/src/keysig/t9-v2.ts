/**
 * T9 · Armaduras de clave, v1.1 (consolidation of 21/12/2026 over the approved v1.0): the recipe of
 * each of the 22 levels (sheet `docs/trilha/T9-armaduras-de-clave/FICHA.md`, `CONFIGURACAO.yaml`
 * `levels`, `CC01_aprovada`, `cotas_T9_4_N2`, `variantes_AC53`, `excecoes`). The families are in
 * `t9-function.ts`, `t9-signs.ts`, `t9-scales.ts`, `t9-build.ts`, `t9-read.ts`, `t9-local.ts` and
 * `t9-listen.ts`; `t9-v2.test.ts` reads the YAML and checks that both agree.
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
import { longestRun, rightAnswerKey } from '../keyboard/rounds';
import type { Family, LevelSpec, Modality, V2Question } from '../v2/rounds';
import { buildKey, completeKey, convertKey } from './t9-build';
import { type ScaleId, T9_KEYS } from './t9-common';
import { AC01, AC02, AC03, AC04, AC05, AC06, AC07, AC08, type KeyChoice, keysIn } from './t9-function';
import { AC56, AC57, AC59, AC60, AC61, AC62, AC63 } from './t9-listen';
import {
  AC46,
  AC47,
  AC48,
  AC49,
  AC50,
  AC51,
  AC52,
  AC53,
  AC54,
  AC55,
  type ContextOperation,
  type ContextVariant,
} from './t9-local';
import { AC37, AC38, AC39, AC40, AC41, AC42, AC43, AC44, AC45 } from './t9-read';
import { AC23, AC24, AC25, AC26, AC27, AC28, AC29, AC30 } from './t9-scales';
import { orderGap, otherClefKey, signCounts, signOrder, signPlace, whichSigns, wrongKey } from './t9-signs';

/** The levels of T9, by part, with what the level asks (`OBJETIVOS-DE-APRENDIZAGEM.md`, "Condições v1.1"). */
export const T9_LEVELS = {
  'T9.1': [
    ['T9.1.N1', 'Distinguir clave, armadura e local; identificar nome afetado'],
    ['T9.1.N2', 'Aplicar alcance a outros registros e após barra'],
  ],
  'T9.2': [
    ['T9.2.N1', 'Reconhecer um sustenido nas duas claves e aplicar alcance'],
    ['T9.2.N2', 'Ordenar e reconhecer dois sustenidos'],
  ],
  'T9.3': [
    ['T9.3.N1', 'Reconhecer um bemol e aplicar alcance'],
    ['T9.3.N2', 'Ordenar e reconhecer dois bemóis'],
  ],
  'T9.4': [
    ['T9.4.N1', 'Extrair alterações da escala maior completa'],
    ['T9.4.N2', 'Associar armadura à maior correspondente e reconstruir escala'],
    ['T9.4.N3', 'Verificar fórmula e localizar incompatibilidade'],
  ],
  'T9.5': [
    ['T9.5.N1', 'Construir e completar 0 a 2 sinais em sol e fá'],
    ['T9.5.N2', 'Converter entre claves e construir sem prefixo'],
  ],
  'T9.6': [
    ['T9.6.N1', 'Ler nota efetiva e achar altura exata'],
    ['T9.6.N2', 'Ler e tocar sequência de 3 a 5 notas sem locais'],
    ['T9.6.N3', 'Escrever notas e sequências sem repetir sinais fixos'],
  ],
  'T9.7': [
    ['T9.7.N1', 'Aplicar acidente local absoluto'],
    ['T9.7.N2', 'Aplicar persistência e substituição no compasso'],
    ['T9.7.N3', 'Distinguir outra oitava e novo compasso'],
    ['T9.7.N4', 'Interpretar sustentação e novo ataque'],
  ],
  'T9.8': [
    ['T9.8.N1', 'Discriminar e corresponder sequências sonoras'],
    ['T9.8.N2', 'Associar áudio a pauta, armadura e sinal compatíveis'],
    ['T9.8.N3', 'Verificar execução sonora da partitura'],
  ],
  'T9.9': [['T9.9.N1', 'Recuperar e transferir operações para trechos inéditos']],
} as const;

/** The objective of each family (`families[].objetivo`; AC53 by its variant). */
export const T9_FAMILY_OBJECTIVES: Readonly<Record<string, string>> = Object.fromEntries(
  (
    [
      [['AC01', 'AC02', 'AC03'], 'O01'],
      [['AC04', 'AC05'], 'O02'],
      [['AC06', 'AC07', 'AC08'], 'O03'],
      [['AC09', 'AC10', 'AC11', 'AC12'], 'O04'],
      [['AC13', 'AC14', 'AC15'], 'O05'],
      [['AC16', 'AC17', 'AC18', 'AC19'], 'O06'],
      [['AC20', 'AC21', 'AC22'], 'O07'],
      [['AC23', 'AC24', 'AC25'], 'O08'],
      [['AC26', 'AC27'], 'O09'],
      [['AC28', 'AC29', 'AC30'], 'O10'],
      [['AC31', 'AC32'], 'O11'],
      [['AC33', 'AC34'], 'O12'],
      [['AC35', 'AC36'], 'O13'],
      [['AC37', 'AC38', 'AC39'], 'O14'],
      [['AC40', 'AC41', 'AC42'], 'O15'],
      [['AC43', 'AC44', 'AC45'], 'O16'],
      [['AC46', 'AC47', 'AC48'], 'O17'],
      [['AC49', 'AC50'], 'O18'],
      [['AC51', 'AC52', 'AC53'], 'O19'],
      [['AC54', 'AC55'], 'O20'],
      [['AC56', 'AC57', 'AC58'], 'O21'],
      [['AC59', 'AC60', 'AC61'], 'O22'],
      [['AC62', 'AC63'], 'O23'],
    ] as const
  ).flatMap(([ids, objective]) => ids.map((id) => [id, `T9-${objective}`])),
);

/** The dimension of C21 of each objective (`OBJETIVOS-DE-APRENDIZAGEM.md`). */
export const T9_OBJECTIVE_DIMENSIONS: Readonly<Record<string, string>> = Object.fromEntries(
  (
    [
      ['C21.a', [1, 2, 3]],
      ['C21.b', [4, 5, 6, 7]],
      ['C21.c', [8, 9, 10]],
      ['C21.d', [11, 12, 13]],
      ['C21.e', [14, 15, 16, 17, 18, 19, 20]],
      ['C21.f', [21, 22, 23]],
    ] as const
  ).flatMap(([dimension, objectives]) =>
    objectives.map((n) => [`T9-O${String(n).padStart(2, '0')}`, dimension] as const),
  ),
);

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
  const dimension = dimensionOf(family.id);
  const objective = T9_FAMILY_OBJECTIVES[family.id]!;
  return {
    ...family,
    evidence: () => [dimension],
    possibleCompetencies: [dimension],
    modality,
    objectiveOf: family.objectiveOf ?? (() => objective),
  };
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

/** The recipes of the YAML (`levels[].recipe`), in its order. */
export const T9_RECIPES: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  'T9.1.N1': { AC01: 2, AC02: 3, AC03: 1, AC04: 2, AC05: 2 },
  'T9.1.N2': { AC04: 1, AC05: 2, AC06: 3, AC07: 2, AC08: 2 },
  'T9.2.N1': { AC09: 1, AC10: 2, AC12: 2, AC05: 2, AC06: 3 },
  'T9.2.N2': { AC09: 2, AC10: 2, AC11: 1, AC12: 1, AC13: 2, AC14: 1, AC15: 1 },
  'T9.3.N1': { AC16: 1, AC17: 2, AC19: 2, AC05: 2, AC06: 3 },
  'T9.3.N2': { AC16: 2, AC17: 2, AC18: 1, AC19: 1, AC20: 2, AC21: 1, AC22: 1 },
  'T9.4.N1': { AC23: 4, AC24: 4, AC25: 2 },
  'T9.4.N2': { AC26: 4, AC27: 3, AC28: 3 },
  'T9.4.N3': { AC23: 1, AC24: 1, AC26: 1, AC29: 4, AC30: 3 },
  'T9.5.N1': { AC31: 4, AC32: 1, AC33: 4, AC34: 1 },
  'T9.5.N2': { AC31: 1, AC33: 1, AC35: 4, AC36: 4 },
  'T9.6.N1': { AC37: 4, AC38: 4, AC39: 2 },
  'T9.6.N2': { AC37: 1, AC40: 3, AC41: 3, AC42: 3 },
  'T9.6.N3': { AC37: 1, AC42: 1, AC43: 3, AC44: 3, AC45: 2 },
  'T9.7.N1': { AC46: 4, AC47: 3, AC48: 3 },
  'T9.7.N2': { AC49: 4, AC50: 3, AC53: 3 },
  'T9.7.N3': { AC51: 4, AC52: 4, AC53: 2 },
  'T9.7.N4': { AC54: 4, AC55: 4, AC52: 1, AC53: 1 },
  'T9.8.N1': { AC56: 4, AC57: 6 },
  'T9.8.N2': { AC59: 4, AC60: 3, AC61: 3 },
  'T9.8.N3': { AC62: 4, AC63: 5, AC59: 1 },
};

/** CC01 (P326–P329): the recovery lines of T9.2.N1 and T9.3.N1 and the objective each keeps. */
export const T9_RECOVERY: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'T9.2.N1': { AC05: 'T9-O02', AC06: 'T9-O03' },
  'T9.3.N1': { AC05: 'T9-O02', AC06: 'T9-O03' },
};

/** The semantic answer of a question: three in a row at most. */
const answerRunOk = (questions: readonly V2Question[]) =>
  longestRun(questions.map((q) => rightAnswerKey(q.question))) <= 3;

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

/** The objectives of a level's questions and their dimensions, as the sheet lists them. */
function competenciesOf(level: string): string[] {
  const recovery = T9_RECOVERY[level] ?? {};
  const ids = Object.keys(T9_RECIPES[level]!).filter((id) => !(id in recovery));
  return [...new Set(ids.map(dimensionOf))];
}

/** Origins of the recovery lines and of the review: the dimension of each objective. */
const ORIGIN_DIMENSIONS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  Object.entries(T9_OBJECTIVE_DIMENSIONS).map(([objective, dimension]) => [objective, [dimension]]),
);

/** A regular level: each question records its family's objective and dimension. */
function regular(level: string): LevelSpec {
  const list = T9_FAMILIES[level]!;
  const recovery = T9_RECOVERY[level] ?? {};
  const prepare = PREPARE[level];
  return {
    objective: level,
    objectiveCompetencies: competenciesOf(level),
    evidencedByAll: [],
    originCompetencies: ORIGIN_DIMENSIONS,
    recipe: Object.entries(T9_RECIPES[level]!).map(
      ([id, count]): RecipeLine<Family> => ({
        family: list[id]!,
        id,
        count,
        ...(recovery[id] ? { origin: recovery[id] } : {}),
      }),
    ),
    ...(prepare ? { prepare } : {}),
    check: answerRunOk,
  };
}

/** One question of a review variant (`levels[T9.9.N1].variantes`). */
interface ReviewSource {
  readonly family: string;
  /** The level the family is drawn as. */
  readonly from: string;
  /** The operation of AC53 in TR-B (alcance entre registros). */
  readonly operation?: ContextOperation;
}

/** The sources of the final review: items 1 to 9 recover (O24), item 10 integrates (O25). */
export const T9_REVIEW_SOURCES: Readonly<Record<'A' | 'B' | 'C', readonly ReviewSource[]>> = {
  A: [
    { family: 'AC02', from: 'T9.1.N1' },
    { family: 'AC10', from: 'T9.2.N2' },
    { family: 'AC17', from: 'T9.3.N2' },
    { family: 'AC24', from: 'T9.4.N1' },
    { family: 'AC31', from: 'T9.5.N2' },
    { family: 'AC38', from: 'T9.6.N1' },
    { family: 'AC46', from: 'T9.7.N1' },
    { family: 'AC56', from: 'T9.8.N1' },
    { family: 'AC60', from: 'T9.8.N2' },
    { family: 'AC50', from: 'T9.7.N2' },
  ],
  B: [
    { family: 'AC07', from: 'T9.1.N2' },
    { family: 'AC13', from: 'T9.2.N2' },
    { family: 'AC20', from: 'T9.3.N2' },
    { family: 'AC26', from: 'T9.4.N2' },
    { family: 'AC36', from: 'T9.5.N2' },
    { family: 'AC40', from: 'T9.6.N2' },
    { family: 'AC49', from: 'T9.7.N2' },
    { family: 'AC59', from: 'T9.8.N2' },
    { family: 'AC62', from: 'T9.8.N3' },
    { family: 'AC53', from: 'T9.7.N3', operation: 'octave' },
  ],
  C: [
    { family: 'AC08', from: 'T9.1.N2' },
    { family: 'AC15', from: 'T9.2.N2' },
    { family: 'AC22', from: 'T9.3.N2' },
    { family: 'AC30', from: 'T9.4.N3' },
    { family: 'AC35', from: 'T9.5.N2' },
    { family: 'AC44', from: 'T9.6.N3' },
    { family: 'AC54', from: 'T9.7.N4' },
    { family: 'AC57', from: 'T9.8.N1' },
    { family: 'AC63', from: 'T9.8.N3' },
    { family: 'AC55', from: 'T9.7.N4' },
  ],
};

/** The variant of AC53 in TR-B, fixed before the draw. */
const TR_B_VARIANT: ContextVariant = 'alcance';

/**
 * A family of the review: it records O24 (O25 for the integrating item) as its objective and its
 * family's objective as the origin (AC53: the one of its variant), with the origin's dimension.
 */
function reviewLine(source: ReviewSource, integrating: boolean): RecipeLine<Family> {
  const { family: id, from, operation } = source;
  const base = operation ? recorded(AC53(SIGNED, TR_B_VARIANT)) : T9_FAMILIES[from]?.[id];
  if (!base) throw new Error(`T9 has no family ${from}/${id}`);
  const originOf = base.objectiveOf!;
  const family: Family = {
    ...base,
    objectiveOf: () => (integrating ? 'T9-O25' : 'T9-O24'),
    originOf,
    ...(operation
      ? {
          draw: (input) => base.draw({ ...input, extra: { operation } }),
        }
      : {}),
  };
  return { family, id, count: 1 };
}

const reviewRecipe = (variant: 'A' | 'B' | 'C') =>
  T9_REVIEW_SOURCES[variant].map((source, i, all) => reviewLine(source, i === all.length - 1));

/** The variants of the final review, in the order they are played (D11: A, B, C). */
export const T9_FINAL_VARIANTS = ['A', 'B', 'C'] as const;

/** T9.9.N1: one variant per good round; a round under 8 plays it again, new. Three good rounds. */
const REVIEW: LevelSpec = {
  objective: 'T9.9.N1',
  objectiveCompetencies: [],
  evidencedByAll: [],
  originCompetencies: ORIGIN_DIMENSIONS,
  recipe: reviewRecipe('A'),
  variants: T9_FINAL_VARIANTS.map(reviewRecipe),
  check: answerRunOk,
};

const levelsOf = (part: Exclude<keyof typeof T9_LEVELS, 'T9.9'>) => T9_LEVELS[part].map(([id]) => regular(id));

/** The levels of each part of T9. */
export const T9_V2: Readonly<Record<string, readonly LevelSpec[]>> = {
  'T9.1': levelsOf('T9.1'),
  'T9.2': levelsOf('T9.2'),
  'T9.3': levelsOf('T9.3'),
  'T9.4': levelsOf('T9.4'),
  'T9.5': levelsOf('T9.5'),
  'T9.6': levelsOf('T9.6'),
  'T9.7': levelsOf('T9.7'),
  'T9.8': levelsOf('T9.8'),
  'T9.9': [REVIEW],
};
