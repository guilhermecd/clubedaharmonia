/**
 * T8 · Escala maior, v1.1 (consolidation of 21/12/2026, approved on 27/12/2026): the recipe of each of the 22
 * levels (sheet `docs/trilha/T8-escala-maior/FICHA.md`, `CONFIGURACAO.yaml` `levels` and `review`).
 * The families are in `t8-order.ts`, `t8-structure.ts`, `t8-degrees.ts`, `t8-build.ts`,
 * `t8-staff.ts`, `t8-listen.ts` and `t8-music.ts`; the correspondence with the sheet is in the
 * stage's `IMPLEMENTACAO.md`. `t8-v2.test.ts` reads the YAML and checks that both agree.
 *
 * Evidence (`EVIDENCIAS-POR-FAMILIA.md`): each question records only the dimension of C20 of the
 * level it comes from (C20.a–f are dimensions of one competency, not new ones). The complementary
 * ones (C17/C18/C19, C08/C09, C01/C02/C06/C07 "somente se exigidas") wait for V1, as in T7.
 * The modality is the first of the evidence table ("visual/conceitual" is visual).
 */
import { type Random, shuffle } from '../random';
import type { PlannedSlot, RecipeLine } from '../recipe';
import { longestRun, rightAnswerKey } from '../keyboard/rounds';
import type { Family, LevelSpec, Modality, V2Question } from '../v2/rounds';
import { EM24, EM25, EM28, scaleSegmentPath } from './t8-build';
import { EM18, EM19, EM20, EM21, EM22, EM23 } from './t8-degrees';
import { EM49, EM50, EM51, EM52, EM55, classify, compareWhole } from './t8-listen';
import { EM56, EM57, EM58, EM59, EM60, EM61 } from './t8-music';
import {
  EM02,
  EM03,
  EM06,
  EM32,
  type ScaleChoice,
  type T8Extra,
  anyScale,
  buildScale,
  completeSegment,
  fixed,
  scaleOrder,
} from './t8-order';
import { EM37, EM38, EM39, EM40, EM41, EM42, EM45, EM46, spotWritten, staffTarget } from './t8-staff';
import { EM07, EM08, EM09, EM11, EM12, EM13, EM14, EM17, EM36, formulaChoice, scalePath } from './t8-structure';
import { ALTERED_DEGREES, type ScaleId, T8_SCALES, scaleOfName } from './t8-common';

/** The objectives of T8, by part (`levels[].objective` of the YAML): id and text. */
export const T8_OBJECTIVES = {
  'T8.1': [
    ['T8.1.N1', 'Reconhecer a ordem de Dó maior em ambas direções'],
    ['T8.1.N2', 'Ordenar Dó maior com repetição da tônica'],
  ],
  'T8.2': [
    ['T8.2.N1', 'Classificar distâncias adjacentes de Dó maior'],
    ['T8.2.N2', 'Reconhecer e reconstruir padrão maior e localizar semitons'],
    ['T8.2.N3', 'Construir Dó maior por deslocamentos'],
  ],
  'T8.3': [
    ['T8.3.N1', 'Relacionar notas e graus em escala fornecida'],
    ['T8.3.N2', 'Identificar tônica, nome da escala e repetição na oitava'],
  ],
  'T8.4': [
    ['T8.4.N1', 'Construir e verificar Sol maior ascendente, incluindo grafia'],
    ['T8.4.N2', 'Construir e verificar Ré maior ascendente, incluindo grafia'],
  ],
  'T8.5': [
    ['T8.5.N1', 'Construir e verificar Fá maior ascendente, incluindo grafia'],
    ['T8.5.N2', 'Construir e verificar Si♭ maior ascendente, incluindo grafia'],
  ],
  'T8.6': [
    ['T8.6.N1', 'Reconstruir ordem e padrão descendentes preservando graus'],
    ['T8.6.N2', 'Construir escalas descendentes a partir da tônica superior'],
  ],
  'T8.7': [
    ['T8.7.N1', 'Identificar notas, graus e acidentes nas duas claves'],
    ['T8.7.N2', 'Completar segmentos escritos com posição e acidente'],
    ['T8.7.N3', 'Identificar e corrigir desvios de altura, ordem e grafia'],
  ],
  'T8.8': [
    ['T8.8.N1', 'Contrastar estruturas sonoras com referência'],
    ['T8.8.N2', 'Corresponder áudio a representação'],
    ['T8.8.N3', 'Classificar estrutura maior independentemente'],
  ],
  'T8.9': [
    ['T8.9.N1', 'Identificar pertencimento à escala explicitada'],
    ['T8.9.N2', 'Selecionar ou produzir notas sob condições melódicas'],
  ],
  'T8.10': [['T8.10.N1', 'Revisão integrada']],
} as const;

