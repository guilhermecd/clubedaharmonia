/**
 * Turns the pedagogical configuration of each built stage (`docs/trilha/<stage>/CONFIGURACAO.yaml`)
 * into typed code (`src/trail/generated/tN.ts`), so a recipe is written once, in the YAML.
 *
 * `pnpm sheets` writes the files. `src/trail/generated.test.ts` makes them again in memory and fails
 * when one is out of date (it runs in every lane of the CI that touches the YAML or the code).
 *
 * The approved YAML files keep the layout each one was written in. This reads them by the shape of
 * their data, never by the code of the stage, so a new stage in a known layout needs nothing here.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import type { SheetFamily, SheetLevel, SheetLine, SheetPart, StageSheet } from '../src/trail/sheet';

const TRILHA = fileURLToPath(new URL('../../../docs/trilha/', import.meta.url));
const GENERATED = fileURLToPath(new URL('../src/trail/generated/', import.meta.url));

/** The stages with code (`STAGES`): the others have a sheet that nothing plays yet. */
export const BUILT = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'] as const;

type Data = Record<string, unknown>;
const isData = (value: unknown): value is Data => typeof value === 'object' && value !== null && !Array.isArray(value);
const listOf = (value: unknown): Data[] => (Array.isArray(value) ? value.filter(isData) : []);
const text = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);
/** The first of these names the sheet uses for a value. */
const firstOf = (data: Data, ...names: string[]): unknown => names.map((n) => data[n]).find((v) => v !== undefined);

/** A mistake of the sheet, or a layout this does not know: never guessed. */
function fail(stage: string, message: string): never {
  throw new Error(`${stage}, CONFIGURACAO.yaml: ${message}`);
}

/** The sheet of a stage as the YAML has it. */
export function readYaml(stage: string): Data {
  const folder = readdirSync(TRILHA, { withFileTypes: true }).find(
    (entry) => entry.isDirectory() && entry.name.startsWith(`${stage}-`),
  );
  if (!folder) throw new Error(`${stage} has no folder in docs/trilha`);
  const yaml: unknown = parse(readFileSync(`${TRILHA}${folder.name}/CONFIGURACAO.yaml`, 'utf8'));
  return isData(yaml) ? yaml : fail(stage, 'not a map');
}

// ---- recipes

/** "O05" is `T3-O05`; a full id stays as it is. */
const fullId = (stage: string, id: string) => (/^O\d+$/.test(id) ? `${stage}-${id}` : id);

/** The lines of a recipe, in the order of the sheet (the draw depends on it). */
function linesOf(stage: string, where: string, recipe: unknown, origins: Data = {}): SheetLine[] {
  const line = (id: string, count: unknown, origin: unknown, more: Partial<SheetLine> = {}): SheetLine => {
    if (!Number.isInteger(count) || (count as number) < 1) fail(stage, `${where}: ${id} has no count`);
    const from = text(origin);
    return { id, count: count as number, ...(from ? { origin: fullId(stage, from) } : {}), ...more };
  };
  // T4: [{ id, count, origin }]; T8 and T11, reviews: [{ family, origin }]; T9: ["AC02"]; T5: ["O01/PC"]
  if (Array.isArray(recipe))
    return recipe.map((entry: unknown): SheetLine => {
      if (typeof entry === 'string') {
        const [first, second] = entry.split('/') as [string, string?];
        return second ? line(second, 1, first) : line(first, 1, origins[first]);
      }
      if (!isData(entry)) return fail(stage, `${where}: a line that is not a family`);
      const id = text(firstOf(entry, 'id', 'family')) ?? fail(stage, `${where}: a line without a family`);
      const byScale = entry.origin_by_scale;
      // T8: `scale`; T11: `tonica`
      const scale = firstOf(entry, 'scale', 'tonica');
      return line(id, entry.count ?? 1, firstOf(entry, 'origin', 'origin_level'), {
        ...(isData(byScale) ? { originByScale: byScale as Record<string, string> } : {}),
        ...(text(scale) && !byScale ? { scale: text(scale)! } : {}),
      });
    });
  if (!isData(recipe)) return fail(stage, `${where}: no recipe`);
  // { IN01: 4 }; T3, reviews: { "O01.LS": 1 }
  return Object.entries(recipe).map(([key, count]) => {
    const [, origin, id] = /^(O\d+)\.(.+)$/.exec(key) ?? [];
    return id ? line(id, count, origin) : line(key, count, origins[key]);
  });
}

