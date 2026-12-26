/**
 * T7 · Tom e semitom, version 2.0: the recipe of each of the 23 levels (sheet
 * `docs/trilha/T7-tom-e-semitom/FICHA.md`, `CONFIGURACAO.yaml` `substages[].recipes` and
 * `reviewOrigins`). The families are in `t7-distance.ts`, `t7-signs.ts`, `t7-measure.ts`,
 * `t7-listen.ts` and `t7-path.ts`; the correspondence with the sheet is in the stage's
 * `IMPLEMENTACAO.md`. `t7-v2.test.ts` reads the YAML and checks that both agree.
 *
 * Evidence (`EVIDENCIAS-POR-FAMILIA.md`): each question records only the central competency of its
 * family. The conditional ones ("C08 se pauta necessária", "C02 se direção exigida"…) are kept as
 * the family's possible ones and wait for V1: recording them item by item would widen what the
 * documents agree on (the conservative reading of T6 F5).
 */
import type { TrailQuestion } from '../keyboard/questions';
import { longestRun, rightAnswerKey } from '../keyboard/rounds';
import type { RecipeLine } from '../recipe';
import { type Family, type LevelSpec, type Modality, type V2Question } from '../v2/rounds';
import type { NotePairsQuestion, PitchQuestion } from './questions';
import { C1, C2, C3, D3, M1, M2, M3, M4, M5, M6, T1, T2, T3, T4, T5, T6, naturalSemitonesShown } from './t7-distance';
import { D1, D2, L1, L2, L3, L4, L5, L6, L7, L8, L9 } from './t7-listen';
import { playMarked, soundsHere, wrongSounding } from './t7-measure';
import { Q3, Q6, comesBack, pathSequence, pitchPath } from './t7-path';
import {
  A1,
  A2,
  A3,
  A4,
  A5,
  A6,
  E1,
  E2,
  E3,
  E4,
  E5,
  E6,
  blackClassesOf,
  isWhiteCase,
  p1,
  p2,
  p3,
  p4,
} from './t7-signs';

/** The objectives of T7, by level (`substages[].objectives` of the YAML): id and skill. */
export const T7_OBJECTIVES = {
  'T7.1': [['T7.1.N1', 'comparar_distancias']],
  'T7.2': [
    ['T7.2.N1', 'classificar_distancias_naturais'],
    ['T7.2.N2', 'construir_tom_semitom'],
  ],
  'T7.3': [
    ['T7.3.N1', 'aplicar_sustenido_bemol'],
    ['T7.3.N2', 'cancelar_com_bequadro'],
  ],
  'T7.4': [
    ['T7.4.N1', 'associar_enarmonia_pretas'],
    ['T7.4.N2', 'associar_enarmonia_brancas'],
  ],
  'T7.5': [
    ['T7.5.N1', 'ler_alteradas_sol'],
    ['T7.5.N2', 'ler_alteradas_fa'],
    ['T7.5.N3', 'escrever_grafia_alterada'],
  ],
  'T7.6': [
    ['T7.6.N1', 'interpretar_persistencia_barra'],
    ['T7.6.N2', 'interpretar_cancelamento_oitava'],
    ['T7.6.N3', 'interpretar_ligadura_acidente'],
  ],
  'T7.7': [
    ['T7.7.N1', 'medir_com_teclado'],
    ['T7.7.N2', 'medir_sem_teclado'],
  ],
  'T7.8': [['T7.8.N1', 'classificar_grafia_semitom']],
  'T7.9': [
    ['T7.9.N1', 'discriminar_com_referencia'],
    ['T7.9.N2', 'reconhecer_ascendentes'],
    ['T7.9.N3', 'reconhecer_ambas_direcoes'],
  ],
  'T7.10': [
    ['T7.10.N1', 'construir_dois_passos'],
    ['T7.10.N2', 'construir_tres_passos_direcao'],
  ],
  'T7.11': [
    ['T7.11.N1', 'integrar_distancias_sinais'],
    ['T7.11.N2', 'transferir_conhecimentos'],
  ],
} as const;

/**
 * Competencies of each objective, as `OBJETIVOS-DE-APRENDIZAGEM.md` lists them (the central one
 * first, then the conditional ones). C17.a–e, C18.a–d and C19.a–d are dimensions, not new ids.
 */
