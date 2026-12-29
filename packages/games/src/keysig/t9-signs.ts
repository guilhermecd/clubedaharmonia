/**
 * T9.2 · Sustenidos and T9.3 · Bemóis (sheet `docs/trilha/T9-armaduras-de-clave/FICHA.md`; families
 * AC09–AC15 for the sharps and AC16–AC22, the same in turn, for the flats). Only the first two signs
 * of each order are assessed (Fá♯ Dó♯; Si♭ Mi♭); the whole order is a reference shown, never asked
 * from memory. No scale is named before T9.4.
 *
 * - AC09/AC16 which signs a key signature has; AC10/AC17 the line or space of one of them;
 * - AC11/AC18 (Pares) the key signatures of 0, 1 and 2 signs to their number;
 * - AC12/AC19 the same key signature on the other clef (its names kept, its places changed);
 * - AC13/AC20 (Monte a sequência) the two signs in the order written;
 * - AC14/AC21 the sign missing from the order, with the rest of the order shown;
 * - AC15/AC22 (Ache o erro) the key signature written wrong: order, place, a sign alone that never
 *   comes alone, signs mixed.
 */
import {
  type Clef,
  conventionalPlace,
  FLAT_ORDER,
  type KeySign,
  type KeySignSymbol,
  type Letter,
  noteAtStep,
  otherClef,
  pitchedNote,
  SHARP_ORDER,
  staffPosition,
} from '@clube/theory';
import { clefInTurn, evenly } from '../drawing';
import { pitchQuestion, spotQuestion } from '../pitch/pitch-question';
import type { PitchOption, PitchWord } from '../pitch/questions';
import { shuffle } from '../random';
import type { ScaleItem } from '../scale/questions';
import { scaleSequence } from '../scale/scale-sequence';
import type { ScaleId } from '../scale/scales';
import type { Family, FamilyDraw } from '../v2/rounds';
import type { KeyPairsQuestion } from './questions';
import { signsOf } from './signatures';
import { keyStaff } from './t9-common';
import type { KeyChoice } from './t9-function';

/** The two key signatures of a sign assessed in T9, of one sign and of two. */
const KEYS: Readonly<Record<KeySign, readonly [ScaleId, ScaleId]>> = { sharp: ['G', 'D'], flat: ['F', 'Bb'] };
const ORDER: Readonly<Record<KeySign, readonly Letter[]>> = { sharp: SHARP_ORDER, flat: FLAT_ORDER };
const OTHER: Readonly<Record<KeySign, KeySign>> = { sharp: 'flat', flat: 'sharp' };
const accidentalOf = (sign: KeySign) => (sign === 'sharp' ? 1 : -1);

/** The family code of each sign (sharps AC09–AC15, flats AC16–AC22). */
const code = (sign: KeySign, sharp: number) => `AC${String(sign === 'sharp' ? sharp : sharp + 7).padStart(2, '0')}`;

/** A name with a key sign, as a pitched note (octave never shown). */
const signed = (letter: Letter, sign: KeySign) => pitchedNote(letter, 4, accidentalOf(sign));

/** A drawn sign at the conventional place of a name on a clef. */
const symbolOf = (letter: Letter, sign: KeySign, clef: Clef): KeySignSymbol => ({
  sign,
  step: staffPosition(conventionalPlace({ letter, accidental: accidentalOf(sign) }, clef), clef).step,
});

/** The word of a place of the staff (a line or a space counted from the bottom; the space above). */
export function placeWord(step: number): PitchWord {
  if (step === 9) return 'spaceAbove';
  if (step < 0 || step > 8) throw new Error(`no word for the place ${step}`);
  return (step % 2 === 0 ? `line${step / 2 + 1}` : `space${(step + 1) / 2}`) as PitchWord;
}

/** The right option at `want`, the others shuffled around it. */
function around<T>(input: FamilyDraw, right: T, others: readonly T[]): T[] {
  const rest = shuffle(input.state.random, others);
  return [...rest.slice(0, input.want), right, ...rest.slice(input.want)];
}

const runKey = (notes: readonly { note: { letter: string; accidental: number } }[]) =>
  notes.map((n) => `${n.note.letter}${n.note.accidental}`).join(',');

