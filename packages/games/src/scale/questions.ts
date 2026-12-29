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
  type Clef,
  type PitchedNote,
  type WrittenNote,
  belongsToMajor,
  midiOf,
  nextInRegister,
  pitchedNote,
} from '@clube/theory';
import type { NoteName, PitchPair } from '../pitch/questions';
import type { KeyStaff } from '../keysig/questions';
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
] as const;
export type ScaleSequenceAsk = (typeof SCALE_SEQUENCE_ASKS)[number];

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
  readonly direction: 'up' | 'down';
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
 * card's. The other rows sound the octaves their cards were drawn with.
 */
export function rowPitches(
  q: Pick<ScaleSequenceQuestion, 'slots' | 'bank' | 'direction' | 'spelling' | 'keyStaff' | 'score'>,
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
  if (!q.spelling) return names;
  const pitches: PitchedNote[] = [];
  for (const name of names) {
    const before = pitches.at(-1);
    pitches.push(before ? nextInRegister(before, name.note, q.direction) : name);
  }
  return pitches;
}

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

const accidentalOfName = (name: NoteName): -1 | 0 | 1 => (name.sign === 'sharp' ? 1 : name.sign === 'flat' ? -1 : 0);

/** Empty places right: by the item put there (EM61: by its conditions). */
export function scaleSequenceRight(q: ScaleSequenceQuestion, order: readonly number[]): number {
  if (q.ask === 'melody') return melodyPlacesRight(q, order).filter(Boolean).length;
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
  return whole ? 'correct' : right >= Math.ceil(places / 2) ? 'partial' : 'wrong';
}

/** True when the answer has an item of the bank for each empty place (each card once unless reusable). */
export function scaleSequenceFits(q: ScaleSequenceQuestion, order: readonly number[]): boolean {
  return (
    order.length === emptyPlaces(q) &&
    order.every((i) => Number.isInteger(i) && i >= 0 && i < q.bank.length) &&
    (q.reusable || new Set(order).size === order.length)
  );
}
