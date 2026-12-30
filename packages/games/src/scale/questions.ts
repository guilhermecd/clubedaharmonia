/**
 * T8 · Escala maior: Monte a sequência of names and of steps (sheet
 * `docs/trilha/T8-escala-maior/FICHA.md`, "Caminho, escrita e produção"). The music (the scales,
 * their steps, degrees and belonging) is in `@clube/theory` (`major-scale.ts`).
 *
 * One shape for every Monte a sequência of T8 (EM04, EM05, EM11, EM25, EM31, EM35, EM42, EM61):
 * places in a row, some given and fixed (they never count), the others filled from a bank. A place
 * is right by what is put in it (a name by its spelling, a step by its size), never by which card:
 * two cards with the same name are the same answer.
 */
import {
  belongsToMajor,
  type Clef,
  degreeNoteOf,
  type Inversion,
  midiOf,
  nearestPitchedNote,
  nextInRegister,
  pitchedNote,
  type PitchedNote,
  sameNote,
  scaleOfMode,
  type ScaleMode,
  type WrittenNote,
} from '@clube/theory';
import type { ChordSymbol } from '../chord/questions';
import type { KeyStaff } from '../keysig/questions';
import { accidentalOfName, pitchOfName } from '../pitch/names';
import type { NoteName, PitchPair } from '../pitch/questions';
import type { MeterScore } from '../rhythm/meter-questions';

/** What goes in a place: a name (its octave kept for the sound, never shown) or a step (1 ST, 2 T). */
export type ScaleItem =
  { readonly kind: 'name'; readonly note: PitchedNote } | { readonly kind: 'step'; readonly value: number };

/** What a Monte a sequência of T8 asks; each has its own text (the families in brackets). */
export const SCALE_SEQUENCE_ASKS = [
  'buildScale', // [EM04, EM31] "Monte Dó maior subindo a partir do Dó" (`scale`, `direction`)
  'completeSegment', // [EM05, EM35] "Complete o trecho de Dó maior subindo"
  'buildSteps', // [EM11] "Monte os passos da escala maior subindo"
  'spellScale', // [EM25] "Monte Fá maior a partir do Fá, com nome e sinal em cada casa"
  'readStaff', // [EM42] "Leia as notas da pauta e monte seus nomes em ordem"
  'melody', // [EM61] "Complete a melodia, sempre subindo, só com notas de Dó maior"
  // T9 (sheet v1.1)
  'signOrder', // [AC13, AC20, AC25] "Ponha os sinais na ordem em que a armadura os escreve"
  'scaleFromKey', // [AC28] "Monte a escala maior desta armadura a partir da tônica"
  'readKeyStaff', // [AC40] "Leia as notas com a armadura e monte seus nomes em ordem"
  'readContext', // [AC50] "Leia o compasso e monte, em ordem, o nome de cada nota"
  // T10
  'countNames', // [IN08] "Conte de Mi até Sol, subindo": every name passed, both ends included (`pair`)
  // T11 (`mode` says the form of `scale` in every ask)
  'thereAndBack', // [EMN29] "Complete a ida e a volta": up to the note of `turnsAt`, then down
  'motif', // [EMN44] "Complete o motivo com os graus pedidos" (`motif`): every right way is accepted
  // T12: the names of a triad from the bass up (`chord`: the symbol, when told)
  'triadLetters', // [TR05] "Complete a terça e a quinta deste acorde", names without signs
  'spellTriad', // [TR22, TR28, TR34] "Complete as notas de Em"
  'changeTriad', // [TR40] "Mude o que for preciso para chegar a Cm(♭5)" (`filled`)
  'orderInversion', // [TR50] "Ponha as notas de C na 2ª inversão" (`inversion`)
  'triadOfScale', // [TR64] "Monte a tríade que começa no Ré" (`scale`, `mode`)
] as const;
export type ScaleSequenceAsk = (typeof SCALE_SEQUENCE_ASKS)[number];

/** The asks whose places are the notes of a triad, from the bass up. */
export const TRIAD_ASKS: readonly ScaleSequenceAsk[] = [
  'triadLetters',
  'spellTriad',
  'changeTriad',
  'orderInversion',
  'triadOfScale',
];

