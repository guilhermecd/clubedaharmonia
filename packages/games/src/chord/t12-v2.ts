/**
 * T12 · Tríades e cifras, v2.1 (specification of 29/12/2026; implementation authorized on 30/12/2026):
 * how each family of the 25 levels is drawn (sheet `docs/trilha/T12-triades-e-cifras/FICHA.md`; the
 * recipes, the objectives and the review forms come from its `CONFIGURACAO.yaml`). The families are
 * in `t12-basics.ts`, `t12-qualities.ts`, `t12-forms.ts`, `t12-inversions.ts`, `t12-listen.ts` and
 * `t12-music.ts`; the examples solved on the cards, which never come as questions, in `t12-cards.ts`.
 *
 * Evidence (`EVIDENCIAS-POR-FAMILIA.md`): one objective per level (T12-O01 to O25), and the competency
 * is the dimension of the family (C24.a–j, one competency). The review records its own objective
 * (O24) with the level of origin of each family and its dimension: it gives no credit of its own.
 */
import type { RecipeLine } from '../recipe';
import { T12_SHEET } from '../trail/generated/t12';
import type { SheetLevel, SheetLine } from '../trail/sheet';
import { levelsFrom, regularLevel, reviewLevel, sheetLevels } from '../v2/from-sheet';
import { answerRunAtMost, recordedAs } from '../v2/level-rules';
import type { Family, LevelSpec, Modality } from '../v2/rounds';
import { TR01, TR02, TR03, TR04, TR05, TR06, TR07, TR08, TR09, TR10, TR11, TR12 } from './t12-basics';
import { poolOf, T12_SOLVED_SYMBOLS } from './t12-cards';
import { TR37, TR38, TR39, TR40, TR41, TR42, TR43, TR44, TR45, TR70, TR71, TR72, TR73 } from './t12-forms';
import { TR46, TR47, TR48, TR49, TR50, TR51, TR52, TR53, TR54 } from './t12-inversions';
import { type OctaveRule, TR55, TR56, TR57, TR58, TR59, TR60, TR61, TR62, TR63 } from './t12-listen';
import { TR64, TR65, TR66, TR67, TR68, TR69 } from './t12-music';
import {
  chordOnKeys,
  intervalsOf,
  notesOfTriad,
  spellTriad,
  symbolOfNotes,
  TR15,
  TR18,
  TR19,
  TR20,
  TR25,
  TR31,
} from './t12-qualities';
import type { Pool } from './triads';

/** The card of T12.9.N1 plays the four qualities of Ré4: not asked in that register. */
const NOT_RE4: OctaveRule = ({ root }, octave) => !(root.letter === 'D' && octave === 4);

/** How each family is drawn at a level: with the triads and the symbols its card did not solve. */
const FAMILIES: Readonly<Record<string, (pool: Pool, level: string) => Family>> = {
  TR01,
  TR02,
  TR03: () => TR03,
  TR04,
  TR05,
  TR06,
  TR07: () => TR07,
  TR08: () => TR08,
  TR09: () => TR09,
  TR10: (_, level) => TR10(level !== 'T12.2.N2'),
  TR11: () => TR11,
  TR12: () => TR12,
  TR13: intervalsOf('TR13', ['major', 'major', 'minor', 'minor']),
  TR14: notesOfTriad('TR14', 'major', (root) => root.accidental === 0),
  TR15,
  TR16: chordOnKeys('TR16', 'major'),
  TR17: symbolOfNotes('TR17', 'major', []),
  TR18,
  TR19,
  TR20,
  TR21: intervalsOf('TR21', ['minor', 'minor', 'major']),
  TR22: spellTriad('TR22', 'minor'),
  TR23: symbolOfNotes('TR23', 'minor', ['major']),
  TR24: chordOnKeys('TR24', 'minor'),
  TR25,
  TR26: intervalsOf('TR26', ['dim', 'dim', 'minor']),
  TR27: notesOfTriad('TR27', 'dim'),
  TR28: spellTriad('TR28', 'dim'),
  TR29: symbolOfNotes('TR29', 'dim', ['major', 'minor']),
  TR30: chordOnKeys('TR30', 'dim'),
  TR31,
  TR32: intervalsOf('TR32', ['aug', 'aug', 'major']),
  TR33: notesOfTriad('TR33', 'aug'),
  TR34: spellTriad('TR34', 'aug'),
  TR35: symbolOfNotes('TR35', 'aug', ['major', 'minor']),
  TR36: chordOnKeys('TR36', 'aug'),
  // the card of T12.7.N1 solves the four triads of Mi by their names: there, only on the staff
  TR37: (pool, level) => TR37(pool, (t) => level !== 'T12.7.N1' || t.root.letter !== 'E' || t.root.accidental !== 0),
  TR38: (pool) => TR38(pool.filter((t) => t.root.letter !== 'E' || t.root.accidental !== 0)),
  TR39,
  TR40,
  TR41,
  TR42,
  TR43,
  TR44,
  TR45,
  TR46,
  TR47,
  TR48,
  TR49,
  TR50,
  TR51,
  TR52,
  TR53,
  TR54,
  TR55: (pool, level) => TR55(pool, level === 'T12.9.N1' ? NOT_RE4 : undefined),
  TR56: (pool, level) => TR56(pool, level === 'T12.9.N1' ? NOT_RE4 : undefined),
  TR57: (pool, level) => TR57(pool, level === 'T12.9.N1' ? NOT_RE4 : undefined),
  TR58,
  TR59,
  TR60,
  TR61,
  TR62,
  TR63,
  TR64: () => TR64,
  TR65: () => TR65,
  TR66: () => TR66,
  TR67,
  TR68,
  TR69,
  TR70: (pool, level) => TR70(pool, T12_SOLVED_SYMBOLS[level] ?? []),
  TR71: (pool, level) => TR71(pool, T12_SOLVED_SYMBOLS[level] ?? []),
  TR72: (pool, level) => TR72(pool, T12_SOLVED_SYMBOLS[level] ?? []),
  TR73: (pool, level) => TR73(pool, T12_SOLVED_SYMBOLS[level] ?? []),
};

