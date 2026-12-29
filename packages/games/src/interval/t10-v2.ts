/**
 * T10 · Intervalos, v1.0 (specification approved on 20/12/2026; implementation authorized on
 * 29/12/2026): the recipe of each of the 28 levels (sheet `docs/trilha/T10-intervalos/FICHA.md`,
 * `CONFIGURACAO.yaml` `levels`, `families`, `reviewForms`). The families are in `t10-read.ts`,
 * `t10-build.ts`, `t10-listen.ts` and `t10-context.ts`; `t10-v2.test.ts` reads the YAML and checks
 * that both agree.
 *
 * Evidence (`EVIDENCIAS-POR-FAMILIA.md`): one objective per level (T10-O01 to O28), and the competency
 * is the dimension of the family (C22.a–i, one competency). The review records its own objective
 * (O27, O28) with the objective of origin of each family and the origin's dimension: it gives no
 * credit of its own (`integracao_sem_credito_automatico`).
 */
import { longestRun, rightAnswerKey } from '../keyboard/rounds';
import type { RecipeLine } from '../recipe';
import type { Family, LevelSpec, Modality, V2Question } from '../v2/rounds';
import { cardExampleFree } from './t10-cards';
import {
  IN08,
  IN12,
  IN14,
  IN21,
  IN22,
  IN24,
  IN30,
  IN33,
  IN35,
  IN41,
  IN43,
  IN44,
  IN45,
  IN46,
  IN47,
  IN48,
  IN49,
  IN50,
  IN51,
  IN52,
  IN53,
  IN54,
  IN55,
  IN56,
  IN57,
  IN75,
} from './t10-build';
import { IN76, IN77, IN78 } from './t10-context';
import {
  IN01,
  IN03,
  IN04,
  IN58,
  IN59,
  IN60,
  IN61,
  IN62,
  IN63,
  IN64,
  IN65,
  IN66,
  IN67,
  IN68,
  IN69,
  IN70,
  IN71,
  IN72,
  IN79,
} from './t10-listen';
import {
  IN02,
  IN05,
  IN06,
  IN07,
  IN09,
  IN10,
  IN11,
  IN13,
  IN15,
  IN16,
  IN17,
  IN18,
  IN19,
  IN20,
  IN23,
  IN25,
  IN26,
  IN27,
  IN28,
  IN29,
  IN31,
  IN32,
  IN34,
  IN36,
  IN37,
  IN38,
  IN39,
  IN40,
  IN42,
  IN73,
  IN74,
} from './t10-read';

/** The regular levels, in order: the dimension of C22 and the recipe (`levels[].recipe`). */
const REGULAR: readonly (readonly [level: string, dimension: string, recipe: Readonly<Record<string, number>>])[] = [
  ['T10.1.N1', 'C22.a', { IN01: 4, IN02: 3, IN03: 3 }],
  ['T10.1.N2', 'C22.a', { IN04: 4, IN05: 3, IN06: 3 }],
  ['T10.2.N1', 'C22.b', { IN07: 4, IN08: 3, IN09: 3 }],
  ['T10.2.N2', 'C22.b', { IN10: 4, IN11: 3, IN12: 3 }],
  ['T10.3.N1', 'C22.c', { IN13: 4, IN14: 3, IN15: 3 }],
  ['T10.3.N2', 'C22.c', { IN16: 4, IN17: 3, IN18: 3 }],
  ['T10.4.N1', 'C22.d', { IN19: 4, IN20: 3, IN21: 3 }],
  ['T10.4.N2', 'C22.d', { IN22: 4, IN23: 3, IN24: 3 }],
  ['T10.5.N1', 'C22.d', { IN25: 4, IN26: 3, IN27: 3 }],
  ['T10.5.N2', 'C22.d', { IN28: 4, IN29: 3, IN30: 3 }],
  ['T10.5.N3', 'C22.d', { IN31: 4, IN32: 3, IN33: 3 }],
  ['T10.6.N1', 'C22.e', { IN34: 4, IN35: 3, IN36: 3 }],
  ['T10.6.N2', 'C22.e', { IN37: 4, IN38: 3, IN39: 3 }],
  ['T10.6.N3', 'C22.e', { IN40: 4, IN41: 3, IN42: 3 }],
  ['T10.7.N1', 'C22.f', { IN43: 4, IN44: 3, IN45: 3 }],
  ['T10.7.N2', 'C22.f', { IN46: 4, IN47: 3, IN48: 3 }],
  ['T10.7.N3', 'C22.f', { IN49: 4, IN50: 3, IN51: 3 }],
  ['T10.8.N1', 'C22.g', { IN52: 4, IN53: 3, IN54: 3 }],
  ['T10.8.N2', 'C22.g', { IN55: 4, IN56: 3, IN57: 3 }],
  ['T10.9.N1', 'C22.h', { IN58: 4, IN59: 3, IN60: 3 }],
  ['T10.9.N2', 'C22.h', { IN61: 4, IN62: 3, IN63: 3 }],
  ['T10.9.N3', 'C22.h', { IN64: 4, IN65: 3, IN66: 3 }],
  ['T10.9.N4', 'C22.h', { IN67: 4, IN68: 3, IN69: 3 }],
  ['T10.9.N5', 'C22.h', { IN70: 4, IN71: 3, IN72: 3 }],
  ['T10.10.N1', 'C22.i', { IN73: 4, IN74: 3, IN75: 3 }],
  ['T10.10.N2', 'C22.i', { IN76: 3, IN77: 3, IN78: 2, IN79: 2 }],
];