/** True for a recipe in variants: { A: …, B: … }. */
const isVariants = (value: unknown): value is Data =>
  isData(value) && Object.keys(value).length > 0 && Object.keys(value).every((k) => /^[A-Z]$/.test(k));

// ---- levels

/** A level before its recipe is read: where it is and what the sheet says of it. */
interface RawLevel {
  readonly part: string;
  readonly level: number;
  readonly data: Data;
}

/** The levels of a sheet, part by part, whatever the list they are in. */
function rawLevels(stage: string, yaml: Data, parts: readonly Data[]): RawLevel[] {
  const inOrder = [yaml.levels, yaml.objectives].find((list) => listOf(list).length > 0);
  if (inOrder)
    return listOf(inOrder).map((data) => {
      // T8 to T10: `T10.1.N1`; T3 to T5: the part and the number of the level
      const [, part, level] = /^(T\d+\.\d+)\.N(\d+)$/.exec(text(data.id) ?? '') ?? [];
      if (part) return { part, level: Number(level), data };
      return { part: text(data.part) ?? fail(stage, 'a level without a part'), level: Number(data.level), data };
    });
  return parts.flatMap((part) => {
    const id = text(part.id)!;
    // T6 and T7: the recipes in a list beside the objectives
    if (Array.isArray(part.recipes))
      return part.recipes.map((recipe: unknown, i): RawLevel => {
        const objective: unknown = (part.objectives as unknown[])[i];
        return {
          part: id,
          level: i + 1,
          data: { recipe, objectiveId: isData(objective) ? objective.id : objective },
        };
      });
    // T1, T2, T11, T12: the levels inside each part
    const inside = ['objectives', 'levelSpecs', 'levels'].map((k) => listOf(part[k])).find((l) => l.length > 0);
    return (inside ?? []).map((data, i) => ({ part: id, level: Number(data.level ?? i + 1), data }));
  });
}

/** The competencies written in a sheet ("C08; C02/C06 conforme item"); none for a review. */
function competenciesOf(data: Data, yaml: Data): string[] | undefined {
  const said = firstOf(data, 'competencies', 'competency', 'competence', 'dimension', 'dimensao');
  // T12: a letter alone, of the one competency the sheet declares ("g" of C24)
  const own = isData(yaml.competencia_proposta) ? text(yaml.competencia_proposta.id) : undefined;
  if (own && /^[a-z]$/.test(text(data.dimension) ?? '')) return [`${own}.${text(data.dimension)!}`];
  const all = Array.isArray(said) ? said.join(';') : text(said);
  // "C20.a–f": a range is a review's, and its questions keep the ones of their origins
  if (!all || all.includes('–')) return undefined;
  const codes = all.match(/\bC\d+(?:\.[a-z])?\b/g);
  return codes ? [...codes] : undefined;
}

/** The recipes of the reviews, when the sheet keeps them apart from the levels, by variant (N1, A…). */
function reviewsOf(yaml: Data): Record<string, { recipe: unknown; origins: Data }> {
  const out: Record<string, { recipe: unknown; origins: Data }> = {};
  // T10: a list of forms
  for (const form of listOf(yaml.reviewForms))
    out[String(form.id)] = { recipe: form.recipe, origins: isData(form.origins) ? form.origins : {} };
  // T8: the families of each variant
  if (isData(yaml.review)) for (const [k, v] of Object.entries(yaml.review)) out[k] = { recipe: v, origins: {} };
  // T7, T12: only the origins ({ A: { D1: "T7.1.N1" } }); T11: the families with them, as T8
  if (isData(yaml.reviewOrigins))
    for (const [k, v] of Object.entries(yaml.reviewOrigins))
      out[k] = isData(v) ? { recipe: undefined, origins: v } : { recipe: v, origins: {} };
  return out;
}

