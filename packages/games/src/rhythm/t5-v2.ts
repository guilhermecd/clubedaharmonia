/**
 * T5 · Figuras e pausas, version 2.0: the recipe of each of the 19 levels (sheet
 * `docs/trilha/T5-figuras-e-pausas/FICHA.md`, `CONFIGURACAO.yaml` `levels[].recipe` and
 * `details.review`). The families are in `t5-figures.ts`, `t5-proportions.ts`, `t5-fill.ts` and
 * `t5-listen.ts`; the correspondence with the sheet is in the stage's `IMPLEMENTACAO.md`.
 */
import type { RecipeLine } from '../recipe';
import type { Family, LevelSpec } from '../v2/rounds';
import { FIVE, FOUR } from './t5-common';
import { O12_FILL, O13_FILL, O14_FILL, fill, gap, sum } from './t5-fill';
import {
  FB,
  FE,
  FG,
  FN_FIVE,
  FN_FOUR,
  HD,
  HE,
  HL,
  NF,
  PC,
  PI,
  PR,
  REG,
  VALUES_O05,
  VALUES_O06,
  VE,
  fv,
  vc,
  vf,
} from './t5-figures';
import { O15_BANK, O16_BANK, O16_DISTRACTORS, O17_BANK, RS, ai, al, as, la } from './t5-listen';
import { NR, O08_BOARDS, O09_BOARDS, RC, RE, RN, RV, dm, ep, eq, gc, rp } from './t5-proportions';

/** Competencies of each objective, as the sheet lists them (reviews: those of the origin). */
export const T5_OBJECTIVE_COMPETENCIES: Readonly<Record<string, readonly string[]>> = {
  'T5-O01': ['C10', 'C03'],
  'T5-O02': ['C11'],
  'T5-O03': ['C11'],
  'T5-O04': ['C11'],
  'T5-O05': ['C11'],
  'T5-O06': ['C11'],
  'T5-O07': ['C11'],
  'T5-O08': ['C11'],
  'T5-O09': ['C11'],
  'T5-O10': ['C11'],
  'T5-O11': ['C11'],
  'T5-O12': ['C13', 'C11'],
  'T5-O13': ['C13', 'C11'],
  'T5-O14': ['C13', 'C11'],
  'T5-O15': ['C12', 'C03', 'C10', 'C11'],
  'T5-O16': ['C12', 'C03', 'C10', 'C11'],
  'T5-O17': ['C12', 'C13', 'C10', 'C11'],
};

const O15 = T5_OBJECTIVE_COMPETENCIES['T5-O15']!;
/** O17: AL and LA show listening and reading; only RS builds (C13). */
const O17_READ = ['C12', 'C10', 'C11'];

/** The families of each objective, by the sheet's code: the reviews take them from here. */
export const T5_FAMILIES: Readonly<Record<string, Readonly<Record<string, Family>>>> = {
  'T5-O01': { PC, PI, PR, REG },
  'T5-O02': { FN: FN_FOUR, NF, FB },
  'T5-O03': { FN: FN_FIVE, FG, FE },
  'T5-O04': { HD, HL, HE },
  'T5-O05': { FV: fv(VALUES_O05, 3), VF: vf(VALUES_O05, 3), VC: vc(VALUES_O05) },
  'T5-O06': { FV: fv(VALUES_O06, 4), VF: vf(VALUES_O06, 4), VC: vc(VALUES_O06) },
  'T5-O07': { FV: fv(FIVE, 4), VF: vf(FIVE, 4), VC: vc(FIVE), VE },
  'T5-O08': { EQ: eq(FOUR, [2, 4, 8]), DM: dm(FOUR, 4), GC: gc(FOUR), EP: ep(O08_BOARDS) },
  'T5-O09': { EQ: eq(FIVE, [2, 4, 8, 16]), DM: dm(FIVE, 4), GC: gc(FIVE), EP: ep(O09_BOARDS) },
  'T5-O10': { RP: rp(FOUR, [true, true, false]), RN, NR },
  'T5-O11': { RP: rp(FIVE, [true, true, false, false]), RV, RC, RE },
  'T5-O12': { FILL: fill(O12_FILL), SUM: sum(O12_FILL), GAP: gap(O12_FILL) },
  'T5-O13': { FILL: fill(O13_FILL), SUM: sum(O13_FILL), GAP: gap(O13_FILL) },
  'T5-O14': { FILL: fill(O14_FILL), SUM: sum(O14_FILL), GAP: gap(O14_FILL) },
  'T5-O15': { AI: ai(VALUES_O05, O15), AS: as(VALUES_O05, O15), AL: al(O15_BANK, O15_BANK, 2, O15) },
  'T5-O16': {
    AI: ai(FOUR, O15),
    AL: al(O16_BANK, O16_DISTRACTORS, 3, O15),
    LA: la(O16_BANK, O16_DISTRACTORS, O15),
  },
  'T5-O17': { AL: al(O17_BANK, O17_BANK, 3, O17_READ), LA: la(O17_BANK, O17_BANK, O17_READ), RS },
};