/** The dimension of C20 of each regular level (`levels[].competency`). */
export const T8_OBJECTIVE_COMPETENCIES: Readonly<Record<string, readonly string[]>> = {
  'T8.1.N1': ['C20.a'],
  'T8.1.N2': ['C20.b'],
  'T8.2.N1': ['C20.a'],
  'T8.2.N2': ['C20.a'],
  'T8.2.N3': ['C20.b'],
  'T8.3.N1': ['C20.c'],
  'T8.3.N2': ['C20.c'],
  'T8.4.N1': ['C20.b'],
  'T8.4.N2': ['C20.b'],
  'T8.5.N1': ['C20.b'],
  'T8.5.N2': ['C20.b'],
  'T8.6.N1': ['C20.a'],
  'T8.6.N2': ['C20.b'],
  'T8.7.N1': ['C20.d'],
  'T8.7.N2': ['C20.d'],
  'T8.7.N3': ['C20.d'],
  'T8.8.N1': ['C20.e'],
  'T8.8.N2': ['C20.e'],
  'T8.8.N3': ['C20.e'],
  'T8.9.N1': ['C20.f'],
  'T8.9.N2': ['C20.f'],
};

/** How each family is answered (`EVIDENCIAS-POR-FAMILIA.md`, its first word). */
export const T8_MODALITIES: Readonly<Record<string, Modality>> = {
  ...Object.fromEntries(
    ['EM01', 'EM02', 'EM03', 'EM07', 'EM13', 'EM28', 'EM37', 'EM38', 'EM41', 'EM43', 'EM44', 'EM45', 'EM57'].map(
      (id) => [id, 'visual' as const],
    ),
  ),
  ...Object.fromEntries(
    [
      'EM06',
      'EM08',
      'EM10',
      'EM12',
      'EM17',
      'EM18',
      'EM19',
      'EM21',
      'EM22',
      'EM23',
      'EM24',
      'EM29',
      'EM30',
      'EM32',
      'EM36',
      'EM56',
      'EM58',
      'EM59',
    ].map((id) => [id, 'conceptual' as const]),
  ),
  ...Object.fromEntries(
    [
      'EM04',
      'EM05',
      'EM09',
      'EM11',
      'EM14',
      'EM15',
      'EM16',
      'EM20',
      'EM25',
      'EM26',
      'EM27',
      'EM31',
      'EM33',
      'EM34',
      'EM35',
      'EM39',
      'EM40',
      'EM42',
      'EM46',
      'EM60',
      'EM61',
    ].map((id) => [id, 'constructive' as const]),
  ),
  ...Object.fromEntries(
    ['EM47', 'EM48', 'EM49', 'EM50', 'EM51', 'EM52', 'EM53', 'EM54', 'EM55'].map((id) => [id, 'auditory' as const]),
  ),
};