export const T7_OBJECTIVE_COMPETENCIES: Readonly<Record<string, readonly string[]>> = {
  'T7.1.N1': ['C17.a', 'C01'],
  'T7.2.N1': ['C17.b', 'C06'],
  'T7.2.N2': ['C17.c', 'C06', 'C02'],
  'T7.3.N1': ['C18.a', 'C18.b', 'C17.c'],
  'T7.3.N2': ['C18.b', 'C17.c'],
  'T7.4.N1': ['C19.a', 'C18', 'C07'],
  'T7.4.N2': ['C19.b', 'C07'],
  'T7.5.N1': ['C08', 'C18', 'C19.d', 'C07'],
  'T7.5.N2': ['C08', 'C18', 'C19.d', 'C07'],
  'T7.5.N3': ['C09', 'C08', 'C19.d', 'C18', 'C07'],
  'T7.6.N1': ['C18.c', 'C08', 'C14.a'],
  'T7.6.N2': ['C18.c', 'C07', 'C08'],
  'T7.6.N3': ['C18.d', 'C08', 'C14.a'],
  'T7.7.N1': ['C17.b', 'C17.c', 'C18', 'C19'],
  'T7.7.N2': ['C17.b', 'C08', 'C19'],
  'T7.8.N1': ['C19.c', 'C17.b'],
  'T7.9.N1': ['C17.d', 'C17.a', 'C01'],
  'T7.9.N2': ['C17.d'],
  'T7.9.N3': ['C17.d'],
  'T7.10.N1': ['C17.e', 'C02', 'C07'],
  'T7.10.N2': ['C17.e', 'C02', 'C07'],
};

/**
 * The central competency of each family and the conditional ones the sheet allows
 * (`EVIDENCIAS-POR-FAMILIA.md`), with how it is answered: by ear (D1, D2, L1–L9) or by building the
 * answer (P4, Q1, Q2, Q4, Q5: "construtivas", consolidação de 21/12/2026); the others by eye.
 */
const EVIDENCE: Readonly<Record<string, { central: string; possible: readonly string[]; modality?: Modality }>> = {
  D1: { central: 'C17.a', possible: ['C01'], modality: 'auditory' },
  D2: { central: 'C17.a', possible: ['C01'], modality: 'auditory' },
  D3: { central: 'C17.a', possible: [] },
  ...Object.fromEntries(
    ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9'].map((id) => [
      id,
      { central: 'C17.d', possible: ['C01', 'C17.a'], modality: 'auditory' as const },
    ]),
  ),
  ...Object.fromEntries(['T1', 'T2', 'T3'].map((id) => [id, { central: 'C17.b', possible: ['C06', 'C02'] }])),
  // T7-I01: the table of evidence says C17.b, the objective T7.2.N2 lists C17.c; both agree only on
  // C17. Recorded without the dimension until the pedagogical decision (as F5 of T6, T6-I01).
  ...Object.fromEntries(['T5', 'T6'].map((id) => [id, { central: 'C17', possible: ['C06', 'C02'] }])),
  T4: { central: 'C17.c', possible: ['C06', 'C02'] },
  A1: { central: 'C18.a', possible: ['C17.c', 'C02'] },
  A3: { central: 'C18.a', possible: ['C17.c', 'C02'] },
  ...Object.fromEntries(['A2', 'A4', 'A5', 'A6'].map((id) => [id, { central: 'C18.b', possible: ['C17.c', 'C02'] }])),
  ...Object.fromEntries(['E1', 'E2', 'E3'].map((id) => [id, { central: 'C19.a', possible: ['C18', 'C07'] }])),
  ...Object.fromEntries(['E4', 'E5', 'E6'].map((id) => [id, { central: 'C19.b', possible: ['C18', 'C07'] }])),
  ...Object.fromEntries(['P1', 'P2', 'P3'].map((id) => [id, { central: 'C08', possible: ['C19.d', 'C18', 'C07'] }])),
  P4: { central: 'C09', possible: ['C19.d', 'C18', 'C07'], modality: 'constructive' },
  ...Object.fromEntries(
    ['K1', 'K2', 'K3', 'K4', 'K5', 'K6'].map((id) => [id, { central: 'C18.c', possible: ['C08', 'C07', 'C14.a'] }]),
  ),
  ...Object.fromEntries(['K7', 'K8', 'K9'].map((id) => [id, { central: 'C18.d', possible: ['C08', 'C07', 'C14.a'] }])),
  ...Object.fromEntries(
    ['M1', 'M3', 'M4', 'M5', 'M6'].map((id) => [id, { central: 'C17.b', possible: ['C08', 'C18', 'C19'] }]),
  ),
  M2: { central: 'C17.c', possible: ['C08', 'C18', 'C19'] },
  ...Object.fromEntries(['C1', 'C2', 'C3'].map((id) => [id, { central: 'C19.c', possible: ['C08'] }])),
  Q1: { central: 'C17.e', possible: ['C02', 'C07'], modality: 'constructive' },
  Q2: { central: 'C17.e', possible: ['C02', 'C07'], modality: 'constructive' },
  Q3: { central: 'C17.e', possible: ['C02', 'C07'] },
  Q4: { central: 'C17.e', possible: ['C02', 'C07'], modality: 'constructive' },
  Q5: { central: 'C17.e', possible: ['C02', 'C07'], modality: 'constructive' },
  Q6: { central: 'C17.e', possible: ['C02', 'C07'] },
};