function levelOf(stage: string, yaml: Data, raw: RawLevel): SheetLevel {
  const { part, level, data } = raw;
  const id = `${part}.N${level}`;
  const reviews = reviewsOf(yaml);
  const details = isData(yaml.details) && isData(yaml.details.review) ? yaml.details.review : {};
  const said =
    text(firstOf(data, 'objectiveId')) ??
    [data.objective, data.id].map(text).find((o) => /^(T\d+-)?O\d+$/.test(o ?? ''));
  const objective = said ? fullId(stage, said) : id;
  const competencies = competenciesOf(data, yaml);
  const base = { id, objective, ...(competencies ? { competencies } : {}) };

  // the objective each line recovers, beside the recipe (T1, T2) or for the whole sheet (T9, CC01)
  const cc01 = isData(yaml.CC01_aprovada) ? yaml.CC01_aprovada : {};
  const recovered = isData(cc01.receitas) && id in cc01.receitas ? cc01.origem_recuperacao : undefined;
  const beside = firstOf(data, 'recoverySourceObjectives', 'familyOriginOverrides') ?? recovered;
  const origins = isData(beside) ? beside : {};

  const variant = (name: string, own: unknown): SheetLine[] => {
    const apart = reviews[name];
    const from = { ...origins, ...apart?.origins };
    // T12: only the origin of each family, one question of each
    const recipe = own ?? apart?.recipe ?? Object.fromEntries(Object.keys(from).map((family) => [family, 1]));
    return linesOf(stage, `${id} ${name}`, recipe, from);
  };
  const inVariants = (names: readonly string[], recipes: Data = {}): SheetLevel => {
    const variants = Object.fromEntries(names.map((name) => [name, variant(name, recipes[name])]));
    return { ...base, recipe: variants[names[0]!]!, variants };
  };

  // T5: the sources of a review ("O01/PC"), alone or by variant
  const source = isData(details[objective.split('-')[1]!]) ? (details[objective.split('-')[1]!] as Data) : undefined;
  if (source && isData(source.variants))
    return inVariants(
      Object.keys(source.variants),
      Object.fromEntries(Object.entries(source.variants).map(([k, v]) => [k, (v as Data).sources])),
    );
  if (source) return { ...base, recipe: linesOf(stage, id, source.sources) };
  // T10: the forms a review plays
  if (Array.isArray(data.reviewForms)) {
    const forms = data.reviewForms.map(String);
    return forms.length > 1 ? inVariants(forms) : { ...base, recipe: variant(forms[0]!, undefined) };
  }
  const recipes = firstOf(data, 'recipe', 'variantes', 'variants');
  if (isVariants(recipes)) return inVariants(Object.keys(recipes), recipes);
  // T7: the review's first level has its origins apart, as its variants
  const first = `N${level}`;
  if (recipes !== undefined) {
    const own = reviews[first]?.origins;
    const isReview = own !== undefined && isData(recipes) && Object.keys(recipes).join() === Object.keys(own).join();
    return { ...base, recipe: isReview ? variant(first, recipes) : linesOf(stage, id, recipes, origins) };
  }
  // T8: the last level, its variants apart
  const names = Object.keys(reviews);
  return names.length > 0 ? inVariants(names) : fail(stage, `${id} has no recipe`);
}

// ---- the whole sheet

/** What the sheet says of each family; in T4, the lines of the recipes say it. */
function familiesOf(stage: string, yaml: Data, levels: readonly RawLevel[]): Record<string, SheetFamily> {
  const families = firstOf(yaml, 'questionTypes', 'familyContracts', 'families');
  const pairs = isData(families)
    ? Object.entries(families)
    : [...listOf(families), ...levels.flatMap((l) => listOf(l.data.recipe))].map((f) => [text(f.id)!, f] as const);
  return Object.fromEntries(
    pairs.map(([id, data]) => {
      const f = data as Data;
      const competencies = competenciesOf(f, yaml);
      const objective = text(firstOf(f, 'originObjective', 'objetivo', 'objective'));
      return [
        id,
        {
          // T3 calls Ponha na pauta by a name of its own ("gameIdsNote": not a contract of the code)
          game: String(f.game).replace('staff-placement', 'place') as SheetFamily['game'],
          ...(objective ? { objective: fullId(stage, objective) } : {}),
          ...(competencies ? { competencies } : {}),
        },
      ];
    }),
  );
}