/** A family with what its questions record: the dimension of its level, how it is answered. */
const recorded =
  (dimension: string) =>
  (family: Family): Family => {
    const modality = T8_MODALITIES[family.id];
    if (!modality) throw new Error(`T8 has no evidence for ${family.id}`);
    return { ...family, evidence: () => [dimension], possibleCompetencies: [dimension], modality };
  };

const of = (objective: string, ...families: Family[]): Readonly<Record<string, Family>> =>
  Object.fromEntries(families.map((f) => [f.id, recorded(T8_OBJECTIVE_COMPETENCIES[objective]![0]!)(f)]));

const C = fixed('C');

/** The four levels that build one scale (T8.4, T8.5): the scale of each question is prepared. */
const building = (objective: string, scale: ScaleId) => {
  const s = fixed(scale);
  return of(objective, EM24(s), EM25(s), scaleSegmentPath('EM26', s), scalePath('EM27', s), EM28(s));
};

/** The families of each objective, by the sheet's code: the reviews take them from here. */
export const T8_FAMILIES: Readonly<Record<string, Readonly<Record<string, Family>>>> = {
  'T8.1.N1': of('T8.1.N1', scaleOrder('EM01', C), EM02, EM03),
  'T8.1.N2': of('T8.1.N2', buildScale('EM04', C), completeSegment('EM05', C), EM06),
  'T8.2.N1': of('T8.2.N1', EM07, EM08, EM09),
  'T8.2.N2': of('T8.2.N2', formulaChoice('EM10'), EM11, EM12, EM13),
  'T8.2.N3': of('T8.2.N3', EM14, scalePath('EM15', C), scalePath('EM16', C), EM17),
  'T8.3.N1': of('T8.3.N1', EM18(anyScale), EM19(anyScale), EM20(anyScale)),
  'T8.3.N2': of('T8.3.N2', EM21(anyScale), EM22(anyScale), EM23(anyScale)),
  'T8.4.N1': building('T8.4.N1', 'G'),
  'T8.4.N2': building('T8.4.N2', 'D'),
  'T8.5.N1': building('T8.5.N1', 'F'),
  'T8.5.N2': building('T8.5.N2', 'Bb'),
  'T8.6.N1': of(
    'T8.6.N1',
    scaleOrder('EM29', anyScale),
    formulaChoice('EM30'),
    buildScale('EM31', anyScale),
    EM32(anyScale),
  ),
  'T8.6.N2': of(
    'T8.6.N2',
    scaleSegmentPath('EM33', anyScale),
    scalePath('EM34', anyScale),
    completeSegment('EM35', anyScale),
    EM36(anyScale),
  ),
  'T8.7.N1': of('T8.7.N1', EM37(anyScale), EM38(anyScale), EM39(anyScale)),
  'T8.7.N2': of('T8.7.N2', EM40(anyScale), EM41(anyScale), EM42(anyScale)),
  'T8.7.N3': of(
    'T8.7.N3',
    spotWritten('EM43', anyScale),
    spotWritten('EM44', anyScale),
    EM45(anyScale),
    EM46(anyScale),
  ),
  'T8.8.N1': of('T8.8.N1', compareWhole('EM47'), compareWhole('EM48'), EM49),
  'T8.8.N2': of('T8.8.N2', EM50, EM51, EM52),
  'T8.8.N3': of('T8.8.N3', classify('EM53'), classify('EM54'), EM55),
  'T8.9.N1': of('T8.9.N1', EM56(anyScale), EM57(anyScale), EM58(anyScale)),
  'T8.9.N2': of('T8.9.N2', EM59(anyScale), EM60(anyScale), EM61(anyScale)),
};