/** A family with what its questions record: its central competency, how it is answered. */
function recorded(family: Family): Family {
  const code = family.id;
  const e = EVIDENCE[code];
  if (!e) throw new Error(`T7 has no evidence for ${code}`);
  return {
    ...family,
    evidence: () => [e.central],
    possibleCompetencies: [e.central, ...e.possible],
    ...(e.modality ? { modality: e.modality } : {}),
  };
}

const of = (...families: Family[]): Readonly<Record<string, Family>> =>
  Object.fromEntries(families.map((f) => [f.id, recorded(f)]));

/** The families of each objective, by the sheet's code: the reviews take them from here. */
export const T7_FAMILIES: Readonly<Record<string, Readonly<Record<string, Family>>>> = {
  'T7.1.N1': of(D1, D2, D3),
  'T7.2.N1': of(T1, T2, T3),
  'T7.2.N2': of(T4, T5, T6),
  'T7.3.N1': of(A1, A2, A3),
  'T7.3.N2': of(A4, A5, A6),
  'T7.4.N1': of(E1, E2, E3),
  'T7.4.N2': of(E4, E5, E6),
  'T7.5.N1': of(p1('treble'), p2('treble'), p3('treble')),
  'T7.5.N2': of(p1('bass'), p2('bass'), p3('bass')),
  'T7.5.N3': of(p4('both'), p1('both'), p3('both')),
  'T7.6.N1': of(soundsHere('K1'), wrongSounding('K2'), playMarked('K3')),
  'T7.6.N2': of(soundsHere('K4'), wrongSounding('K5'), playMarked('K6')),
  'T7.6.N3': of(soundsHere('K7'), wrongSounding('K8'), playMarked('K9')),
  'T7.7.N1': of(M1, M2, M3),
  'T7.7.N2': of(M4, M5, M6),
  'T7.8.N1': of(C1, C2, C3),
  'T7.9.N1': of(L1, L2, L3),
  'T7.9.N2': of(L4, L5, L6),
  'T7.9.N3': of(L7, L8, L9),
  'T7.10.N1': of(pitchPath('Q1'), pathSequence('Q2'), Q3),
  'T7.10.N2': of(pitchPath('Q4'), pathSequence('Q5'), Q6),
};

/** The recipes of the YAML (`substages[].recipes`), by objective, in its order. */
export const T7_RECIPES: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  'T7.1.N1': { D1: 4, D2: 3, D3: 3 },
  'T7.2.N1': { T1: 4, T2: 3, T3: 3 },
  'T7.2.N2': { T4: 4, T5: 3, T6: 3 },
  'T7.3.N1': { A1: 3, A2: 4, A3: 3 },
  'T7.3.N2': { A4: 4, A5: 2, A6: 4 },
  'T7.4.N1': { E1: 4, E2: 3, E3: 3 },
  'T7.4.N2': { E4: 4, E5: 3, E6: 3 },
  'T7.5.N1': { P1: 4, P2: 3, P3: 3 },
  'T7.5.N2': { P1: 4, P2: 3, P3: 3 },
  'T7.5.N3': { P4: 4, P1: 3, P3: 3 },
  'T7.6.N1': { K1: 4, K2: 3, K3: 3 },
  'T7.6.N2': { K4: 4, K5: 3, K6: 3 },
  'T7.6.N3': { K7: 4, K8: 3, K9: 3 },
  'T7.7.N1': { M1: 3, M2: 4, M3: 3 },
  'T7.7.N2': { M4: 4, M5: 3, M6: 3 },
  'T7.8.N1': { C1: 4, C2: 3, C3: 3 },
  'T7.9.N1': { L1: 4, L2: 4, L3: 2 },
  'T7.9.N2': { L4: 4, L5: 4, L6: 2 },
  'T7.9.N3': { L7: 4, L8: 4, L9: 2 },
  'T7.10.N1': { Q1: 4, Q2: 3, Q3: 3 },
  'T7.10.N2': { Q4: 4, Q5: 3, Q6: 3 },
};

