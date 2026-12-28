/**
 * T6 · Compasso simples, version 2.1: the recipe of each of the 20 levels (sheet
 * `docs/trilha/T6-compasso-simples/FICHA.md`, `CONFIGURACAO.yaml` `substages[].recipes`). The
 * families are in `t6-bars.ts`, `t6-formula.ts`, `t6-measure.ts`, `t6-ties.ts` and `t6-listen.ts`;
 * the correspondence with the sheet is in the stage's `IMPLEMENTACAO.md`. `t6-v2.test.ts` reads
 * the YAML and checks that both agree.
 */
import { CORE_METERS, meterText } from '@clube/theory';
import type { TrailQuestion } from '../keyboard/questions';
import { longestRun, rightAnswerKey } from '../keyboard/rounds';
import type { RecipeLine } from '../recipe';
import type { Family, LevelSpec, V2Question } from '../v2/rounds';
import { eachPlaceOnce } from '../recipe';
import { A1, A2, A3, A6, B1, B2, B3, a4, whichDiagram } from './t6-bars';
import { F1, F2, F3, F4, F5, F7, F8, f6, f9 } from './t6-formula';
import { E1, E4, E5, e6, fillFamily, fillGroup, m2, m3, offBy } from './t6-measure';
import { L2, L5, P1, P2, P3, P4, P7, notATie, p6, tiedLength } from './t6-ties';
import { O4, O5, O6, eachTarget, o1, o2 } from './t6-listen';

/** The objectives of T6, by level (`substages[].objectives` of the YAML). */
export const T6_OBJECTIVES = {
  'T6.1': ['identificar_barras_e_contar_compassos'],
  'T6.2': ['localizar_acento', 'interpretar_agrupamento'],
  'T6.3': ['interpretar_formula', 'relacionar_compasso_e_subdivisao', 'generalizar_unidades_compasso_simples'],
  'T6.4': ['completar_inteiros', 'completar_meios_tempos', 'completar_com_pausas'],
  'T6.5': ['identificar_e_quantificar_erro_de_duracao', 'organizar_grafia_metrica'],
  'T6.6': ['somar_e_ouvir_ligadura', 'interpretar_ligadura_entre_compassos'],
  'T6.7': ['determinar_valor_pontuado', 'aplicar_ponto_no_compasso'],
  'T6.8': ['distinguir_binario_ternario', 'distinguir_binario_ternario_quaternario', 'reconstruir_ritmo_em_metrica'],
  'T6.9': ['integrar_compasso', 'transferir_conhecimentos_da_etapa'],
} as const;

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

/** The recipes of the YAML (`substages[].recipes`), by objective, in its order. */
export const T6_RECIPES: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  identificar_barras_e_contar_compassos: { B1: 4, B2: 3, B3: 3 },
  localizar_acento: { A1: 4, A2: 4, A3: 2 },
  interpretar_agrupamento: { A4: 4, A5: 3, A6: 3 },
  interpretar_formula: { F1: 4, F2: 3, F3: 3 },
  relacionar_compasso_e_subdivisao: { F4: 4, F5: 3, F6: 3 },
  generalizar_unidades_compasso_simples: { F7: 4, F8: 3, F9: 3 },
  completar_inteiros: { M1: 4, M2: 3, M3: 3 },
  completar_meios_tempos: { M1: 4, M2: 3, M3: 3 },
  completar_com_pausas: { M1: 4, M2: 3, M3: 3 },
  identificar_e_quantificar_erro_de_duracao: { E1: 4, E2: 3, E3: 3 },
  organizar_grafia_metrica: { E4: 4, E5: 3, E6: 3 },
  somar_e_ouvir_ligadura: { L1: 3, L2: 4, L3: 3 },
  interpretar_ligadura_entre_compassos: { L4: 3, L5: 4, L6: 3 },
  determinar_valor_pontuado: { P1: 2, P2: 2, P3: 2, P4: 4 },
  aplicar_ponto_no_compasso: { P5: 3, P6: 4, P7: 3 },
  distinguir_binario_ternario: { O1: 4, O2: 4, O3: 2 },
  distinguir_binario_ternario_quaternario: { O1: 4, O2: 3, O3: 3 },
  reconstruir_ritmo_em_metrica: { O4: 4, O5: 3, O6: 3 },
};

/** The semantic answer of a question: two in a row at most (sheet: "mais de duas consecutivas"). */
const MAX_SAME_ANSWER = 2;
const answerRunOk = (questions: readonly V2Question[]) =>
  longestRun(questions.map((q) => rightAnswerKey(q.question))) <= MAX_SAME_ANSWER;

/** A regular level: each family records what its question evidences (EVIDENCIAS-POR-FAMILIA.md). */
function regular(objective: string): LevelSpec {
  const families = T6_FAMILIES[objective]!;
  return {
    objective,
    objectiveCompetencies: T6_OBJECTIVE_COMPETENCIES[objective]!,
    evidencedByAll: [],
    recipe: Object.entries(T6_RECIPES[objective]!).map(([id, count]) => ({ family: families[id]!, id, count })),
    check: answerRunOk,
  };
}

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

/** Families that only the reviews draw this way (their recipe asks for a subtype or a subset). */
const REVIEW_ONLY: Readonly<Record<string, Family>> = {
  'F6.subdivision': f6('subdivision'),
  'F6.alternate': f6('alternate'),
  'F9.words': f9('words'),
  'E6.twoThree': e6([2, 3]),
  'O1.contrast': o1([2, 4], HEARD),
  'M1.R': fillFamily('M1', fillGroup('R')),
  'M1.H': fillFamily('M1', fillGroup('H')),
};