/** The recipes of the YAML (`levels[].recipe`), by objective, in its order. */
export const T8_RECIPES: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  'T8.1.N1': { EM01: 4, EM02: 2, EM03: 4 },
  'T8.1.N2': { EM04: 1, EM05: 4, EM06: 5 },
  'T8.2.N1': { EM07: 4, EM08: 3, EM09: 3 },
  'T8.2.N2': { EM10: 3, EM11: 3, EM12: 2, EM13: 2 },
  'T8.2.N3': { EM14: 3, EM15: 2, EM16: 1, EM17: 4 },
  'T8.3.N1': { EM18: 4, EM19: 3, EM20: 3 },
  'T8.3.N2': { EM21: 4, EM22: 3, EM23: 3 },
  'T8.4.N1': { EM24: 3, EM25: 2, EM26: 2, EM27: 1, EM28: 2 },
  'T8.4.N2': { EM24: 3, EM25: 2, EM26: 2, EM27: 1, EM28: 2 },
  'T8.5.N1': { EM24: 3, EM25: 2, EM26: 2, EM27: 1, EM28: 2 },
  'T8.5.N2': { EM24: 3, EM25: 2, EM26: 2, EM27: 1, EM28: 2 },
  'T8.6.N1': { EM29: 3, EM30: 3, EM31: 2, EM32: 2 },
  'T8.6.N2': { EM33: 3, EM34: 1, EM35: 2, EM36: 4 },
  'T8.7.N1': { EM37: 4, EM38: 3, EM39: 3 },
  'T8.7.N2': { EM40: 4, EM41: 3, EM42: 3 },
  'T8.7.N3': { EM43: 3, EM44: 2, EM45: 3, EM46: 2 },
  'T8.8.N1': { EM47: 4, EM48: 3, EM49: 3 },
  'T8.8.N2': { EM50: 4, EM51: 3, EM52: 3 },
  'T8.8.N3': { EM53: 3, EM54: 3, EM55: 4 },
  'T8.9.N1': { EM56: 4, EM57: 3, EM58: 3 },
  'T8.9.N2': { EM59: 4, EM60: 3, EM61: 3 },
};

/** The semantic answer of a question: three in a row at most (the engine's rule; sheet: "máximo três"). */
const answerRunOk = (questions: readonly V2Question[]) =>
  longestRun(questions.map((q) => rightAnswerKey(q.question))) <= 3;

/** The scale of a question (by the name it tells), when it tells one. */
function scaleOfQuestion(q: V2Question['question']): ScaleId | undefined {
  const named =
    'scale' in q && q.scale && typeof q.scale === 'object'
      ? q.scale
      : q.kind === 'find' && 'scale' in q.prompt && q.prompt.scale
        ? q.prompt.scale
        : q.kind === 'place' && 'scale' in q.prompt
          ? q.prompt.scale
          : undefined;
  return named ? scaleOfName(named) : undefined;
}

/**
 * T8.4.N2 and T8.5.N2: one EM24 and one EM28 of the scale just before (Sol, Fá), the rest of the
 * current one; EM24 of the current scale covers its signs (Ré: degrees 3 and 7; Si♭: 4 and the
 * tonic again at the octave), in different questions. N1: EM24 covers the scale's sign at least once.
 */
function buildingPrepare(scale: ScaleId, previous?: ScaleId) {
  return (random: Random, slots: readonly PlannedSlot<Family>[]): T8Extra[] => {
    const signs = ALTERED_DEGREES[scale].filter((d) => d > 1);
    const naturals = shuffle(
      random,
      [2, 3, 4, 5, 6, 7].filter((d) => !signs.includes(d)),
    );
    const em24 = slots.flatMap((s, i) => (s.id === 'EM24' ? [i] : []));
    const em28 = slots.flatMap((s, i) => (s.id === 'EM28' ? [i] : []));
    const extras: T8Extra[] = slots.map(() => ({ scale }));
    let current = shuffle(random, em24);
    if (previous) {
      const back = current.pop()!;
      extras[back] = { scale: previous, degree: ALTERED_DEGREES[previous].find((d) => d > 1)! };
      extras[shuffle(random, em28)[0]!] = { scale: previous };
    }
    // the signs first, then natural degrees
    const degrees = [...signs, ...naturals];
    current = shuffle(random, current);
    current.forEach((slot, i) => (extras[slot] = { scale, degree: degrees[i]! }));
    return extras;
  };
}