/**
 * T11 (EMN44): what each empty place of a motif may hold, in degrees of its scale (1 to 7; 8 is the
 * upper tonic), and how the places relate: always going up (`rising`) or down (`falling`), each one
 * another degree than the one before (`changing`), or only the degrees (`free`). `from` is the
 * degree of the given first note.
 */
export const MOTIF_ORDERS = ['rising', 'falling', 'changing', 'free'] as const;
export interface MotifRule {
  readonly from: number;
  readonly places: readonly (readonly number[])[];
  readonly order: (typeof MOTIF_ORDERS)[number];
}

/**
 * Monte a sequência of T8. `slots` are the places in order, a given item or `null` (a place to
 * fill); `bank` the items to fill them with. The answer is the bank item put in each empty place,
 * in order (`{ order }`).
 *
 * - `reusable`: each bank item may go to many places (a bank of T and ST; of names and signs);
 *   without it, each card goes to one place only.
 * - `spelling` (EM25): the bank is every name with no sign, ♯ and ♭ (7 × 3), and the screen lets
 *   the letter and the sign be chosen apart; nothing tells how many signs the scale has.
 * - `melody` (EM61): every place right by the conditions, never by one answer (below).
 */
export interface ScaleSequenceQuestion {
  readonly kind: 'scaleSequence';
  readonly index: number;
  readonly ask: ScaleSequenceAsk;
  /** The tonic of the scale ("Monte Fá maior"). */
  readonly scale?: NoteName;
  /** T11: the mode of `scale`; without it, major. */
  readonly mode?: ScaleMode;
  readonly direction: 'up' | 'down';
  /** T11 (EMN29): the place of the highest note: the row goes up to it, then down. */
  readonly turnsAt?: number;
  /** T11 (EMN44): the conditions of the empty places. */
  readonly motif?: MotifRule;
  readonly slots: readonly (ScaleItem | null)[];
  readonly bank: readonly ScaleItem[];
  readonly reusable: boolean;
  readonly spelling?: boolean;
  /** EM42: the notes to read, on a staff without names (each a whole note with its sign, no bar). */
  readonly staff?: { readonly clef: Clef; readonly notes: readonly WrittenNote[] };
  /** T9 (AC28, AC40): a staff with a key signature (AC28: the key signature alone). */
  readonly keyStaff?: KeyStaff;
  /** T9 (AC50): whole bars under a key signature, with their own signs. */
  readonly score?: MeterScore;
  /** T10 (IN08): the two notes whose names are counted; the first is the given place. */
  readonly pair?: PitchPair;
  /** T12: the symbol of the triad to build, and the state asked for. */
  readonly chord?: ChordSymbol;
  readonly inversion?: Inversion;
  /** T12 (TR40): the bank item each place to fill starts with; any of them may be changed or kept. */
  readonly filled?: readonly number[];
  /** T12 (TR50): ~ with one place right (three cards never have only two in place). Secret. */
  readonly partialFromOne?: boolean;
  /** One right bank item for each empty place, in order (EM61: one of the right melodies). Secret. */
  readonly answer: readonly number[];
}

/** The key of an item: a name by its spelling (letter and sign; the octave apart), a step by its size. */
export const scaleItemKey = (item: ScaleItem): string =>
  item.kind === 'step' ? `step:${item.value}` : `name:${item.note.note.letter}${item.note.note.accidental}`;

/** How many places to fill. */
export const emptyPlaces = (q: Pick<ScaleSequenceQuestion, 'slots'>): number =>
  q.slots.filter((s) => s === null).length;

/** The row with the answer put in its empty places, in order. */
export function filledRow(q: Pick<ScaleSequenceQuestion, 'slots' | 'bank'>, order: readonly number[]): ScaleItem[] {
  let next = 0;
  return q.slots.map((slot) => slot ?? q.bank[order[next++]!]!);
}