/** AC09/AC16: "Que sustenidos tem esta armadura?": sets of names, the copied place's name among them. */
export const whichSigns = (sign: KeySign, keyOf: KeyChoice): Family => ({
  id: code(sign, 9),
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const key = keyOf(input);
    const clef = clefInTurn(state, code(sign, 9));
    const [first, second, third] = ORDER[sign];
    const signs = signsOf(key, clef);
    const right = signs.length === 1 ? [signed(first!, sign)] : [signed(first!, sign), signed(second!, sign)];
    // the name the first sign's place has on the other clef: the place read, not the name
    const copied = noteAtStep(signs[0]!.step, otherClef(clef)).note.letter;
    const pool = [
      [signed(copied, sign)],
      [signed(second!, sign)],
      [signed(first!, sign)],
      [signed(first!, sign), signed(second!, sign)],
      [signed(first!, sign), signed(third!, sign)],
      [signed(third!, sign)],
    ].filter((set) => runKey(set) !== runKey(right));
    const others = [...new Map(pool.map((set) => [runKey(set), set])).values()].slice(0, 3);
    const options = around<PitchOption>(
      input,
      { kind: 'run', notes: right },
      others.map((notes) => ({ kind: 'run', notes })),
    );
    const ask = sign === 'sharp' ? 'whichSharps' : 'whichFlats';
    return pitchQuestion(state, ask, { type: 'keyStaff', ...keyStaff(clef, key) }, options, want);
  },
});

/**
 * AC10/AC17: "Em que linha ou espaço está o Fá♯ desta armadura?": its place, the place of the same
 * sign on the other clef, and the places next to it.
 */
export const signPlace = (sign: KeySign, keyOf: KeyChoice): Family => ({
  id: code(sign, 10),
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const key = keyOf(input);
    const clef = clefInTurn(state, code(sign, 10));
    const signs = signsOf(key, clef);
    const which = evenly(
      state,
      `${code(sign, 10)}:which:${key}`,
      signs.map((_, i) => i),
    );
    const letter = ORDER[sign][which]!;
    const step = signs[which]!.step;
    const otherStep = symbolOf(letter, sign, otherClef(clef)).step;
    const candidates = [otherStep, step - 1, step + 1, step - 2, step + 2].filter(
      (s) => s !== step && s >= 0 && s <= 9,
    );
    const others = [...new Set(candidates.map(placeWord))].slice(0, 3);
    const options = around<PitchOption>(
      input,
      { kind: 'word', value: placeWord(step) },
      others.map((value) => ({ kind: 'word', value })),
    );
    return pitchQuestion(state, 'signPlace', { type: 'keyStaff', ...keyStaff(clef, key) }, options, want, {
      note: signed(letter, sign),
    });
  },
});

/** AC11/AC18 (Pares): the key signatures of 0, 1 and 2 signs, each on a clef, to "0", "1" and "2". */
export const signCounts = (sign: KeySign): Family => ({
  id: code(sign, 11),
  game: 'pairs',
  draw: ({ state }): KeyPairsQuestion => {
    const keys = shuffle(state.random, ['C', ...KEYS[sign]] as const);
    const counts = shuffle(state.random, [0, 1, 2]);
    return {
      kind: 'keyPairs',
      index: state.index,
      ask: 'keyCount',
      left: keys.map((key) => {
        const clef = clefInTurn(state, code(sign, 11));
        return { kind: 'key', clef, signs: signsOf(key, clef) };
      }),
      right: counts.map((value) => ({ kind: 'count', value })),
      matches: keys.map((key) => counts.indexOf(signsOf(key, 'treble').length)),
    };
  },
});

const drawingKey = (signs: readonly KeySignSymbol[]) => signs.map((s) => `${s.sign}${s.step}`).join(',');

/**
 * AC12/AC19: "Qual é esta mesma armadura na outra clave?": the key signature on the other clef; the
 * places copied (other names), its signs in the other order, the other sign alone, or the name on a
 * place that is not the convention's.
 */
export const otherClefKey = (sign: KeySign, keyOf: KeyChoice): Family => ({
  id: code(sign, 12),
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const key = keyOf(input);
    const clef = clefInTurn(state, code(sign, 12));
    const target = otherClef(clef);
    const right = signsOf(key, target);
    const copied = signsOf(key, clef);
    const [first, second] = ORDER[sign];
    const candidates: KeySignSymbol[][] = [
      copied,
      [symbolOf(second!, sign, target)],
      right.length === 2 ? [right[1]!, right[0]!] : [symbolOf(first!, sign, target), symbolOf(second!, sign, target)],
      right.map((s) => ({ ...s, step: s.step + 7 <= 9 ? s.step + 7 : s.step - 7 })),
      right.length === 2 ? [right[0]!] : [{ sign: OTHER[sign], step: right[0]!.step }],
    ];
    const seen = new Set([drawingKey(right)]);
    const others = candidates.filter((c) => {
      const k = drawingKey(c);
      const ok = !seen.has(k) && c.every((s) => s.step >= -1 && s.step <= 9);
      if (ok) seen.add(k);
      return ok;
    });
    const options = around<PitchOption>(
      input,
      { kind: 'key', clef: target, signs: right },
      others.slice(0, 3).map((signs) => ({ kind: 'key', clef: target, signs })),
    );
    return pitchQuestion(state, 'sameKeyOtherClef', { type: 'keyStaff', ...keyStaff(clef, key) }, options, want);
  },
});

