/**
 * T8 · Escala maior, v1.1 (consolidation of 21/12/2026, approved on 27/12/2026): how each family of
 * the 22 levels is drawn (sheet `docs/trilha/T8-escala-maior/FICHA.md`; the recipes and the review
 * come from its `CONFIGURACAO.yaml`).
 * The families are in `t8-order.ts`, `t8-structure.ts`, `t8-degrees.ts`, `t8-build.ts`,
 * `t8-staff.ts`, `t8-listen.ts` and `t8-music.ts`; the correspondence with the sheet is in the
 * stage's `IMPLEMENTACAO.md`.
 *
 * Evidence (`EVIDENCIAS-POR-FAMILIA.md`): each question records only the dimension of C20 of the
 * level it comes from (C20.a–f are dimensions of one competency, not new ones). The complementary
 * ones (C17/C18/C19, C08/C09, C01/C02/C06/C07 "somente se exigidas") wait for V1, as in T7.
 * The modality is the first of the evidence table ("visual/conceitual" is visual).
 */
import { type Random, shuffle } from '../random';
import type { PlannedSlot, RecipeLine } from '../recipe';
import { T8_SHEET } from '../trail/generated/t8';
import type { SheetLine } from '../trail/sheet';
import { competenciesFrom, levelsFrom, regularLevel, reviewLevel } from '../v2/from-sheet';
import { answerRunAtMost, recordedAs } from '../v2/level-rules';
import type { Family, LevelSpec, Modality, V2Question } from '../v2/rounds';
import { ALTERED_DEGREES, type ScaleId, scaleOfName, MAJOR_SCALES } from './scales';
import { EM24, EM25, EM28, scaleSegmentPath } from './t8-build';
import { EM18, EM19, EM20, EM21, EM22, EM23 } from './t8-degrees';
import { classify, compareWhole, EM49, EM50, EM51, EM52, EM55 } from './t8-listen';
import { EM56, EM57, EM58, EM59, EM60, EM61 } from './t8-music';
import {
  anyScale,
  buildScale,
  completeSegment,
  EM02,
  EM03,
  EM06,
  EM32,
  fixed,
  type ScaleChoice,
  scaleOrder,
  type T8Extra,
} from './t8-order';
import { EM37, EM38, EM39, EM40, EM41, EM42, EM45, EM46, spotWritten, staffTarget } from './t8-staff';
import { EM07, EM08, EM09, EM11, EM12, EM13, EM14, EM17, EM36, formulaChoice, scalePath } from './t8-structure';

/** The dimension of C20 of each regular level. */
export const T8_OBJECTIVE_COMPETENCIES = competenciesFrom(T8_SHEET);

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
    return recordedAs(family, { central: dimension, modality });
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

/** The semantic answer of a question: three in a row at most (the engine's rule; sheet: "máximo três"). */
const answerRunOk = answerRunAtMost(3);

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
  const whole = MAJOR_SCALES[round % MAJOR_SCALES.length]!;
  const rest = shuffle(random, [...MAJOR_SCALES, ...MAJOR_SCALES.filter((s) => s !== whole)]);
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

/** The scale of a review source ("Sol"), as the YAML writes it. */
const SCALE_OF_NAME: Readonly<Record<string, ScaleId>> = { Dó: 'C', Sol: 'G', Ré: 'D', Fá: 'F', 'Si♭': 'Bb' };

/** A family of the review as its origin draws it, with the scale the source fixes. */
function reviewLine({ id, count, origin = '', scale, originByScale }: SheetLine): RecipeLine<Family> {
  if (originByScale) {
    // C: one of the two scales by draw; the origin follows the scale drawn (`originByScale`)
    const scales = Object.keys(originByScale).map((n) => SCALE_OF_NAME[n]!);
    const choose: ScaleChoice = ({ state }) => scales[Math.floor(state.random() * scales.length)]!;
    const origins = Object.fromEntries(Object.entries(originByScale).map(([n, origin]) => [SCALE_OF_NAME[n]!, origin]));
    const base = id === 'EM25' ? EM25(choose, true) : EM28(choose);
    const family: Family = {
      ...recorded('C20.b')(base),
      originOf: (q) => origins[scaleOfQuestion(q)!]!,
    };
    return { family, id, count };
  }
  if (scale) {
    const s = fixed(SCALE_OF_NAME[scale]!);
    const base = id === 'EM24' ? EM24(s) : id === 'EM27' ? scalePath('EM27', s) : undefined;
    if (!base) throw new Error(`T8 review has no scale for ${id}`);
    return { family: recorded(T8_OBJECTIVE_COMPETENCIES[origin]![0]!)(base), id, count, origin };
  }
  const family = T8_FAMILIES[origin]?.[id];
  if (!family) throw new Error(`T8 has no family ${origin}/${id}`);
  return { family, id, count, origin };
}

/** The levels of each part of T8: the one without families of its own is the review. */
export const T8_V2 = levelsFrom(T8_SHEET, (level) => {
  const { objective } = level;
  const families = T8_FAMILIES[objective];
  if (!families) {
    return reviewLevel(level, (lines) => lines.map(reviewLine), T8_OBJECTIVE_COMPETENCIES, { check: answerRunOk });
  }
  const check = LEVEL_CHECKS[objective];
  const prepare = PREPARE[objective];
  return regularLevel(level, families, T8_OBJECTIVE_COMPETENCIES[objective]!, {
    ...(prepare ? { prepare } : {}),
    check: (questions) => answerRunOk(questions) && (check?.(questions) ?? true),
  });
});
