/**
 * T9 · Armaduras de clave: the two kinds of question T9 adds (sheet
 * `docs/trilha/T9-armaduras-de-clave/FICHA.md`, "Mecânicas e geração"). Everything else T9 asks
 * goes through the kinds of earlier stages (`pitch`, `find`, `place`, `scaleSequence`, `listen`),
 * extended with a key signature. The music is in `@clube/theory` (`key-signature.ts`).
 *
 * - `keySignature` (Ponha na pauta, AC31–AC36): a key signature written sign by sign on an empty
 *   staff. Nothing tells how many signs or in which order: no slots, any number of ♯ and ♭ on any
 *   line or space, moved, removed, reordered and undone before "Pronto"; an empty key signature is
 *   sent with its own button. Graded by the sheet's rule P (`gradeKeySignature`).
 * - `keyPairs` (Pares, AC03, AC11, AC18, AC27): three cards linked to three, one each (a key
 *   signature to its number of signs, to its major scale; a marked region to its function).
 */
import {
  type Clef,
  type KeySignSymbol,
  type Note,
  type ScaleMode,
  type TimeSignature,
  type WrittenNote,
  type IntervalClass,
  isConventionalSymbol,
  keyOfSymbols,
  keySymbols,
} from '@clube/theory';
import type { ChordSymbol, SymbolContext } from '../chord/questions';
import type { NoteName } from '../pitch/questions';

/**
 * A staff of T9 with its header and isolated notes (no time, no bar: attacks one by one, never a
 * melody in time). The order of the header is clef, key signature, time signature; an empty key
 * signature draws no sign.
 * - `notes`: written notes, each with the sign printed before it (none for most of them);
 * - `time`: a time signature written after the key signature (AC01, where the parts are told apart);
 * - `marked`: the note outlined; `numbered`: each note numbered from 1 under it (AC05);
 * - `regions`: numbers written under parts of the staff (AC01, AC03): the clef, the key signature,
 *   the time signature and the local sign of the first note. The numbers are drawn so the place of
 *   the key signature never tells its number.
 */
export interface KeyStaff {
  readonly clef: Clef;
  readonly signs: readonly KeySignSymbol[];
  readonly notes: readonly WrittenNote[];
  readonly time?: TimeSignature;
  readonly marked?: number;
  readonly numbered?: boolean;
  readonly regions?: KeyRegions;
}

/** The numbers under the parts of a staff (AC01, AC03). */
export interface KeyRegions {
  readonly clef?: number;
  readonly key?: number;
  readonly time?: number;
  readonly local?: number;
}

/** What a `keySignature` question asks; each has its own text. */
export const KEY_SIGNATURE_ASKS = [
  'build', // [AC31, AC33] "Escreva a armadura de Ré maior na clave de sol"
  'complete', // [AC32, AC34] "Complete a armadura de Ré maior": its first sign is given
  'convert', // [AC35, AC36] "Escreva esta armadura na clave de fá"
] as const;
export type KeySignatureAsk = (typeof KEY_SIGNATURE_ASKS)[number];

/** A key signature as drawn: a clef and its signs, in the order written. */
export interface DrawnKey {
  readonly clef: Clef;
  readonly signs: readonly KeySignSymbol[];
}

/**
 * Ponha na pauta of T9: a key signature written on the staff of `clef`. `given` is a first sign
 * already written (AC32, AC34), fixed, never counted; `source` the key signature to convert, on the
 * other clef (AC35, AC36). The answer is the signs the student wrote after `given`, in order
 * (`{ keySigns }`), an empty list for an empty key signature confirmed as such.
 */
export interface KeySignatureQuestion {
  readonly kind: 'keySignature';
  readonly index: number;
  readonly ask: KeySignatureAsk;
  readonly clef: Clef;
  /** The major scale whose key signature is asked (build and complete). */
  readonly scale?: NoteName;
  /** T11 (EMN16): the mode of `scale`; without it, major. */
  readonly mode?: ScaleMode;
  readonly source?: DrawnKey;
  readonly given?: readonly KeySignSymbol[];
  /** The whole key signature, `given` included, by the convention taught. Secret until the answer. */
  readonly answer: readonly KeySignSymbol[];
}

const sameSymbol = (a: KeySignSymbol, b: KeySignSymbol) => a.sign === b.sign && a.step === b.step;
const nameKey = (n: Note) => `${n.letter}${n.accidental}`;

/**
 * The sheet's rule P (T9.5; `ITENS-DE-REFERENCIA.md` K15, K16):
 * - ✓ the set, the order and the places of the convention, exactly;
 * - ✗ an empty key signature when one is asked, any sign when the empty one is, a sign whose name is
 *   not in the key signature, more signs than it has, or nothing written for the only sign to write
 *   (a given first sign never counts);
 * - ~ every name right but the order or a place wrong; one complete sign (name and place) of a
 *   key signature of two with nothing given; or, with one sign to write, its letter right with the
 *   wrong sign, or its name right on a place that is not the convention's.
 */
