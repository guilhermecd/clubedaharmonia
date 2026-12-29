/**
 * From the sheet of a stage (`trail/generated/tN.ts`, made from its YAML) to the levels the engine
 * draws (`rounds.ts`). The sheet says which families, how many and in what order; the stage's code
 * says only how each family is drawn and what the round must keep.
 */
import type { RecipeLine } from '../recipe';
import type { SheetLevel, SheetLine, StageSheet } from '../trail/sheet';
import type { Family, LevelSpec } from './rounds';

/**
 * The families a recipe is drawn with: a list, found by the code of each one, or a table, by the
 * code (`IN01`) or by the origin and the code (`T3-O06/PN`, for a review with the same code twice).
 */
export type FamilySource = readonly Family[] | Readonly<Record<string, Family>>;

const isList = (families: FamilySource): families is readonly Family[] => Array.isArray(families);

function familyOf(line: SheetLine, families: FamilySource): Family {
  const found = isList(families)
    ? families.find((f) => f.id === line.id)
    : (families[`${line.origin}/${line.id}`] ?? families[line.id]);
  if (!found)
    throw new Error(`the sheet asks for ${line.id}${line.origin ? ` of ${line.origin}` : ''}, which has no code`);
  return found;
}

/** A recipe of the sheet with the family that draws each line, in the order of the sheet. */
export function recipeFrom(lines: readonly SheetLine[], families: FamilySource): RecipeLine<Family>[] {
  return lines.map((line) => {
    const family = familyOf(line, families);
    return {
      family,
      id: line.id,
      count: line.count,
      ...(line.origin ? { origin: line.origin } : {}),
      ...(family.yesNo ? { yesNo: true } : {}),
    };
  });
}

/** The recipe of a level, or of each of its variants (A, B, C), as `LevelSpec` keeps them. */
function recipesFrom(
  level: SheetLevel,
  recipe: (lines: readonly SheetLine[], variant?: string) => RecipeLine<Family>[],
): Pick<LevelSpec, 'recipe' | 'variants'> {
  if (!level.variants) return { recipe: recipe(level.recipe) };
  const variants = Object.entries(level.variants).map(([name, lines]) => recipe(lines, name));
  return { recipe: variants[0]!, variants };
}

/** What a level of a stage adds to its sheet: the rules the families alone cannot keep. */
type LevelRules = Pick<LevelSpec, 'prepare' | 'check'>;

/** A level that teaches: its families, and the competencies its objective may evidence. */
export const regularLevel = (
  level: SheetLevel,
  families: FamilySource,
  competencies: readonly string[],
  rules: LevelRules = {},
): LevelSpec => ({
  objective: level.objective,
  objectiveCompetencies: competencies,
  evidencedByAll: [],
  recipe: recipeFrom(level.recipe, families),
  ...rules,
});

/**
 * A review, whose questions keep the competencies of the objective they come from. With variants
 * (D11), one per good round: a round under 8 plays the pending one again, with new questions; never
 * another in its place.
 */
export const reviewLevel = (
  level: SheetLevel,
  recipe: (lines: readonly SheetLine[], variant?: string) => RecipeLine<Family>[],
  originCompetencies: Readonly<Record<string, readonly string[]>>,
  rules: LevelRules = {},
): LevelSpec => ({
  objective: level.objective,
  objectiveCompetencies: [],
  evidencedByAll: [],
  originCompetencies,
  ...recipesFrom(level, recipe),
  ...rules,
});

/** Every family of a stage by its objective of origin and its code (`T5-O05/FV`), as that level draws it. */
export const byOrigin = (
  families: Readonly<Record<string, Readonly<Record<string, Family>>>>,
): Readonly<Record<string, Family>> =>
  Object.fromEntries(
    Object.entries(families).flatMap(([origin, list]) =>
      Object.entries(list).map(([id, family]) => [`${origin}/${id}`, family]),
    ),
  );

/** Every level of a stage, by part, each made by the stage's code from what the sheet says. */
export const levelsFrom = (
  sheet: StageSheet,
  make: (level: SheetLevel) => LevelSpec,
): Readonly<Record<string, readonly LevelSpec[]>> =>
  Object.fromEntries(sheet.parts.map((part) => [part.id, part.levels.map(make)]));

/** The levels of a sheet in one list. */
export const sheetLevels = (sheet: StageSheet): readonly SheetLevel[] => sheet.parts.flatMap((part) => part.levels);

/** The competencies of each objective, when the sheet lists them level by level. */
export const competenciesFrom = (sheet: StageSheet): Readonly<Record<string, readonly string[]>> =>
  Object.fromEntries(sheetLevels(sheet).flatMap((l) => (l.competencies ? [[l.objective, l.competencies]] : [])));

/** The competencies each family may evidence, in the sheets that list them family by family. */
export const familyCompetencies = (sheet: StageSheet): Readonly<Record<string, readonly string[]>> =>
  Object.fromEntries(
    Object.entries(sheet.families).flatMap(([id, family]) => (family.competencies ? [[id, family.competencies]] : [])),
  );

/** The objective of each family, in the sheets that give one to each (T9, T10). */
export const familyObjectives = (sheet: StageSheet): Readonly<Record<string, string>> =>
  Object.fromEntries(
    Object.entries(sheet.families).flatMap(([id, family]) => (family.objective ? [[id, family.objective]] : [])),
  );

/** The competency of each objective, in the sheets that say it family by family. */
export const objectiveDimensions = (sheet: StageSheet): Readonly<Record<string, string>> =>
  Object.fromEntries(
    Object.values(sheet.families).flatMap(({ objective, competencies }) =>
      objective && competencies ? [[objective, competencies[0]!]] : [],
    ),
  );

/** The level of an objective in a sheet: its recipe is there, not in the code. */
export function sheetLevel(sheet: StageSheet, objective: string): SheetLevel {
  const level = sheetLevels(sheet).find((l) => l.objective === objective);
  if (!level) throw new Error(`${sheet.stage} has no objective ${objective} in its sheet`);
  return level;
}

/** Levels written one by one in the code, put in the parts and the order of the sheet. */
export function levelsInParts(
  sheet: StageSheet,
  specs: readonly LevelSpec[],
): Readonly<Record<string, readonly LevelSpec[]>> {
  const levels = new Map(specs.map((spec) => [spec.objective, spec]));
  return levelsFrom(sheet, ({ id, objective }) => {
    const spec = levels.get(objective);
    if (!spec) throw new Error(`${id} (${objective}) has a recipe and no code`);
    return spec;
  });
}
