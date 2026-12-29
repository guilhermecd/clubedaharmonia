/**
 * T5 · Figuras e pausas, version 2.0: the recipe of each of the 19 levels (sheet
 * `docs/trilha/T5-figuras-e-pausas/FICHA.md`, `CONFIGURACAO.yaml` `levels[].recipe` and
 * `details.review`). The families are in `t5-figures.ts`, `t5-proportions.ts`, `t5-fill.ts` and
 * `t5-listen.ts`; the correspondence with the sheet is in the stage's `IMPLEMENTACAO.md`.
 */
import { T5_SHEET } from '../trail/generated/t5';
import { byOrigin, competenciesFrom, levelsFrom, recipeFrom, regularLevel, reviewLevel } from '../v2/from-sheet';
import type { Family } from '../v2/rounds';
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
export const T5_OBJECTIVE_COMPETENCIES = competenciesFrom(T5_SHEET);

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

/** The levels of each part of T5: the objectives without families of their own are the reviews. */
export const T5_V2 = levelsFrom(T5_SHEET, (level) => {
  const families = T5_FAMILIES[level.objective];
  // each family says what its questions evidence (EVIDENCIAS-POR-FAMILIA.md)
  if (families) return regularLevel(level, families, T5_OBJECTIVE_COMPETENCIES[level.objective]!);
  return reviewLevel(level, (lines) => recipeFrom(lines, byOrigin(T5_FAMILIES)), T5_OBJECTIVE_COMPETENCIES);
});