/**
 * AC13/AC20 (Monte a sequência): the first two signs of the order put in place from four cards (the
 * two, the third of the order, the first of the other sign). No key signature shown.
 */
export const signOrder = (sign: KeySign): Family => ({
  id: code(sign, 13),
  game: 'sequence',
  draw: ({ state }) => orderSequence(state, sign),
});

/** Two places for the first two signs of an order, from a bank of four (shared by AC25). */
export function orderSequence(state: FamilyDraw['state'], sign: KeySign, scale?: ScaleId) {
  const [first, second, third] = ORDER[sign];
  const card = (letter: Letter, s: KeySign): ScaleItem => ({ kind: 'name', note: signed(letter, s) });
  const rights = [card(first!, sign), card(second!, sign)];
  const bank = shuffle(state.random, [...rights, card(third!, sign), card(ORDER[OTHER[sign]][0]!, OTHER[sign])]);
  return scaleSequence(
    state,
    {
      ask: 'signOrder',
      ...(scale ? { scale: { letter: scale[0] as Letter, sign: scale === 'Bb' ? 'flat' : 'none' } } : {}),
      direction: 'up',
      slots: [null, null],
      bank,
      reusable: false,
    },
    rights,
  );
}

/**
 * AC14/AC21: the whole order shown as a reference with one of its first two names missing; "Qual
 * falta?": the right name, the other of the first two, the third, and the right letter with the
 * other sign.
 */
export const orderGap = (sign: KeySign): Family => ({
  id: code(sign, 14),
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const order = ORDER[sign];
    const gap = evenly(state, `${code(sign, 14)}:gap`, [0, 1]);
    const right = signed(order[gap]!, sign);
    const others = [
      signed(order[1 - gap]!, sign),
      signed(order[2]!, sign),
      pitchedNote(order[gap]!, 4, sign === 'sharp' ? -1 : 1),
    ];
    const options = around<PitchOption>(
      input,
      { kind: 'name', name: { letter: right.note.letter, sign } },
      others.map((p) => ({
        kind: 'name',
        name: { letter: p.note.letter, sign: p.note.accidental === 1 ? 'sharp' : 'flat' },
      })),
    );
    const notes = order.map((l, i) => (i === gap ? null : signed(l, sign)));
    return pitchQuestion(state, 'orderGap', { type: 'run', notes }, options, want, {
      sign,
    });
  },
});

/** The ways a key signature of these signs can be written wrong (one mistake each). */
function wrongDrawings(sign: KeySign, clef: Clef): KeySignSymbol[][] {
  const [first, second] = ORDER[sign];
  const one = symbolOf(first!, sign, clef);
  const two = symbolOf(second!, sign, clef);
  const other = symbolOf(first!, sign, otherClef(clef));
  const out: KeySignSymbol[][] = [
    // the order inverted
    [two, one],
    // the second sign alone (it never comes without the first)
    [two],
    // the place of the other clef copied (another name on this clef)
    [{ sign, step: other.step }],
    // the first sign on the other place of its letter (not the convention's)
    [{ sign, step: one.step + 7 <= 9 ? one.step + 7 : one.step - 7 }],
    // signs mixed
    [one, symbolOf(ORDER[OTHER[sign]][0]!, OTHER[sign], clef)],
  ];
  return out.filter((d) => d.every((s) => s.step >= -1 && s.step <= 9));
}

/**
 * AC15/AC22 (Ache o erro): four key signatures of these signs, three written by the convention on
 * one clef or the other, one with a mistake (order, place, a sign alone, signs mixed).
 */
export const wrongKey = (sign: KeySign): Family => ({
  id: code(sign, 15),
  game: 'spot',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const combos = shuffle(
      state.random,
      KEYS[sign].flatMap((key) => (['treble', 'bass'] as const).map((clef) => ({ key, clef }))),
    ).slice(0, 3);
    const card = (clef: Clef, signs: readonly KeySignSymbol[]): PitchOption => ({
      kind: 'card',
      visual: { type: 'keyStaff', ...keyStaff(clef, signs) },
      claim: { type: 'none' },
    });
    const clef = clefInTurn(state, code(sign, 15));
    const kinds = wrongDrawings(sign, clef);
    const wrong =
      kinds[
        evenly(
          state,
          `${code(sign, 15)}:mistake:${clef}`,
          kinds.map((_, i) => i),
        )
      ]!;
    return spotQuestion(
      state,
      'wrongKey',
      want,
      card(clef, wrong),
      combos.map(({ key, clef: c }) => card(c, signsOf(key, c))),
    );
  },
});

export { KEYS as SIGN_KEYS, ORDER as SIGN_ORDER };