/** The semantic answer of a question: two in a row at most (sheet: "mais de dois itens consecutivos"). */
const MAX_SAME_ANSWER = 2;
const answerRunOk = (questions: readonly V2Question[]) =>
  longestRun(questions.map((q) => rightAnswerKey(q.question))) <= MAX_SAME_ANSWER;

const pitchQuestions = (questions: readonly V2Question[]) =>
  questions.map((q) => q.question).filter((q): q is PitchQuestion => q.kind === 'pitch');

/** The rules of a round of a level the families alone cannot keep (sheet, each part). */
const LEVEL_CHECKS: Readonly<Record<string, (questions: readonly V2Question[]) => boolean>> = {
  // "N1 amostra Mi–Fá e Si–Dó em toda rodada (ao menos um de cada)"
  'T7.2.N1': (questions) => {
    const shown = new Set(pitchQuestions(questions).flatMap(naturalSemitonesShown));
    return shown.has('E') && shown.has('B');
  },
  // "Incluir pelo menos os cinco pares ao longo dos itens de cada rodada N1"
  'T7.4.N1': (questions) => {
    const classes = new Set(
      questions.flatMap(({ question: q }) =>
        q.kind === 'pitch' || q.kind === 'notePairs' || q.kind === 'find'
          ? blackClassesOf(q as PitchQuestion | NotePairsQuestion)
          : [],
      ),
    );
    return [1, 3, 6, 8, 10].every((c) => classes.has(c));
  },
  // "Incluir ao menos um caso em tecla branca alterada por rodada"
  'T7.5.N1': (questions) => questions.some(({ question }) => hasWhiteCase(question)),
  'T7.5.N2': (questions) => questions.some(({ question }) => hasWhiteCase(question)),
  // "N2 inclui pelo menos um percurso com retorno a altura anterior em Q4"
  'T7.10.N2': (questions) =>
    questions.some(
      ({ question: q }) =>
        q.kind === 'find' && q.prompt.type === 'path' && comesBack(q.keyboard.lit[0]!, q.prompt.steps),
    ),
};

/** A staff card of T7.5 with Mi♯, Fá♭, Si♯ or Dó♭. */
function hasWhiteCase(q: TrailQuestion): boolean {
  if (q.kind === 'find' && q.prompt.type === 'staff') return isWhiteCase(q.prompt.note);
  if (q.kind !== 'pitch') return false;
  const staffs = [q.visual, ...q.options.map((o) => (o.kind === 'card' ? o.visual : undefined))];
  return staffs.some(
    (v) =>
      v?.type === 'staff' &&
      v.notes.some((n) => isWhiteCase({ note: { letter: n.letter, accidental: 0 }, octave: n.octave }, n.sign)),
  );
}

/** A regular level: each family records what its questions evidence. */
function regular(objective: string): LevelSpec {
  const families = T7_FAMILIES[objective]!;
  const check = LEVEL_CHECKS[objective];
  return {
    objective,
    objectiveCompetencies: T7_OBJECTIVE_COMPETENCIES[objective]!,
    evidencedByAll: [],
    recipe: Object.entries(T7_RECIPES[objective]!).map(([id, count]) => ({ family: families[id]!, id, count })),
    check: (questions) => answerRunOk(questions) && (check?.(questions) ?? true),
  };
}

/** Families that only the reviews draw this way (their condition asks for a subset of the family). */
const REVIEW_ONLY: Readonly<Record<string, Family>> = {
  // A: "P4 sol"; B: "P4 fá"
  'P4.treble': recorded(p4('treble')),
  'P4.bass': recorded(p4('bass')),
  // B: "K7 continuação ligada ou novo ataque" on the models with a tie (K07, K08, K10)
  'K7.tied': recorded(soundsHere('K7', 'K7.tied')),
  // B: "Q4 com retorno a altura anterior"
  'Q4.back': recorded({ ...pitchPath('Q4'), draw: (input) => backPath(input) }),
};