/** The recipes of the YAML (`levels[].recipe`), in its order. */
export const T5_RECIPES: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  'T5-O01': { PC: 4, PI: 2, PR: 2, REG: 2 },
  'T5-O02': { FN: 4, NF: 4, FB: 2 },
  'T5-O03': { FN: 4, FG: 3, FE: 3 },
  'T5-O04': { HD: 4, HL: 3, HE: 3 },
  'T5-O05': { FV: 4, VF: 3, VC: 3 },
  'T5-O06': { FV: 4, VF: 3, VC: 3 },
  'T5-O07': { FV: 4, VF: 2, VC: 2, VE: 2 },
  'T5-O08': { EQ: 3, DM: 3, GC: 2, EP: 2 },
  'T5-O09': { EQ: 3, DM: 2, GC: 2, EP: 3 },
  'T5-O10': { RP: 3, RN: 4, NR: 3 },
  'T5-O11': { RP: 4, RV: 3, RC: 1, RE: 2 },
  'T5-O12': { FILL: 4, SUM: 3, GAP: 3 },
  'T5-O13': { FILL: 4, SUM: 3, GAP: 3 },
  'T5-O14': { FILL: 4, SUM: 3, GAP: 3 },
  'T5-O15': { AI: 4, AS: 3, AL: 3 },
  'T5-O16': { AI: 3, AL: 4, LA: 3 },
  'T5-O17': { AL: 4, LA: 3, RS: 3 },
};

/** A regular level: each family says what its questions evidence (EVIDENCIAS-POR-FAMILIA.md). */
function regular(objective: string): LevelSpec {
  const families = T5_FAMILIES[objective]!;
  return {
    objective,
    objectiveCompetencies: T5_OBJECTIVE_COMPETENCIES[objective]!,
    evidencedByAll: [],
    recipe: Object.entries(T5_RECIPES[objective]!).map(([id, count]) => ({ family: families[id]!, id, count })),
  };
}

/** The sources of the reviews (YAML `details.review`): "O05/FV" is FV as drawn in T5-O05. */
export const T5_REVIEW_SOURCES = {
  O18: ['O01/PC', 'O02/FN', 'O04/HD', 'O05/FV', 'O06/FV', 'O08/EQ', 'O10/RP', 'O12/FILL', 'O15/AL', 'O16/LA'],
  A: ['O01/PR', 'O03/FG', 'O04/HL', 'O07/FV', 'O09/EQ', 'O11/RV', 'O13/FILL', 'O14/FILL', 'O16/AL', 'O17/RS'],
  B: ['O01/REG', 'O02/NF', 'O04/HE', 'O07/VE', 'O08/DM', 'O11/RP', 'O13/SUM', 'O14/FILL', 'O16/LA', 'O17/RS'],
  C: ['O01/PI', 'O03/FN', 'O04/HD', 'O06/VC', 'O09/EP', 'O11/RE', 'O13/GAP', 'O14/FILL', 'O15/AS', 'O17/RS'],
} as const;

function reviewRecipe(sources: readonly string[]): RecipeLine<Family>[] {
  return sources.map((source) => {
    const [objective, id] = source.split('/') as [string, string];
    const origin = `T5-${objective}`;
    const family = T5_FAMILIES[origin]?.[id];
    if (!family) throw new Error(`T5 has no family ${source}`);
    return { family, id, count: 1, origin };
  });
}

const review = (objective: string, sources: readonly string[]): LevelSpec => ({
  objective,
  objectiveCompetencies: [],
  evidencedByAll: [],
  originCompetencies: T5_OBJECTIVE_COMPETENCIES,
  recipe: reviewRecipe(sources),
});

/** The variants of T5-O19, in the order they are played (D11: A, B, C; the hybrid pilot: A, B). */
export const T5_O19_VARIANTS = ['A', 'B', 'C'] as const;

/**
 * T5-O19: one variant per good round. A round under 8 plays the pending variant again, with new
 * questions; never another variant in its place.
 */
const O19: LevelSpec = {
  ...review('T5-O19', T5_REVIEW_SOURCES.A),
  variants: T5_O19_VARIANTS.map((v) => reviewRecipe(T5_REVIEW_SOURCES[v])),
};

/** The levels of each part of T5. */
export const T5_V2: Readonly<Record<string, readonly LevelSpec[]>> = {
  'T5.1': [regular('T5-O01')],
  'T5.2': ['T5-O02', 'T5-O03', 'T5-O04'].map(regular),
  'T5.3': ['T5-O05', 'T5-O06', 'T5-O07'].map(regular),
  'T5.4': ['T5-O08', 'T5-O09'].map(regular),
  'T5.5': ['T5-O10', 'T5-O11'].map(regular),
  'T5.6': ['T5-O12', 'T5-O13', 'T5-O14'].map(regular),
  'T5.7': ['T5-O15', 'T5-O16', 'T5-O17'].map(regular),
  'T5.8': [review('T5-O18', T5_REVIEW_SOURCES.O18), O19],
};