/**
 * The notes a row sounds, in order (steps sound nothing). The names of the bank of names and signs
 * (`spelling`, EM25) carry no register (the same 21 cards serve every scale): each is put after the
 * note before it, the way the row goes, from the given first name (`nextInRegister`), so Sol maior
 * sounds Sol4 … Si4 Dó5 … Sol5 and never jumps back an octave. A row read from a staff (T9: AC40,
 * AC50) sounds each name in the octave written on the staff at its place, since one card of the
 * reusable bank serves the same name in any register (Sol2 and Sol3); its alteration stays the
 * card's. The names of a triad (T12) go up from the first one, each the nearest above. The other
 * rows sound the octaves their cards were drawn with.
 */
export function rowPitches(
  q: Pick<ScaleSequenceQuestion, 'slots' | 'bank' | 'direction' | 'spelling' | 'keyStaff' | 'score'> &
    Partial<Pick<ScaleSequenceQuestion, 'ask' | 'scale' | 'mode' | 'turnsAt' | 'motif'>>,
  order: readonly number[],
): PitchedNote[] {
  const names = filledRow(q, order).flatMap((item) => (item.kind === 'name' ? [item.note] : []));
  const written = writtenRow(q);
  if (written && written.length === names.length) {
    return names.map((name, i) =>
      name.note.letter === written[i]!.letter
        ? pitchedNote(name.note.letter, written[i]!.octave, name.note.accidental)
        : name,
    );
  }
  if (!q.spelling && !(q.ask && TRIAD_ASKS.includes(q.ask))) return names;
  if (q.motif) return motifPitches(q, names);
  const pitches: PitchedNote[] = [];
  names.forEach((name, i) => {
    const before = pitches.at(-1);
    const direction = q.turnsAt === undefined ? q.direction : i <= q.turnsAt ? 'up' : 'down';
    pitches.push(before ? nextInRegister(before, name.note, direction) : name);
  });
  return pitches;
}

/** The degree of its scale a name of a motif is at a place, among the ones allowed there. */
function motifDegree(
  q: Pick<ScaleSequenceQuestion, 'scale' | 'mode' | 'motif' | 'direction'>,
  i: number,
  n: PitchedNote,
) {
  if (!q.scale || !q.motif) throw new Error('a motif has its scale and its conditions');
  const tonic = pitchOfName(q.scale).note;
  return q.motif.places[i]!.find((d) => sameNote(degreeNoteOf(tonic, q.mode ?? 'major', d, q.direction), n.note));
}

/**
 * The register of the names of a motif: each allowed degree where the scale has it, from the given
 * first note; any other name, the nearest to the note before it.
 */
function motifPitches(
  q: Pick<ScaleSequenceQuestion, 'scale' | 'mode' | 'motif' | 'direction'>,
  names: readonly PitchedNote[],
): PitchedNote[] {
  const first = names[0]!;
  const tonic = pitchOfName(q.scale!).note;
  // the lower tonic of the scale the given note is in
  const low = [first.octave - 1, first.octave]
    .map((octave) => scaleOfMode({ note: tonic, octave }, q.mode ?? 'major'))
    .find((run) => midiOf(run[q.motif!.from - 1]!) === midiOf(first))!;
  const out = [first];
  names.slice(1).forEach((name, i) => {
    const degree = motifDegree(q, i, name);
    out.push(degree ? { ...low[degree - 1]!, note: name.note } : nearestPitchedNote(name.note, out.at(-1)!));
  });
  return out;
}

/**
 * EMN44 (sheet, "Catálogos de aplicação"): for each empty place, true when its name is a degree
 * allowed there, spelled as the form has it in that direction, and it keeps the order asked from the
 * place before it. A place after a wrong one is judged by its own degree alone.
 */
export function motifPlacesRight(q: ScaleSequenceQuestion, order: readonly number[]): boolean[] {
  const rule = q.motif;
  if (!rule) throw new Error('a motif has its conditions');
  let before: number | undefined = rule.from;
  return order.map((card, i) => {
    const item = q.bank[card];
    const degree = item?.kind === 'name' ? motifDegree(q, i, item.note) : undefined;
    const kept =
      degree !== undefined &&
      (before === undefined ||
        rule.order === 'free' ||
        (rule.order === 'rising' ? degree > before : rule.order === 'falling' ? degree < before : degree !== before));
    before = kept ? degree : undefined;
    return kept;
  });
}

