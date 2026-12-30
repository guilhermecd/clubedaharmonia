import type { StageId } from './types';

/**
 * An official objective id from the stage sheets: `T3-O05` up to T5; T6 names them in words
 * (`identificar_barras_e_contar_compassos`); T7 by part and level (`T7.5.N3`).
 */
export type ObjectiveId =
  `${StageId}-O${string}` | `${Lowercase<string>}_${Lowercase<string>}` | `${StageId}.${number}.N${number}`;

/** `T1-O02` … `T1-O10`. */
function span(stage: StageId, from: number, to: number): ObjectiveId[] {
  return Array.from({ length: to - from + 1 }, (_, i) => `${stage}-O${String(from + i).padStart(2, '0')}` as const);
}
const one = (stage: StageId, ...numbers: number[]): ObjectiveId[] => numbers.flatMap((n) => span(stage, n, n));

/**
 * The goals the student sees on the trail ("Nesta etapa você vai treinar"), by translation key, with
 * the official objectives each text sums up. The texts live in `packages/i18n` (`trail.goals`); the
 * objectives are declared in each stage's `docs/trilha/<stage>/CONFIGURACAO.yaml` (and described in
 * its sheet). `goals.test.ts` checks that every built stage has 2 to 4 items, every playable part its
 * sentence, and that every id here exists in the CONFIGURACAO.yaml of its stage.
 * The ids never reach the screen.
 */