/** A Q4 that comes back to a pitch already played. */
function backPath(input: Parameters<Family['draw']>[0]): TrailQuestion {
  for (;;) {
    const q = pitchPath('Q4').draw(input);
    if (q.kind === 'find' && q.prompt.type === 'path' && comesBack(q.keyboard.lit[0]!, q.prompt.steps)) return q;
  }
}

/**
 * The sources of the reviews (sheet "T7.11 · Revisão" and YAML `reviewOrigins`): "objective/code"
 * is the family as its level draws it; "objective/code.variant" a review-only subset by the local
 * conditions of the sheet. N1: P1 sol, K1 persistence or bar, L4 going up, Q1 one way: as their
 * levels draw them.
 */
export const T7_REVIEW_SOURCES = {
  initial: [
    'T7.1.N1/D1',
    'T7.2.N2/T4',
    'T7.3.N1/A2',
    'T7.4.N1/E1',
    'T7.5.N1/P1',
    'T7.6.N1/K1',
    'T7.7.N2/M4',
    'T7.8.N1/C1',
    'T7.9.N2/L4',
    'T7.10.N1/Q1',
  ],
  A: [
    'T7.1.N1/D1',
    'T7.2.N1/T1',
    'T7.3.N1/A1',
    'T7.4.N2/E4',
    'T7.5.N3/P4.treble',
    'T7.6.N2/K4',
    'T7.7.N2/M5',
    'T7.8.N1/C2',
    'T7.9.N3/L7',
    'T7.10.N2/Q4',
  ],
  B: [
    'T7.1.N1/D1',
    'T7.2.N2/T4',
    'T7.3.N2/A5',
    'T7.4.N1/E2',
    'T7.5.N3/P4.bass',
    'T7.6.N3/K7.tied',
    'T7.7.N2/M4',
    'T7.8.N1/C1',
    'T7.9.N3/L8',
    'T7.10.N2/Q4.back',
  ],
  C: [
    'T7.1.N1/D1',
    'T7.2.N1/T3',
    'T7.3.N1/A1',
    'T7.4.N2/E5',
    'T7.5.N2/P2',
    'T7.6.N2/K5',
    'T7.7.N2/M6',
    'T7.8.N1/C3',
    'T7.9.N3/L9',
    'T7.10.N2/Q5',
  ],
} as const;

/** The family code of a source ("P4.treble" is P4). */
export const codeOf = (source: string) => source.split('/')[1]!.split('.')[0]!;

function reviewRecipe(sources: readonly string[]): RecipeLine<Family>[] {
  return sources.map((source) => {
    const [origin, code] = source.split('/') as [string, string];
    const family = code.includes('.') ? REVIEW_ONLY[code] : T7_FAMILIES[origin]?.[code];
    if (!family) throw new Error(`T7 has no family ${source}`);
    return { family, id: codeOf(source), count: 1, origin };
  });
}

const review = (objective: string, sources: readonly string[]): LevelSpec => ({
  objective,
  objectiveCompetencies: [],
  evidencedByAll: [],
  originCompetencies: T7_OBJECTIVE_COMPETENCIES,
  recipe: reviewRecipe(sources),
  check: answerRunOk,
});

/** The variants of the final review, in the order they are played (D11: A, B, C). */
export const T7_FINAL_VARIANTS = ['A', 'B', 'C'] as const;

/** T7.11.N2: one variant per good round; a round under 8 plays it again, new. */
const FINAL: LevelSpec = {
  ...review('T7.11.N2', T7_REVIEW_SOURCES.A),
  variants: T7_FINAL_VARIANTS.map((v) => reviewRecipe(T7_REVIEW_SOURCES[v])),
};

const levelsOf = (part: keyof typeof T7_OBJECTIVES) => T7_OBJECTIVES[part].map(([id]) => regular(id));

/** The levels of each part of T7. */
export const T7_V2: Readonly<Record<string, readonly LevelSpec[]>> = {
  'T7.1': levelsOf('T7.1'),
  'T7.2': levelsOf('T7.2'),
  'T7.3': levelsOf('T7.3'),
  'T7.4': levelsOf('T7.4'),
  'T7.5': levelsOf('T7.5'),
  'T7.6': levelsOf('T7.6'),
  'T7.7': levelsOf('T7.7'),
  'T7.8': levelsOf('T7.8'),
  'T7.9': levelsOf('T7.9'),
  'T7.10': levelsOf('T7.10'),
  'T7.11': [review('T7.11.N1', T7_REVIEW_SOURCES.initial), FINAL],
};