/** T8.6.N2: EM34 in turn Dó, Sol, Ré, Fá, Si♭ by round; every scale twice in each round. */
function descendingPrepare(random: Random, slots: readonly PlannedSlot<Family>[], round: number): T8Extra[] {
  const whole = T8_SCALES[round % T8_SCALES.length]!;
  const rest = shuffle(random, [...T8_SCALES, ...T8_SCALES.filter((s) => s !== whole)]);
  return slots.map((s) => ({ scale: s.id === 'EM34' ? whole : rest.pop()! }));
}

/**
 * T8.7: each family split between the clefs (its odd question on one side or the other), five on
 * each when the recipe has two odd counts, as all three do.
 */
function clefPrepare(random: Random, slots: readonly PlannedSlot<Family>[]): T8Extra[] {
  const byFamily = new Map<string, number[]>();
  slots.forEach((s, i) => byFamily.set(s.id, [...(byFamily.get(s.id) ?? []), i]));
  const extras: T8Extra[] = slots.map(() => ({}));
  let oddToTreble = random() < 0.5;
  for (const places of byFamily.values()) {
    const order = shuffle(random, places);
    order.forEach((slot, i) => {
      const half = Math.floor(order.length / 2);
      const clef = i < half ? 'treble' : i < 2 * half ? 'bass' : oddToTreble ? 'treble' : 'bass';
      extras[slot] = { clef };
    });
    if (order.length % 2 === 1) oddToTreble = !oddToTreble;
  }
  return extras;
}

/** T8.7: "ao menos um acidente e uma natural em ambas [as claves] na rodada", five on each. */
function clefCheck(questions: readonly V2Question[]): boolean {
  const targets = questions.map((q) => staffTarget(q.question));
  const clefs = questions.map((q) => clefOfQuestion(q.question));
  const five = clefs.filter((c) => c === 'treble').length === 5 && clefs.filter((c) => c === 'bass').length === 5;
  return (
    five &&
    (['treble', 'bass'] as const).every(
      (clef) => targets.some((t) => t?.clef === clef && t.signed) && targets.some((t) => t?.clef === clef && !t.signed),
    )
  );
}

/** The clef a question of T8.7 is written on. */
function clefOfQuestion(q: V2Question['question']): 'treble' | 'bass' | undefined {
  if (q.kind === 'pitch') {
    const v = q.visual ?? q.options.map((o) => (o.kind === 'card' ? o.visual : undefined)).find(Boolean);
    return v && (v.type === 'staff' || v.type === 'staffRun') ? v.clef : undefined;
  }
  if (q.kind === 'find' && q.prompt.type === 'staff') return q.prompt.clefSign ?? 'treble';
  if (q.kind === 'place') return q.clefSign ?? 'treble';
  if (q.kind === 'scaleSequence') return q.staff?.clef;
  return undefined;
}

/** T8.3: "ao menos três tônicas por receita". */
const threeTonics = (questions: readonly V2Question[]) =>
  new Set(questions.map((q) => scaleOfQuestion(q.question) ?? tonicOfRun(q.question))).size >= 3;

/** The tonic of a scale given whole, when the question names none (EM20, EM21, EM22). */
function tonicOfRun(q: V2Question['question']): string | undefined {
  if (q.kind === 'notePairs') return q.run?.[0] ? `${q.run[0].note.letter}${q.run[0].note.accidental}` : undefined;
  if (q.kind === 'pitch' && q.visual?.type === 'run') {
    const notes = q.visual.notes;
    const low = q.direction === 'down' ? notes.at(-1) : notes[0];
    return low ? `${low.note.letter}${low.note.accidental}` : undefined;
  }
  return undefined;
}

