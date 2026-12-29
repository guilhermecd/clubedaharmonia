/**
 * T6 · Compasso simples, version 2.1: how each family of the 20 levels is drawn (sheet
 * `docs/trilha/T6-compasso-simples/FICHA.md`; the recipes come from its `CONFIGURACAO.yaml`). The
 * families are in `t6-bars.ts`, `t6-formula.ts`, `t6-measure.ts`, `t6-ties.ts` and `t6-listen.ts`;
 * the correspondence with the sheet is in the stage's `IMPLEMENTACAO.md`.
 */
import { CORE_METERS, meterText } from '@clube/theory';
import type { TrailQuestion } from '../keyboard/questions';
import type { RecipeLine } from '../recipe';
import { T6_SHEET } from '../trail/generated/t6';
import type { SheetLine } from '../trail/sheet';
import { levelsFrom, regularLevel, reviewLevel } from '../v2/from-sheet';
import { answerRunAtMost } from '../v2/level-rules';
import type { Family, V2Question } from '../v2/rounds';
import { eachPlaceOnce } from '../recipe';
import { A1, A2, A3, A6, B1, B2, B3, a4, whichDiagram } from './t6-bars';
import { F1, F2, F3, F4, F5, F7, F8, f6, f9 } from './t6-formula';
import { E1, E4, E5, e6, fillFamily, fillGroup, m2, m3, offBy } from './t6-measure';
import { L2, L5, P1, P2, P3, P4, P7, notATie, p6, tiedLength } from './t6-ties';
import { O4, O5, O6, eachTarget, o1, o2 } from './t6-listen';

/**
 * Competencies of each objective, as `OBJETIVOS-DE-APRENDIZAGEM.md` lists them (C14.a–f are
 * dimensions of C14, not new competencies). What a question records is its family's, inside the
 * family's possible ones (`EVIDENCIAS-POR-FAMILIA.md`); reviews keep those of the origin.
 */
export const T6_OBJECTIVE_COMPETENCIES: Readonly<Record<string, readonly string[]>> = {
  identificar_barras_e_contar_compassos: ['C14.a'],
  localizar_acento: ['C04', 'C14.b'],
  interpretar_agrupamento: ['C10', 'C14.b', 'C14.f'],
  interpretar_formula: ['C14.c'],
  relacionar_compasso_e_subdivisao: ['C14.c', 'C14.d', 'C11'],
  generalizar_unidades_compasso_simples: ['C14.c', 'C14.d', 'C14.e'],
  completar_inteiros: ['C13', 'C14.e'],
  completar_meios_tempos: ['C13', 'C14.e'],
  completar_com_pausas: ['C13', 'C14.e'],
  identificar_e_quantificar_erro_de_duracao: ['C11', 'C14.e'],
  organizar_grafia_metrica: ['C14.a', 'C14.d', 'C14.e'],
  somar_e_ouvir_ligadura: ['C11', 'C12'],
  interpretar_ligadura_entre_compassos: ['C11', 'C12', 'C14.a', 'C14.e'],
  determinar_valor_pontuado: ['C11', 'C12'],
  aplicar_ponto_no_compasso: ['C11', 'C13', 'C14.e'],
  distinguir_binario_ternario: ['C10', 'C12', 'C14.f'],
  distinguir_binario_ternario_quaternario: ['C10', 'C12', 'C14.f'],
  reconstruir_ritmo_em_metrica: ['C12', 'C13', 'C14.f'],
};

const METRIC = ['C14.b', 'C14.f'];
const HEARD = ['C14.f'];

/** The families of each objective, by the sheet's code: the reviews take them from here. */
export const T6_FAMILIES: Readonly<Record<string, Readonly<Record<string, Family>>>> = {
  identificar_barras_e_contar_compassos: { B1, B2, B3 },
  localizar_acento: { A1, A2, A3 },
  // each grouping once before any comes twice: the shared balance of the round's 3-option answers
  // could give one family the same grouping again, the same 12 pulses heard (Fase 11.1)
  interpretar_agrupamento: {
    A4: { ...a4(METRIC), positions: eachPlaceOnce(3) },
    A5: whichDiagram('A5', [2, 3, 4], METRIC, METRIC, eachPlaceOnce(3)),
    A6: { ...A6, positions: eachPlaceOnce(3) },
  },
  interpretar_formula: { F1, F2, F3 },
  relacionar_compasso_e_subdivisao: { F4, F5, F6: f6('all') },
  generalizar_unidades_compasso_simples: { F7, F8, F9: f9('all') },
  completar_inteiros: { M1: fillFamily('M1', fillGroup('I')), M2: m2(1), M3: m3(1) },
  completar_meios_tempos: { M1: fillFamily('M1', fillGroup('H')), M2: m2(2), M3: m3(2) },
  completar_com_pausas: { M1: fillFamily('M1', fillGroup('R')), M2: m2(3), M3: m3(3) },
  identificar_e_quantificar_erro_de_duracao: { E1, E2: offBy('E2'), E3: offBy('E3') },
  organizar_grafia_metrica: { E4, E5, E6: e6() },
  somar_e_ouvir_ligadura: { L1: tiedLength('L1'), L2, L3: notATie('L3') },
  interpretar_ligadura_entre_compassos: { L4: tiedLength('L4'), L5, L6: notATie('L6') },
  determinar_valor_pontuado: { P1, P2, P3, P4 },
  aplicar_ponto_no_compasso: { P5: fillFamily('P5', fillGroup('P')), P6: p6(), P7 },
  distinguir_binario_ternario: {
    O1: o1([2, 3], HEARD),
    O2: o2([2, 3], HEARD),
    O3: whichDiagram('O3', [2, 3], HEARD, HEARD, eachTarget(2)),
  },
  distinguir_binario_ternario_quaternario: {
    O1: o1([2, 3, 4], HEARD),
    O2: o2([2, 3, 4], HEARD),
    O3: whichDiagram('O3', [2, 3, 4], HEARD, HEARD, eachTarget(3)),
  },
  reconstruir_ritmo_em_metrica: { O4, O5, O6 },
};