const objectiveId = (n: number) => `T10-O${String(n).padStart(2, '0')}`;

/** The objective of each level (`levels[].objectiveId`), in order. */
export const T10_LEVEL_OBJECTIVES: Readonly<Record<string, string>> = Object.fromEntries(
  [...REGULAR.map(([level]) => level), 'T10.11.N1', 'T10.11.N2'].map((level, i) => [level, objectiveId(i + 1)]),
);

/** The recipes of the regular levels. */
export const T10_RECIPES: Readonly<Record<string, Readonly<Record<string, number>>>> = Object.fromEntries(
  REGULAR.map(([level, , recipe]) => [level, recipe]),
);

/** The level each family comes from (`families[].originLevel`). */
export const T10_FAMILY_LEVELS: Readonly<Record<string, string>> = Object.fromEntries(
  REGULAR.flatMap(([level, , recipe]) => Object.keys(recipe).map((id) => [id, level])),
);

/** The dimension of C22 of each regular objective. */
export const T10_OBJECTIVE_DIMENSIONS: Readonly<Record<string, string>> = Object.fromEntries(
  REGULAR.map(([level, dimension]) => [T10_LEVEL_OBJECTIVES[level]!, dimension]),
);

/** The answers given by ear (`families[].modality: auditiva`). */
const BY_EAR = ['IN01', 'IN03', 'IN04', ...Array.from({ length: 15 }, (_, i) => `IN${58 + i}`), 'IN79'];
/** What the student makes (`format`: ordenacao, producao_altura, producao_grafica), read by eye. */
const MADE = [
  ...['IN08', 'IN12', 'IN14', 'IN22', 'IN24', 'IN33', 'IN35', 'IN41', 'IN43', 'IN44', 'IN46', 'IN47', 'IN49'],
  ...['IN54', 'IN75'],
];
/** No written pair to read: a class, a number or a distance alone. */
const CONCEPT = ['IN15', 'IN21', 'IN30', 'IN45', 'IN53', 'IN55', 'IN56', 'IN57'];

/** How a family is answered. */
export const t10Modality = (id: string): Modality =>
  BY_EAR.includes(id)
    ? 'auditory'
    : MADE.includes(id)
      ? 'constructive'
      : CONCEPT.includes(id)
        ? 'conceptual'
        : 'visual';