/** The rules of a round of a level the families alone cannot keep. */
const LEVEL_CHECKS: Readonly<Record<string, (questions: readonly V2Question[]) => boolean>> = {
  'T8.3.N1': threeTonics,
  'T8.3.N2': threeTonics,
  'T8.7.N1': clefCheck,
  'T8.7.N2': clefCheck,
  'T8.7.N3': clefCheck,
};

const PREPARE: Readonly<Record<string, LevelSpec['prepare']>> = {
  'T8.4.N1': buildingPrepare('G'),
  'T8.4.N2': buildingPrepare('D', 'G'),
  'T8.5.N1': buildingPrepare('F'),
  'T8.5.N2': buildingPrepare('Bb', 'F'),
  'T8.6.N2': descendingPrepare,
  'T8.7.N1': clefPrepare,
  'T8.7.N2': clefPrepare,
  'T8.7.N3': clefPrepare,
};

/** A regular level: each family records the dimension of the level. */
function regular(objective: string): LevelSpec {
  const families = T8_FAMILIES[objective]!;
  const check = LEVEL_CHECKS[objective];
  const prepare = PREPARE[objective];
  return {
    objective,
    objectiveCompetencies: T8_OBJECTIVE_COMPETENCIES[objective]!,
    evidencedByAll: [],
    recipe: Object.entries(T8_RECIPES[objective]!).map(([id, count]) => ({ family: families[id]!, id, count })),
    ...(prepare ? { prepare } : {}),
    check: (questions) => answerRunOk(questions) && (check?.(questions) ?? true),
  };
}

/** The scale of a review source ("Sol"), as the YAML writes it. */
const SCALE_OF_NAME: Readonly<Record<string, ScaleId>> = { Dó: 'C', Sol: 'G', Ré: 'D', Fá: 'F', 'Si♭': 'Bb' };

/** One question of a review variant (`review.A[]` of the YAML). */
interface ReviewSource {
  readonly family: string;
  readonly origin: string;
  /** The scale of the source ("Sol"), or the scales it draws from with the origin of each. */
  readonly scale?: string;
  readonly byScale?: Readonly<Record<string, string>>;
}

/** The sources of the final review (YAML `review`): A Sol/Fá, B Ré/Si♭, C one of each by draw. */
export const T8_REVIEW_SOURCES: Readonly<Record<'A' | 'B' | 'C', readonly ReviewSource[]>> = {
  A: [
    { family: 'EM01', origin: 'T8.1.N1' },
    { family: 'EM10', origin: 'T8.2.N2' },
    { family: 'EM18', origin: 'T8.3.N1' },
    { family: 'EM27', origin: 'T8.4.N1', scale: 'Sol' },
    { family: 'EM24', origin: 'T8.5.N1', scale: 'Fá' },
    { family: 'EM31', origin: 'T8.6.N1' },
    { family: 'EM40', origin: 'T8.7.N2' },
    { family: 'EM47', origin: 'T8.8.N1' },
    { family: 'EM60', origin: 'T8.9.N2' },
    { family: 'EM53', origin: 'T8.8.N3' },
  ],
  B: [
    // EM05, not EM04 (T8-CS1): EM04 has one question only, and a failed B is played again with new items
    { family: 'EM05', origin: 'T8.1.N2' },
    { family: 'EM13', origin: 'T8.2.N2' },
    { family: 'EM20', origin: 'T8.3.N1' },
    { family: 'EM24', origin: 'T8.4.N2', scale: 'Ré' },
    { family: 'EM27', origin: 'T8.5.N2', scale: 'Si♭' },
    { family: 'EM34', origin: 'T8.6.N2' },
    { family: 'EM44', origin: 'T8.7.N3' },
    { family: 'EM50', origin: 'T8.8.N2' },
    { family: 'EM57', origin: 'T8.9.N1' },
    { family: 'EM54', origin: 'T8.8.N3' },
  ],
  C: [
    { family: 'EM03', origin: 'T8.1.N1' },
    { family: 'EM12', origin: 'T8.2.N2' },
    { family: 'EM22', origin: 'T8.3.N2' },
    { family: 'EM25', origin: 'T8.4', byScale: { Sol: 'T8.4.N1', Ré: 'T8.4.N2' } },
    { family: 'EM28', origin: 'T8.5', byScale: { Fá: 'T8.5.N1', 'Si♭': 'T8.5.N2' } },
    { family: 'EM30', origin: 'T8.6.N1' },
    { family: 'EM46', origin: 'T8.7.N3' },
    { family: 'EM53', origin: 'T8.8.N3' },
    { family: 'EM61', origin: 'T8.9.N2' },
    { family: 'EM55', origin: 'T8.8.N3' },
  ],
};