const sheetFamily = (id: string) => T12_SHEET.families[id as keyof typeof T12_SHEET.families];

/** The dimension of C24 of a family. */
export const t12Dimension = (id: string): string => sheetFamily(id).competencies[0];

/** How a family is answered: by ear, by making something, or by reading. */
export const t12Modality = (id: string): Modality => {
  // TR58: a chord heard and built on the keys: the sheet records it by ear
  if (sheetFamily(id).game === 'listen' || id === 'TR58') return 'auditory';
  return ['sequence', 'find', 'place'].includes(sheetFamily(id).game) ? 'constructive' : 'visual';
};

/** A family as a level draws it and as it is recorded. */
function familyAt(id: string, level: string): Family {
  const make = FAMILIES[id];
  if (!make) throw new Error(`T12: ${id} has no code`);
  return recordedAs(make(poolOf(level), level), { central: t12Dimension(id), modality: t12Modality(id) });
}

/** The dimensions each regular level may evidence. */
export const T12_LEVEL_DIMENSIONS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  sheetLevels(T12_SHEET).map((level) => [level.id, [...new Set(level.recipe.map((line) => t12Dimension(line.id)))]]),
);

/** The review draws with what its own card leaves; each question keeps the level it comes from. */
const reviewRecipe = (level: SheetLevel, lines: readonly SheetLine[]): RecipeLine<Family>[] =>
  lines.map(({ id, count, origin }) => {
    if (!origin) throw new Error(`T12 review: ${id} has no origin`);
    return { family: { ...familyAt(id, level.id), originOf: () => origin }, id, count };
  });

/** The same answer three times in a row at most. */
const rules = { check: answerRunAtMost(3) };

/** The levels of each part of T12: the one with variants is the review. */
export const T12_V2 = levelsFrom(T12_SHEET, (level): LevelSpec => {
  const spec = level.variants
    ? reviewLevel(level, (lines) => reviewRecipe(level, lines), T12_LEVEL_DIMENSIONS, rules)
    : regularLevel(
        level,
        level.recipe.map((line) => familyAt(line.id, level.id)),
        T12_LEVEL_DIMENSIONS[level.id]!,
        rules,
      );
  const objectiveOf = () => level.objective;
  const recorded = (recipe: readonly RecipeLine<Family>[]) =>
    recipe.map((line) => ({ ...line, family: { ...line.family, objectiveOf } }));
  // the level itself (the cards and "Nesta parte" are by level); the questions record T12-O01 to O25
  return {
    ...spec,
    objective: level.id,
    recipe: recorded(spec.recipe),
    ...(spec.variants ? { variants: spec.variants.map(recorded) } : {}),
  };
});
