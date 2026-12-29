/**
 * T10 · Intervalos, v1.0 (specification approved on 20/12/2026; implementation authorized on
 * 29/12/2026): how each family of the 28 levels is drawn (sheet
 * `docs/trilha/T10-intervalos/FICHA.md`; the recipes, the objectives and the review forms come from
 * its `CONFIGURACAO.yaml`). The families are in `t10-read.ts`,
 * `t10-build.ts`, `t10-listen.ts` and `t10-context.ts`.
 *
 * Evidence (`EVIDENCIAS-POR-FAMILIA.md`): one objective per level (T10-O01 to O28), and the competency
 * is the dimension of the family (C22.a–i, one competency). The review records its own objective
 * (O27, O28) with the objective of origin of each family and the origin's dimension: it gives no
 * credit of its own (`integracao_sem_credito_automatico`).
 */
import type { RecipeLine } from '../recipe';
import { T10_SHEET } from '../trail/generated/t10';
import type { SheetLine } from '../trail/sheet';
import {
  familyObjectives,
  levelsFrom,
  objectiveDimensions,
  regularLevel,
  reviewLevel,
  sheetLevels,
} from '../v2/from-sheet';
import { answerRunAtMost, recordedAs } from '../v2/level-rules';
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

/** The objective of each family: the one of the level it comes from. */
export const T10_FAMILY_OBJECTIVES = familyObjectives(T10_SHEET);

/** The objective of each level (T10-O01 to O28). */
export const T10_LEVEL_OBJECTIVES: Readonly<Record<string, string>> = Object.fromEntries(
  sheetLevels(T10_SHEET).map((level) => [level.id, level.objective]),
);

/** The dimension of C22 of each regular objective. */
export const T10_OBJECTIVE_DIMENSIONS = objectiveDimensions(T10_SHEET);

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
    const objective = T10_FAMILY_OBJECTIVES[family.id]!;
    const central = T10_OBJECTIVE_DIMENSIONS[objective]!;
    return [family.id, recordedAs(family, { central, modality: t10Modality(family.id), objective })];
  }),
);

/** The same answer three times in a row at most. */
const answerRunOk = answerRunAtMost(3);

/** The rules of a round of a level: the run of answers, and never the example solved on its card. */
const checkOf = (level: string) => (questions: readonly V2Question[]) =>
  answerRunOk(questions) &&
  cardExampleFree(
    level,
    questions.map((q) => q.question),
  );

const ORIGINS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  Object.entries(T10_OBJECTIVE_DIMENSIONS).map(([objective, dimension]) => [objective, [dimension]]),
);

/** The recipe of a review: each question has the review's objective, and its family's as the origin. */
const reviewRecipe = (objective: string, lines: readonly SheetLine[]): RecipeLine<Family>[] =>
  lines.map(({ id, count }) => {
    const family = T10_FAMILIES[id]!;
    return { family: { ...family, objectiveOf: () => objective, originOf: family.objectiveOf! }, id, count };
  });

/** The levels of each part of T10: the ones without a competency of their own are the reviews. */
export const T10_V2 = levelsFrom(T10_SHEET, (level): LevelSpec => {
  const rules = { check: checkOf(level.id) };
  const spec = level.competencies
    ? regularLevel(level, T10_FAMILIES, level.competencies, rules)
    : reviewLevel(level, (lines) => reviewRecipe(level.objective, lines), ORIGINS, rules);
  // the level itself (the cards and "Nesta parte" are by level); the questions record T10-O01 to O28
  return { ...spec, objective: level.id };
});