export function gradeKeySignature(q: KeySignatureQuestion, written: readonly KeySignSymbol[]) {
  const given = q.given ?? [];
  const drawn = [...given, ...written];
  const target = q.answer;
  if (target.length === 0) return written.length === 0 ? 'correct' : 'wrong';
  if (written.length === 0) return 'wrong';
  if (drawn.length === target.length && drawn.every((s, i) => sameSymbol(s, target[i]!))) return 'correct';
  const names = keyOfSymbols(drawn, q.clef).map(nameKey);
  const wanted = keyOfSymbols(target, q.clef).map(nameKey);
  const movable = target.length - given.length;
  if (drawn.length > target.length) return 'wrong';
  if (movable === 1 && written.length === 1) {
    // the only sign to write: its letter right with the other sign, or its name off its place
    const want = target[given.length]!;
    const wantName = keyOfSymbols([want], q.clef)[0]!;
    const sign = written[0]!;
    const name = keyOfSymbols([sign], q.clef)[0]!;
    if (name.letter === wantName.letter && name.accidental !== wantName.accidental) return 'partial';
    if (nameKey(name) === nameKey(wantName) && !isConventionalSymbol(sign, q.clef)) return 'partial';
  }
  if (names.some((n) => !wanted.includes(n)) || new Set(names).size !== names.length) return 'wrong';
  // every name, in another order or on another place
  if (drawn.length === target.length) return 'partial';
  // one complete sign of two, nothing given
  if (given.length === 0 && target.length === 2 && drawn.length === 1) {
    return target.some((t) => sameSymbol(t, drawn[0]!)) ? 'partial' : 'wrong';
  }
  return 'wrong';
}

/** True when an answer fits the question: signs on places of the staff (a space below to one above). */
export const keySignatureFits = (written: readonly KeySignSymbol[]): boolean =>
  written.length <= 7 &&
  written.every(
    (s) => (s.sign === 'sharp' || s.sign === 'flat') && Number.isInteger(s.step) && s.step >= -1 && s.step <= 9,
  );

/** The signs of the conventional key signature of some names on a clef (helper of the generators). */
export const drawnKey = (names: readonly Note[], clef: Clef): DrawnKey => ({ clef, signs: keySymbols(names, clef) });

/** A card of Pares of T9. */
export type KeyCard =
  /** A key signature drawn on a small staff (the clef with it). */
  | { readonly kind: 'key'; readonly clef: Clef; readonly signs: readonly KeySignSymbol[] }
  /** A number of signs ("0", "1", "2"). */
  | { readonly kind: 'count'; readonly value: number }
  /** A scale by its tonic, major unless `mode` says (T11: "Mi menor"). */
  | { readonly kind: 'scale'; readonly tonic: NoteName; readonly mode?: ScaleMode }
  /** A number marked on the staff shown above the cards (AC03). */
  | { readonly kind: 'mark'; readonly value: number }
  /** What a part of the staff does (AC03). */
  | { readonly kind: 'function'; readonly value: KeyFunction }
  /** T10 (IN21, IN30, IN56): a class of interval ("4ª justa"). */
  | { readonly kind: 'interval'; readonly interval: IntervalClass }
  /** T10 (IN21, IN30): a distance ("5 semitons"). */
  | { readonly kind: 'semitones'; readonly value: number }
  /** T12 (TR07, TR12): the name of a note, and its letter. */
  | { readonly kind: 'name'; readonly name: NoteName }
  | { readonly kind: 'letter'; readonly name: NoteName }
  /** T12 (TR70): a chord symbol. */
  | { readonly kind: 'symbol'; readonly symbol: ChordSymbol };

/**
 * What each part of the staff does (AC03): the clef gives the names and pitches of the places; the
 * key signature alters names for the whole stretch; a local sign alters a note in its bar.
 */
export const KEY_FUNCTIONS = ['reference', 'fixed', 'local'] as const;
export type KeyFunction = (typeof KEY_FUNCTIONS)[number];

/** What a `keyPairs` question asks; each has its own text. */
export const KEY_PAIRS_ASKS = [
  'regionFunction', // [AC03] "Ligue cada número ao que essa parte faz"
  'keyCount', // [AC11, AC18] "Ligue cada armadura ao número de sinais"
  'keyScale', // [AC27] "Ligue cada armadura à sua escala maior correspondente"
  // T10
  'classDistance', // [IN21, IN30] "Ligue cada intervalo à sua distância"
  'inversions', // [IN56] "Ligue cada intervalo à sua inversão"
  // T11
  'relatives', // [EMN12] "Ligue cada escala maior à sua relativa menor"
  // T12
  'noteLetters', // [TR07, TR12] "Ligue cada nota à sua letra"
  'sameChord', // [TR70] "Ligue cada cifra à forma que o Clube usa"
] as const;
export type KeyPairsAsk = (typeof KEY_PAIRS_ASKS)[number];

/**
 * Pares of T9: three cards on the left linked to three on the right, a bijection. AC03 shows a staff
 * with three numbered parts (`regions`: the numbers of the clef, of the key signature and of a local
 * sign, in this order) and links each number to a function. ✓ 3 links, ~ 1, ✗ 0.
 */
export interface KeyPairsQuestion {
  readonly kind: 'keyPairs';
  readonly index: number;
  readonly ask: KeyPairsAsk;
  readonly left: readonly KeyCard[];
  readonly right: readonly KeyCard[];
  /** AC03: the staff the numbers are on (`regions`: clef, key signature and local sign). */
  readonly staff?: KeyStaff;
  /** TR70: what the material says of the symbols on the cards. */
  readonly context?: SymbolContext;
  /** For each card on the left, the position of its partner on the right. Secret until the answer. */
  readonly matches: readonly number[];
}