/**
 * The sources of the reviews (sheet "T6.9 · Revisão" and YAML `review`): "objective/code" is the
 * family as its level draws it; "objective/code.variant" a review-only subtype. N1: "M1 um R e um
 * I/H" (the I/H one is drawn from H, which holds whole and half beats: decision in IMPLEMENTACAO.md).
 */
export const T6_REVIEW_SOURCES = {
  initial: [
    'identificar_barras_e_contar_compassos/B2',
    'interpretar_agrupamento/A6',
    'generalizar_unidades_compasso_simples/F7',
    'relacionar_compasso_e_subdivisao/F6.subdivision',
    'completar_com_pausas/M1.R',
    'completar_meios_tempos/M1.H',
    'organizar_grafia_metrica/E4',
    'somar_e_ouvir_ligadura/L2',
    'determinar_valor_pontuado/P2',
    'reconstruir_ritmo_em_metrica/O4',
  ],
  A: [
    'identificar_barras_e_contar_compassos/B2',
    'interpretar_agrupamento/A4',
    'generalizar_unidades_compasso_simples/F8',
    'completar_com_pausas/M1.R',
    'organizar_grafia_metrica/E5',
    'interpretar_ligadura_entre_compassos/L4',
    'aplicar_ponto_no_compasso/P5',
    'aplicar_ponto_no_compasso/P5',
    'aplicar_ponto_no_compasso/P6',
    'distinguir_binario_ternario_quaternario/O1.contrast',
  ],
  B: [
    'identificar_barras_e_contar_compassos/B3',
    'interpretar_agrupamento/A6',
    'generalizar_unidades_compasso_simples/F9.words',
    'completar_com_pausas/M1.R',
    'organizar_grafia_metrica/E6.twoThree',
    'interpretar_ligadura_entre_compassos/L5',
    'interpretar_ligadura_entre_compassos/L6',
    'aplicar_ponto_no_compasso/P7',
    'aplicar_ponto_no_compasso/P6',
    'reconstruir_ritmo_em_metrica/O5',
  ],
  C: [
    'identificar_barras_e_contar_compassos/B1',
    'interpretar_agrupamento/A5',
    'relacionar_compasso_e_subdivisao/F4',
    'relacionar_compasso_e_subdivisao/F6.alternate',
    'completar_com_pausas/M1.R',
    'identificar_e_quantificar_erro_de_duracao/E1',
    'interpretar_ligadura_entre_compassos/L4',
    'determinar_valor_pontuado/P3',
    'aplicar_ponto_no_compasso/P6',
    'reconstruir_ritmo_em_metrica/O6',
  ],
} as const;

/** The family code of a source ("M1.R" is M1). */
export const codeOf = (source: string) => source.split('/')[1]!.split('.')[0]!;

function reviewRecipe(sources: readonly string[]): RecipeLine<Family>[] {
  const lines: RecipeLine<Family>[] = [];
  for (const source of sources) {
    const [origin, code] = source.split('/') as [string, string];
    const family = code.includes('.') ? REVIEW_ONLY[code] : T6_FAMILIES[origin]?.[code];
    if (!family) throw new Error(`T6 has no family ${source}`);
    const id = codeOf(source);
    // the same family twice (P5 ×2 in A): one line of 2, so its requests never repeat
    const same = lines.find((l) => l.id === id && l.origin === origin && l.family === family);
    if (same) lines.splice(lines.indexOf(same), 1, { ...same, count: same.count + 1 });
    else lines.push({ family, id, count: 1, origin });
  }
  return lines;
}

const review = (objective: string, sources: readonly string[], final: boolean): LevelSpec => ({
  objective,
  objectiveCompetencies: [],
  evidencedByAll: [],
  originCompetencies: T6_OBJECTIVE_COMPETENCIES,
  recipe: reviewRecipe(sources),
  check: (questions) => answerRunOk(questions) && (!final || allThreeMeters(questions)),
});

/** The variants of the final review, in the order they are played (D11: A, B, C). */
export const T6_FINAL_VARIANTS = ['A', 'B', 'C'] as const;

/** `transferir_conhecimentos_da_etapa`: one variant per good round; a round under 8 plays it again, new. */
const FINAL: LevelSpec = {
  ...review('transferir_conhecimentos_da_etapa', T6_REVIEW_SOURCES.A, true),
  variants: T6_FINAL_VARIANTS.map((v) => reviewRecipe(T6_REVIEW_SOURCES[v])),
};

/** The levels of each part of T6. */
export const T6_V2: Readonly<Record<string, readonly LevelSpec[]>> = {
  'T6.1': T6_OBJECTIVES['T6.1'].map(regular),
  'T6.2': T6_OBJECTIVES['T6.2'].map(regular),
  'T6.3': T6_OBJECTIVES['T6.3'].map(regular),
  'T6.4': T6_OBJECTIVES['T6.4'].map(regular),
  'T6.5': T6_OBJECTIVES['T6.5'].map(regular),
  'T6.6': T6_OBJECTIVES['T6.6'].map(regular),
  'T6.7': T6_OBJECTIVES['T6.7'].map(regular),
  'T6.8': T6_OBJECTIVES['T6.8'].map(regular),
  'T6.9': [review('integrar_compasso', T6_REVIEW_SOURCES.initial, false), FINAL],
};