/** True for the asks with many right answers: `answer` is one of them. */
export const hasManyAnswers = (q: Pick<ScaleSequenceQuestion, 'ask'>): boolean =>
  q.ask === 'melody' || q.ask === 'motif';

/** The letters and octaves written on the staff a row is read from (its notes, rests left out), if any. */
function writtenRow(q: Pick<ScaleSequenceQuestion, 'keyStaff' | 'score'>) {
  if (q.keyStaff && q.keyStaff.notes.length > 0) return q.keyStaff.notes;
  if (!q.score) return undefined;
  return q.score.notes.flatMap((n) =>
    n.rest || !n.pitch ? [] : [{ letter: n.pitch.note.letter, octave: n.pitch.octave }],
  );
}

/**
 * EM61 (sheet: "cada posição móvel verifica pertencimento e relação com anterior"; "condição de
 * chegada/extensão global separada"): for each empty place, true when its name is in the scale and
 * it goes the asked way from the note before it (given or chosen). The global condition is apart
 * (`melodyArrives`).
 */
export function melodyPlacesRight(q: ScaleSequenceQuestion, order: readonly number[]): boolean[] {
  const row = filledRow(q, order);
  const tonic = q.scale;
  if (!tonic) throw new Error('a melody of T8 has its scale');
  const right: boolean[] = [];
  row.forEach((item, i) => {
    if (q.slots[i] !== null) return;
    const before = row[i - 1];
    const ok =
      item.kind === 'name' &&
      before?.kind === 'name' &&
      belongsToMajor({ letter: tonic.letter, accidental: accidentalOfName(tonic) }, item.note.note) &&
      goesTheWay(q.direction, before.note, item.note);
    right.push(ok);
  });
  return right;
}

/** EM61: the global condition, the last note chosen goes the asked way to the given ending. */
export function melodyArrives(q: ScaleSequenceQuestion, order: readonly number[]): boolean {
  const row = filledRow(q, order);
  return row.every((item, i) => {
    const next = row[i + 1];
    if (q.slots[i + 1] === null || next === undefined || q.slots[i] !== null) return true;
    return item.kind === 'name' && next.kind === 'name' && goesTheWay(q.direction, item.note, next.note);
  });
}

const goesTheWay = (direction: 'up' | 'down', from: PitchedNote, to: PitchedNote) =>
  direction === 'up' ? midiOf(to) > midiOf(from) : midiOf(to) < midiOf(from);

/** Empty places right: by the item put there (EM61: by its conditions). */
export function scaleSequenceRight(q: ScaleSequenceQuestion, order: readonly number[]): number {
  if (q.ask === 'melody') return melodyPlacesRight(q, order).filter(Boolean).length;
  if (q.ask === 'motif') return motifPlacesRight(q, order).filter(Boolean).length;
  return q.answer.filter((card, i) => {
    const chosen = q.bank[order[i]!];
    return chosen !== undefined && scaleItemKey(chosen) === scaleItemKey(q.bank[card]!);
  }).length;
}

/**
 * ✓ every empty place (and, in EM61, the ending too); ~ at least half of the empty places (rounded
 * up), not all; ✗ the rest (sheet: "~ pelo menos teto(m/2) posições móveis válidas").
 */
export function gradeScaleSequence(q: ScaleSequenceQuestion, order: readonly number[]) {
  const right = scaleSequenceRight(q, order);
  const places = emptyPlaces(q);
  const whole = right === places && (q.ask !== 'melody' || melodyArrives(q, order));
  return whole ? 'correct' : right >= (q.partialFromOne ? 1 : Math.ceil(places / 2)) ? 'partial' : 'wrong';
}

/** True when the answer has an item of the bank for each empty place (each card once unless reusable). */
export function scaleSequenceFits(q: ScaleSequenceQuestion, order: readonly number[]): boolean {
  return (
    order.length === emptyPlaces(q) &&
    order.every((i) => Number.isInteger(i) && i >= 0 && i < q.bank.length) &&
    (q.reusable || new Set(order).size === order.length)
  );
}