/** Good rounds of the last level of the part that closes the stage (3 in every sheet: D11). */
function closingRounds(yaml: Data, part: Data, levels: readonly RawLevel[]): number | undefined {
  const own = Number(firstOf(part, 'finalRoundsToPass'));
  if (own) return own;
  // the rounds of the whole part, or the ones of its last level
  const whole = Number(firstOf(part, 'minimumRounds', 'roundsD11'));
  const last = levels.at(-1)?.data ?? {};
  const names = ['rodadas_boas_d11', 'good_rounds_D11', 'D11Rounds', 'legacyGoodRounds', 'roundsD11'];
  const variants = Object.keys(reviewsOf(yaml)).filter((k) => /^[A-Z]$/.test(k)).length;
  const rounds = whole ? whole - (levels.length - 1) : Number(firstOf(last, ...names) ?? (last.recipe ? 0 : variants));
  return rounds > 2 ? rounds : undefined;
}

/** The sheet of a stage as the code reads it. */
export function sheetOf(stage: string, yaml: Data = readYaml(stage)): StageSheet {
  const parts = [yaml.substages, yaml.parts].map(listOf).find((list) => list.length > 0);
  if (!parts) return fail(stage, 'no parts');
  const levels = rawLevels(stage, yaml, parts);
  const sheet = {
    stage: text(yaml.stage) ?? stage,
    parts: parts.map((part) => {
      const own = levels.filter((l) => l.part === part.id).sort((a, b) => a.level - b.level);
      if (own.length === 0) fail(stage, `${String(part.id)} has no level`);
      if (typeof part.levels === 'number' && part.levels !== own.length)
        fail(stage, `${String(part.id)} says ${part.levels} levels and has ${own.length}`);
      const final = closingRounds(yaml, part, own);
      return {
        id: text(part.id)!,
        ...(part.game ? { game: part.game } : {}),
        ...(Array.isArray(part.extraGames) && part.extraGames.length > 0 ? { extraGames: part.extraGames } : {}),
        ...(final ? { finalRoundsToPass: final } : {}),
        levels: own.map((raw) => levelOf(stage, yaml, raw)),
      } as unknown as SheetPart;
    }),
    families: familiesOf(stage, yaml, levels),
  } as StageSheet;
  check(sheet);
  return sheet;
}

/** The rules every sheet keeps, whatever its layout: 10 questions a round, only declared families. */
function check(sheet: StageSheet): void {
  for (const { levels } of sheet.parts)
    for (const { id, recipe, variants } of levels)
      for (const lines of [recipe, ...Object.values(variants ?? {})]) {
        const total = lines.reduce((sum, l) => sum + l.count, 0);
        if (total !== 10) fail(sheet.stage, `${id} has ${total} questions, not 10`);
        const unknown = lines.find((l) => !sheet.families[l.id]);
        if (unknown) fail(sheet.stage, `${id} asks for ${unknown.id}, which is not a family of the sheet`);
      }
}

// ---- the generated code

/** A value as code, one level, part or line of a recipe at a time, so a changed count is a changed line. */
function code(value: unknown, indent = ''): string {
  const inner = `${indent}  `;
  const flat = JSON.stringify(value, null, 1).replace(/\n\s*/g, ' ');
  if (flat.length + indent.length <= 100 || !(isData(value) || Array.isArray(value))) return flat;
  if (Array.isArray(value)) return `[\n${value.map((v) => `${inner}${code(v, inner)},\n`).join('')}${indent}]`;
  const fields = Object.entries(value).map(([k, v]) => `${inner}${JSON.stringify(k)}: ${code(v, inner)},\n`);
  return `{\n${fields.join('')}${indent}}`;
}

export const fileOf = (stage: string) => `${GENERATED}${stage.toLowerCase()}.ts`;

export function generate(stage: string): string {
  return `// Made by \`pnpm sheets\` from docs/trilha/${stage}-*/CONFIGURACAO.yaml. Do not edit: change the YAML.
import type { StageSheet } from '../sheet';

export const ${stage}_SHEET = ${code(sheetOf(stage))} as const satisfies StageSheet;
`;
}

if (import.meta.main) {
  mkdirSync(GENERATED, { recursive: true });
  for (const stage of BUILT) writeFileSync(fileOf(stage), generate(stage));
  console.warn(`${BUILT.length} sheets in ${GENERATED}`);
}