/** The semantic answer of a question: two in a row at most (sheet: "mais de duas consecutivas"). */
const answerRunOk = answerRunAtMost(2);

/**
 * The time signatures a question shows or gives (not those offered as options, nor the one a
 * sound must tell): for "Finais devem conter três fórmulas principais".
 */
export function metersShown(q: TrailQuestion): string[] {
  const out: string[] = [];
  const add = (time: { beats: number; unit: number } | undefined) => time && out.push(`${time.beats}/${time.unit}`);
  if (q.kind === 'meter') {
    if (q.visual?.type === 'meter') add(q.visual.time);
    if (q.visual?.type === 'score') add(q.visual.score.time);
    for (const o of q.options) if (o.kind === 'score') add(o.score.time);
  }
  if (q.kind === 'fill') add(q.time);
  if (q.kind === 'rhythmSequence') add(q.time);
  if (q.kind === 'listen') {
    add(q.meter);
    add(q.score?.time);
    for (const o of q.options) if (o.kind === 'score') add(o.value.time);
  }
  return out;
}

const CORE = CORE_METERS.map(meterText);
/** The final review's rounds have 2/4, 3/4 and 4/4 among what they show (`requireAllThreeMetersInFinal`). */
const allThreeMeters = (questions: readonly V2Question[]) => {
  const shown = new Set(questions.flatMap((q) => metersShown(q.question)));
  return CORE.every((m) => shown.has(m));
};

/** How a review draws a family it does not take as the only level that has it: another subtype or origin. */
interface ReviewDraw {
  readonly origin: string;
  readonly family: Family;
}

const M1_PAUSES: ReviewDraw = { origin: 'completar_com_pausas', family: fillFamily('M1', fillGroup('R')) };

/**
 * The subtypes the reviews ask for (sheet "T6.9 · Revisão"), by variant and family: one draw for the
 * whole line, or one for each of its questions. N1 is the variant without a name: "M1 um R e um
 * I/H" (the I/H one is drawn from H, which holds whole and half beats: decision in IMPLEMENTACAO.md).
 */
const REVIEW_DRAWS: Readonly<Record<string, Readonly<Record<string, readonly ReviewDraw[]>>>> = {
  N1: {
    F6: [{ origin: 'relacionar_compasso_e_subdivisao', family: f6('subdivision') }],
    M1: [M1_PAUSES, { origin: 'completar_meios_tempos', family: fillFamily('M1', fillGroup('H')) }],
  },
  A: {
    M1: [M1_PAUSES],
    O1: [{ origin: 'distinguir_binario_ternario_quaternario', family: o1([2, 4], HEARD) }],
  },
  B: {
    F9: [{ origin: 'generalizar_unidades_compasso_simples', family: f9('words') }],
    M1: [M1_PAUSES],
    E6: [{ origin: 'organizar_grafia_metrica', family: e6([2, 3]) }],
  },
  C: {
    F6: [{ origin: 'relacionar_compasso_e_subdivisao', family: f6('alternate') }],
    M1: [M1_PAUSES],
  },
};

/** The one level that has a family, for the lines of a review that say nothing else. */
function ownDraw(id: string): ReviewDraw {
  const [own, ...others] = Object.entries(T6_FAMILIES).filter(([, families]) => id in families);
  if (!own || others.length > 0) throw new Error(`the review of T6 must say how it draws ${id}`);
  return { origin: own[0], family: own[1][id]! };
}

const reviewRecipe = (lines: readonly SheetLine[], variant = 'N1'): RecipeLine<Family>[] =>
  lines.flatMap(({ id, count }) => {
    const draws = REVIEW_DRAWS[variant]?.[id] ?? [ownDraw(id)];
    return draws.map(({ origin, family }) => ({ family, id, count: count / draws.length, origin }));
  });

/** The levels of each part of T6: the objectives without families of their own are the reviews. */
export const T6_V2 = levelsFrom(T6_SHEET, (level) => {
  const families = T6_FAMILIES[level.objective];
  // each family records what its question evidences (EVIDENCIAS-POR-FAMILIA.md)
  if (families) {
    return regularLevel(level, families, T6_OBJECTIVE_COMPETENCIES[level.objective]!, { check: answerRunOk });
  }
  return reviewLevel(level, reviewRecipe, T6_OBJECTIVE_COMPETENCIES, {
    check: (questions) => answerRunOk(questions) && (!level.variants || allThreeMeters(questions)),
  });
});