/** A family of the review as its origin draws it, with the scale the source fixes. */
function reviewFamily(source: ReviewSource): RecipeLine<Family> {
  const { family: id, scale, byScale } = source;
  if (byScale) {
    // C: one of the two scales by draw; the origin follows the scale drawn (`origin_by_scale`)
    const scales = Object.keys(byScale).map((n) => SCALE_OF_NAME[n]!);
    const choose: ScaleChoice = ({ state }) => scales[Math.floor(state.random() * scales.length)]!;
    const origins = Object.fromEntries(Object.entries(byScale).map(([n, origin]) => [SCALE_OF_NAME[n]!, origin]));
    const base = id === 'EM25' ? EM25(choose, true) : EM28(choose);
    const family: Family = {
      ...recorded('C20.b')(base),
      originOf: (q) => origins[scaleOfQuestion(q)!]!,
    };
    return { family, id, count: 1 };
  }
  const origin = source.origin;
  if (scale) {
    const s = fixed(SCALE_OF_NAME[scale]!);
    const base = id === 'EM24' ? EM24(s) : id === 'EM27' ? scalePath('EM27', s) : undefined;
    if (!base) throw new Error(`T8 review has no scale for ${id}`);
    return { family: recorded(T8_OBJECTIVE_COMPETENCIES[origin]![0]!)(base), id, count: 1, origin };
  }
  const family = T8_FAMILIES[origin]?.[id];
  if (!family) throw new Error(`T8 has no family ${origin}/${id}`);
  return { family, id, count: 1, origin };
}

const reviewRecipe = (variant: 'A' | 'B' | 'C') => T8_REVIEW_SOURCES[variant].map(reviewFamily);

/** The variants of the final review, in the order they are played (D11: A, B, C). */
export const T8_FINAL_VARIANTS = ['A', 'B', 'C'] as const;

/** T8.10.N1: one variant per good round; a round under 8 plays it again, new. Three good rounds. */
const REVIEW: LevelSpec = {
  objective: 'T8.10.N1',
  objectiveCompetencies: [],
  evidencedByAll: [],
  originCompetencies: T8_OBJECTIVE_COMPETENCIES,
  recipe: reviewRecipe('A'),
  variants: T8_FINAL_VARIANTS.map(reviewRecipe),
  check: answerRunOk,
};

const levelsOf = (part: Exclude<keyof typeof T8_OBJECTIVES, 'T8.10'>) => T8_OBJECTIVES[part].map(([id]) => regular(id));

/** The levels of each part of T8. */
export const T8_V2: Readonly<Record<string, readonly LevelSpec[]>> = {
  'T8.1': levelsOf('T8.1'),
  'T8.2': levelsOf('T8.2'),
  'T8.3': levelsOf('T8.3'),
  'T8.4': levelsOf('T8.4'),
  'T8.5': levelsOf('T8.5'),
  'T8.6': levelsOf('T8.6'),
  'T8.7': levelsOf('T8.7'),
  'T8.8': levelsOf('T8.8'),
  'T8.9': levelsOf('T8.9'),
  'T8.10': [REVIEW],
};