/** The families as they are recorded: their dimension and how they are answered. */
export const T10_FAMILIES: Readonly<Record<string, Family>> = Object.fromEntries(
  [
    ...[IN01, IN02, IN03, IN04, IN05, IN06, IN07, IN08, IN09, IN10, IN11, IN12, IN13, IN14, IN15, IN16, IN17, IN18],
    ...[IN19, IN20, IN21, IN22, IN23, IN24, IN25, IN26, IN27, IN28, IN29, IN30, IN31, IN32, IN33, IN34, IN35, IN36],
    ...[IN37, IN38, IN39, IN40, IN41, IN42, IN43, IN44, IN45, IN46, IN47, IN48, IN49, IN50, IN51, IN52, IN53, IN54],
    ...[IN55, IN56, IN57, IN58, IN59, IN60, IN61, IN62, IN63, IN64, IN65, IN66, IN67, IN68, IN69, IN70, IN71, IN72],
    ...[IN73, IN74, IN75, IN76, IN77, IN78, IN79],
  ].map((family): [string, Family] => {
    const objective = T10_LEVEL_OBJECTIVES[T10_FAMILY_LEVELS[family.id]!]!;
    const dimension = T10_OBJECTIVE_DIMENSIONS[objective]!;
    return [
      family.id,
      {
        ...family,
        evidence: () => [dimension],
        possibleCompetencies: [dimension],
        modality: t10Modality(family.id),
        objectiveOf: () => objective,
      },
    ];
  }),
);

/** The same answer three times in a row at most. */
const answerRunOk = (questions: readonly V2Question[]) =>
  longestRun(questions.map((q) => rightAnswerKey(q.question))) <= 3;

/** The rules of a round of a level: the run of answers, and never the example solved on its card. */
const checkOf = (level: string) => (questions: readonly V2Question[]) =>
  answerRunOk(questions) &&
  cardExampleFree(
    level,
    questions.map((q) => q.question),
  );

const regular = ([level, dimension, recipe]: (typeof REGULAR)[number]): LevelSpec => ({
  objective: level,
  objectiveCompetencies: [dimension],
  evidencedByAll: [],
  recipe: Object.entries(recipe).map(([id, count]): RecipeLine<Family> => ({ family: T10_FAMILIES[id]!, id, count })),
  check: checkOf(level),
});

/** The ten families of each review round, one from each part before it (`reviewForms`). */
export const T10_REVIEW_SOURCES: Readonly<Record<'N1' | 'A' | 'B' | 'C', readonly string[]>> = {
  N1: ['IN01', 'IN10', 'IN13', 'IN22', 'IN28', 'IN40', 'IN43', 'IN55', 'IN67', 'IN76'],
  A: ['IN04', 'IN08', 'IN17', 'IN20', 'IN32', 'IN35', 'IN47', 'IN53', 'IN70', 'IN74'],
  B: ['IN01', 'IN10', 'IN15', 'IN24', 'IN25', 'IN39', 'IN51', 'IN57', 'IN58', 'IN78'],
  C: ['IN04', 'IN07', 'IN16', 'IN19', 'IN28', 'IN40', 'IN46', 'IN56', 'IN61', 'IN73'],
};
/** The forms of T10.11.N2, one per good round (D11), a round under 8 playing its form again. */
export const T10_FINAL_VARIANTS = ['A', 'B', 'C'] as const;

const reviewRecipe = (form: keyof typeof T10_REVIEW_SOURCES, level: string) =>
  T10_REVIEW_SOURCES[form].map((id): RecipeLine<Family> => {
    const family = T10_FAMILIES[id]!;
    return {
      family: { ...family, objectiveOf: () => T10_LEVEL_OBJECTIVES[level]!, originOf: family.objectiveOf! },
      id,
      count: 1,
    };
  });

const ORIGINS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  Object.entries(T10_OBJECTIVE_DIMENSIONS).map(([objective, dimension]) => [objective, [dimension]]),
);

const review = (level: 'T10.11.N1' | 'T10.11.N2', forms: readonly (keyof typeof T10_REVIEW_SOURCES)[]): LevelSpec => ({
  objective: level,
  objectiveCompetencies: [],
  evidencedByAll: [],
  originCompetencies: ORIGINS,
  recipe: reviewRecipe(forms[0]!, level),
  ...(forms.length > 1 ? { variants: forms.map((form) => reviewRecipe(form, level)) } : {}),
  check: checkOf(level),
});

/** The levels of each part of T10. */
export const T10_V2: Readonly<Record<string, readonly LevelSpec[]>> = {
  ...Object.fromEntries(
    Array.from({ length: 10 }, (_, i) => `T10.${i + 1}`).map((part) => [
      part,
      REGULAR.filter(([level]) => level.startsWith(`${part}.N`)).map(regular),
    ]),
  ),
  'T10.11': [review('T10.11.N1', ['N1']), review('T10.11.N2', T10_FINAL_VARIANTS)],
};