export const GOAL_SOURCES = {
  'trail.goals.stages.T1.1': one('T1', 1),
  'trail.goals.stages.T1.2': span('T1', 2, 10),
  'trail.goals.stages.T1.3': span('T1', 11, 16),
  'trail.goals.stages.T1.4': span('T1', 17, 22),
  'trail.goals.parts.T1.1': one('T1', 1),
  'trail.goals.parts.T1.2': span('T1', 2, 6),
  'trail.goals.parts.T1.3': span('T1', 7, 10),
  'trail.goals.parts.T1.4': span('T1', 11, 13),
  'trail.goals.parts.T1.5': span('T1', 14, 16),
  'trail.goals.parts.T1.6': span('T1', 17, 19),
  'trail.goals.parts.T1.7': span('T1', 20, 22),

  'trail.goals.stages.T2.1': [...span('T2', 1, 5), ...one('T2', 12, 13)],
  'trail.goals.stages.T2.2': span('T2', 6, 8),
  'trail.goals.stages.T2.3': span('T2', 9, 11),
  'trail.goals.stages.T2.4': span('T2', 14, 16),
  'trail.goals.parts.T2.1': one('T2', 1),
  'trail.goals.parts.T2.2': one('T2', 2),
  'trail.goals.parts.T2.3': span('T2', 3, 5),
  'trail.goals.parts.T2.4': span('T2', 6, 8),
  'trail.goals.parts.T2.5': span('T2', 9, 11),
  'trail.goals.parts.T2.6': one('T2', 12, 13),
  'trail.goals.parts.T2.7': span('T2', 14, 16),
  'trail.goals.parts.T2.8': one('T2', 17, 18),

  'trail.goals.stages.T3.1': span('T3', 1, 4),
  'trail.goals.stages.T3.2': span('T3', 5, 9),
  'trail.goals.stages.T3.3': span('T3', 10, 12),
  'trail.goals.stages.T3.4': one('T3', 13, 14),
  'trail.goals.parts.T3.1': one('T3', 1, 2),
  'trail.goals.parts.T3.2': one('T3', 3, 4),
  'trail.goals.parts.T3.3': one('T3', 5),
  'trail.goals.parts.T3.4': one('T3', 6, 7),
  'trail.goals.parts.T3.5': one('T3', 8, 9),
  'trail.goals.parts.T3.6': span('T3', 10, 12),
  'trail.goals.parts.T3.7': one('T3', 13, 14),
  'trail.goals.parts.T3.8': one('T3', 15, 16),

  'trail.goals.stages.T4.1': span('T4', 1, 3),
  'trail.goals.stages.T4.2': one('T4', 4, 5),
  'trail.goals.stages.T4.3': one('T4', 6, 7),
  'trail.goals.stages.T4.4': span('T4', 8, 12),
  'trail.goals.parts.T4.1': one('T4', 1),
  'trail.goals.parts.T4.2': one('T4', 2, 3),
  'trail.goals.parts.T4.3': one('T4', 4),
  'trail.goals.parts.T4.4': one('T4', 5),
  'trail.goals.parts.T4.5': one('T4', 6, 7),
  'trail.goals.parts.T4.6': one('T4', 8, 9),
  'trail.goals.parts.T4.7': one('T4', 10, 11),
  'trail.goals.parts.T4.8': one('T4', 12),
  'trail.goals.parts.T4.9': one('T4', 13, 14),

  'trail.goals.stages.T5.1': one('T5', 1),
  'trail.goals.stages.T5.2': [...span('T5', 2, 4), ...one('T5', 10)],
  'trail.goals.stages.T5.3': [...span('T5', 5, 9), ...one('T5', 11)],
  'trail.goals.stages.T5.4': span('T5', 12, 17),
  'trail.goals.parts.T5.1': one('T5', 1),
  'trail.goals.parts.T5.2': span('T5', 2, 4),
  'trail.goals.parts.T5.3': span('T5', 5, 7),
  'trail.goals.parts.T5.4': one('T5', 8, 9),
  'trail.goals.parts.T5.5': one('T5', 10, 11),
  'trail.goals.parts.T5.6': span('T5', 12, 14),
  'trail.goals.parts.T5.7': span('T5', 15, 17),
  'trail.goals.parts.T5.8': one('T5', 18, 19),

  // T6 (version 2.1): objectives named in words
  'trail.goals.stages.T6.1': ['identificar_barras_e_contar_compassos', 'localizar_acento', 'interpretar_agrupamento'],
  'trail.goals.stages.T6.2': [
    'interpretar_formula',
    'relacionar_compasso_e_subdivisao',
    'generalizar_unidades_compasso_simples',
  ],
  'trail.goals.stages.T6.3': [
    'completar_inteiros',
    'completar_meios_tempos',
    'completar_com_pausas',
    'identificar_e_quantificar_erro_de_duracao',
    'organizar_grafia_metrica',
  ],
  'trail.goals.stages.T6.4': [
    'somar_e_ouvir_ligadura',
    'interpretar_ligadura_entre_compassos',
    'determinar_valor_pontuado',
    'aplicar_ponto_no_compasso',
    'distinguir_binario_ternario',
    'distinguir_binario_ternario_quaternario',
    'reconstruir_ritmo_em_metrica',
  ],
  'trail.goals.parts.T6.1': ['identificar_barras_e_contar_compassos'],
  'trail.goals.parts.T6.2': ['localizar_acento', 'interpretar_agrupamento'],
  'trail.goals.parts.T6.3': [
    'interpretar_formula',
    'relacionar_compasso_e_subdivisao',
    'generalizar_unidades_compasso_simples',
  ],
  'trail.goals.parts.T6.4': ['completar_inteiros', 'completar_meios_tempos', 'completar_com_pausas'],
  'trail.goals.parts.T6.5': ['identificar_e_quantificar_erro_de_duracao', 'organizar_grafia_metrica'],
  'trail.goals.parts.T6.6': ['somar_e_ouvir_ligadura', 'interpretar_ligadura_entre_compassos'],
  'trail.goals.parts.T6.7': ['determinar_valor_pontuado', 'aplicar_ponto_no_compasso'],
  'trail.goals.parts.T6.8': [
    'distinguir_binario_ternario',
    'distinguir_binario_ternario_quaternario',
    'reconstruir_ritmo_em_metrica',
  ],
  'trail.goals.parts.T6.9': ['integrar_compasso', 'transferir_conhecimentos_da_etapa'],

  // T7 (version 2.0): objectives by part and level
  'trail.goals.stages.T7.1': ['T7.1.N1', 'T7.2.N1', 'T7.2.N2'],
  'trail.goals.stages.T7.2': ['T7.3.N1', 'T7.3.N2', 'T7.4.N1', 'T7.4.N2'],
  'trail.goals.stages.T7.3': ['T7.5.N1', 'T7.5.N2', 'T7.5.N3', 'T7.6.N1', 'T7.6.N2', 'T7.6.N3'],
  'trail.goals.stages.T7.4': ['T7.7.N1', 'T7.7.N2', 'T7.8.N1', 'T7.9.N1', 'T7.9.N2', 'T7.9.N3', 'T7.10.N1', 'T7.10.N2'],
  'trail.goals.parts.T7.1': ['T7.1.N1'],
  'trail.goals.parts.T7.2': ['T7.2.N1', 'T7.2.N2'],
  'trail.goals.parts.T7.3': ['T7.3.N1', 'T7.3.N2'],
  'trail.goals.parts.T7.4': ['T7.4.N1', 'T7.4.N2'],
  'trail.goals.parts.T7.5': ['T7.5.N1', 'T7.5.N2', 'T7.5.N3'],
  'trail.goals.parts.T7.6': ['T7.6.N1', 'T7.6.N2', 'T7.6.N3'],
  'trail.goals.parts.T7.7': ['T7.7.N1', 'T7.7.N2'],
  'trail.goals.parts.T7.8': ['T7.8.N1'],
  'trail.goals.parts.T7.9': ['T7.9.N1', 'T7.9.N2', 'T7.9.N3'],
  'trail.goals.parts.T7.10': ['T7.10.N1', 'T7.10.N2'],
  'trail.goals.parts.T7.11': ['T7.11.N1', 'T7.11.N2'],
  // T8 (candidate v1.1 of the sheet, the 52 approved decisions kept): objectives by part and level
  'trail.goals.stages.T8.1': ['T8.1.N1', 'T8.1.N2', 'T8.2.N1', 'T8.2.N2', 'T8.2.N3'],
  'trail.goals.stages.T8.2': ['T8.3.N1', 'T8.3.N2'],
  'trail.goals.stages.T8.3': ['T8.4.N1', 'T8.4.N2', 'T8.5.N1', 'T8.5.N2', 'T8.6.N1', 'T8.6.N2'],
  'trail.goals.stages.T8.4': ['T8.7.N1', 'T8.7.N2', 'T8.7.N3', 'T8.8.N1', 'T8.8.N2', 'T8.8.N3', 'T8.9.N1', 'T8.9.N2'],
  'trail.goals.parts.T8.1': ['T8.1.N1', 'T8.1.N2'],
  'trail.goals.parts.T8.2': ['T8.2.N1', 'T8.2.N2', 'T8.2.N3'],
  'trail.goals.parts.T8.3': ['T8.3.N1', 'T8.3.N2'],
  'trail.goals.parts.T8.4': ['T8.4.N1', 'T8.4.N2'],
  'trail.goals.parts.T8.5': ['T8.5.N1', 'T8.5.N2'],
  'trail.goals.parts.T8.6': ['T8.6.N1', 'T8.6.N2'],
  'trail.goals.parts.T8.7': ['T8.7.N1', 'T8.7.N2', 'T8.7.N3'],
  'trail.goals.parts.T8.8': ['T8.8.N1', 'T8.8.N2', 'T8.8.N3'],
  'trail.goals.parts.T8.9': ['T8.9.N1', 'T8.9.N2'],
  'trail.goals.parts.T8.10': ['T8.10.N1'],
  // T9 (candidate v1.1 over the approved v1.0): objectives by part and level
  'trail.goals.stages.T9.1': ['T9.1.N1', 'T9.1.N2', 'T9.2.N1', 'T9.2.N2', 'T9.3.N1', 'T9.3.N2'],
  'trail.goals.stages.T9.2': ['T9.4.N1', 'T9.4.N2', 'T9.4.N3', 'T9.5.N1', 'T9.5.N2'],
  'trail.goals.stages.T9.3': ['T9.6.N1', 'T9.6.N2', 'T9.6.N3', 'T9.7.N1', 'T9.7.N2', 'T9.7.N3', 'T9.7.N4'],
  'trail.goals.stages.T9.4': ['T9.8.N1', 'T9.8.N2', 'T9.8.N3'],
  'trail.goals.parts.T9.1': ['T9.1.N1', 'T9.1.N2'],
  'trail.goals.parts.T9.2': ['T9.2.N1', 'T9.2.N2'],
  'trail.goals.parts.T9.3': ['T9.3.N1', 'T9.3.N2'],
  'trail.goals.parts.T9.4': ['T9.4.N1', 'T9.4.N2', 'T9.4.N3'],
  'trail.goals.parts.T9.5': ['T9.5.N1', 'T9.5.N2'],
  'trail.goals.parts.T9.6': ['T9.6.N1', 'T9.6.N2', 'T9.6.N3'],
  'trail.goals.parts.T9.7': ['T9.7.N1', 'T9.7.N2', 'T9.7.N3', 'T9.7.N4'],
  'trail.goals.parts.T9.8': ['T9.8.N1', 'T9.8.N2', 'T9.8.N3'],
  'trail.goals.parts.T9.9': ['T9.9.N1'],

  // T10 (v1.0): objectives by part and level
  'trail.goals.stages.T10.1': ['T10.1.N1', 'T10.1.N2', 'T10.2.N1', 'T10.2.N2', 'T10.3.N1', 'T10.3.N2'],
  'trail.goals.stages.T10.2': [
    'T10.4.N1',
    'T10.4.N2',
    'T10.5.N1',
    'T10.5.N2',
    'T10.5.N3',
    'T10.6.N1',
    'T10.6.N2',
    'T10.6.N3',
  ],
  'trail.goals.stages.T10.3': ['T10.7.N1', 'T10.7.N2', 'T10.7.N3', 'T10.8.N1', 'T10.8.N2'],
  'trail.goals.stages.T10.4': ['T10.9.N1', 'T10.9.N2', 'T10.9.N3', 'T10.9.N4', 'T10.9.N5', 'T10.10.N1', 'T10.10.N2'],
  'trail.goals.parts.T10.1': ['T10.1.N1', 'T10.1.N2'],
  'trail.goals.parts.T10.2': ['T10.2.N1', 'T10.2.N2'],
  'trail.goals.parts.T10.3': ['T10.3.N1', 'T10.3.N2'],
  'trail.goals.parts.T10.4': ['T10.4.N1', 'T10.4.N2'],
  'trail.goals.parts.T10.5': ['T10.5.N1', 'T10.5.N2', 'T10.5.N3'],
  'trail.goals.parts.T10.6': ['T10.6.N1', 'T10.6.N2', 'T10.6.N3'],
  'trail.goals.parts.T10.7': ['T10.7.N1', 'T10.7.N2', 'T10.7.N3'],
  'trail.goals.parts.T10.8': ['T10.8.N1', 'T10.8.N2'],
  'trail.goals.parts.T10.9': ['T10.9.N1', 'T10.9.N2', 'T10.9.N3', 'T10.9.N4', 'T10.9.N5'],
  'trail.goals.parts.T10.10': ['T10.10.N1', 'T10.10.N2'],
  'trail.goals.parts.T10.11': ['T10.11.N1', 'T10.11.N2'],
  // T11 (v1.1): objectives by part and level
  'trail.goals.stages.T11.1': ['T11.1.N1', 'T11.1.N2', 'T11.2.N1', 'T11.2.N2', 'T11.2.N3', 'T11.3.N1', 'T11.3.N2'],
  'trail.goals.stages.T11.2': [
    'T11.5.N1',
    'T11.5.N2',
    'T11.5.N3',
    'T11.6.N1',
    'T11.6.N2',
    'T11.6.N3',
    'T11.9.N1',
    'T11.9.N2',
  ],
  'trail.goals.stages.T11.3': ['T11.4.N1', 'T11.4.N2', 'T11.7.N1', 'T11.7.N2'],
  'trail.goals.stages.T11.4': ['T11.8.N1', 'T11.8.N2', 'T11.8.N3'],
  'trail.goals.parts.T11.1': ['T11.1.N1', 'T11.1.N2'],
  'trail.goals.parts.T11.2': ['T11.2.N1', 'T11.2.N2', 'T11.2.N3'],
  'trail.goals.parts.T11.3': ['T11.3.N1', 'T11.3.N2'],
  'trail.goals.parts.T11.4': ['T11.4.N1', 'T11.4.N2'],
  'trail.goals.parts.T11.5': ['T11.5.N1', 'T11.5.N2', 'T11.5.N3'],
  'trail.goals.parts.T11.6': ['T11.6.N1', 'T11.6.N2', 'T11.6.N3'],
  'trail.goals.parts.T11.7': ['T11.7.N1', 'T11.7.N2'],
  'trail.goals.parts.T11.8': ['T11.8.N1', 'T11.8.N2', 'T11.8.N3'],
  'trail.goals.parts.T11.9': ['T11.9.N1', 'T11.9.N2'],
  'trail.goals.parts.T11.10': ['T11.10.N1'],
  // T12 (v2.1): objectives by part and level
  'trail.goals.stages.T12.1': [
    'T12.1.N1',
    'T12.1.N2',
    'T12.3.N1',
    'T12.3.N2',
    'T12.4.N1',
    'T12.4.N2',
    'T12.5.N1',
    'T12.5.N2',
    'T12.6.N1',
    'T12.6.N2',
  ],
  'trail.goals.stages.T12.2': ['T12.2.N1', 'T12.2.N2', 'T12.7.N1', 'T12.7.N2', 'T12.7.N3', 'T12.7.N4'],
  'trail.goals.stages.T12.3': ['T12.8.N1', 'T12.8.N2', 'T12.8.N3', 'T12.9.N1', 'T12.9.N2', 'T12.9.N3'],
  'trail.goals.stages.T12.4': ['T12.10.N1', 'T12.10.N2', 'T12.11.N1'],
  'trail.goals.parts.T12.1': ['T12.1.N1', 'T12.1.N2'],
  'trail.goals.parts.T12.2': ['T12.2.N1', 'T12.2.N2'],
  'trail.goals.parts.T12.3': ['T12.3.N1', 'T12.3.N2'],
  'trail.goals.parts.T12.4': ['T12.4.N1', 'T12.4.N2'],
  'trail.goals.parts.T12.5': ['T12.5.N1', 'T12.5.N2'],
  'trail.goals.parts.T12.6': ['T12.6.N1', 'T12.6.N2'],
  'trail.goals.parts.T12.7': ['T12.7.N1', 'T12.7.N2', 'T12.7.N3', 'T12.7.N4'],
  'trail.goals.parts.T12.8': ['T12.8.N1', 'T12.8.N2', 'T12.8.N3'],
  'trail.goals.parts.T12.9': ['T12.9.N1', 'T12.9.N2', 'T12.9.N3'],
  'trail.goals.parts.T12.10': ['T12.10.N1', 'T12.10.N2'],
  'trail.goals.parts.T12.11': ['T12.11.N1'],
} as const satisfies Readonly<Record<string, readonly ObjectiveId[]>>;

/** A translation key of a goal: `trail.goals.stages.T3.2` or `trail.goals.parts.T3.5`. */
export type GoalKey = keyof typeof GOAL_SOURCES;

const GOAL_KEYS = Object.keys(GOAL_SOURCES) as GoalKey[];

/** The keys of the goals of a stage, in order ("Nesta etapa você vai treinar"); empty for a stage without them. */
export function stageGoalKeys(stage: string): GoalKey[] {
  return GOAL_KEYS.filter((key) => key.startsWith(`trail.goals.stages.${stage}.`));
}

/** The key of the sentence of a part ("Nesta parte você vai treinar"), or undefined when it has none. */
export function partGoalKey(substage: string): GoalKey | undefined {
  const key = `trail.goals.parts.${substage}`;
  return key in GOAL_SOURCES ? (key as GoalKey) : undefined;
}
