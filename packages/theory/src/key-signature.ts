/**
 * Armaduras de clave (T9): what a key signature is, where its signs are written, and how a note
 * written under it sounds (sheet `docs/trilha/T9-armaduras-de-clave/FICHA.md`, "Notação,
 * resolução e alcance").
 *
 * Four things stay apart, as the sheet asks:
 * - the **key signature** itself: the altered names, in the order they are written (Fá♯, Dó♯),
 *   a map from a letter to its alteration in every octave (`keyAlteration`);
 * - **where its signs are drawn**: a ♯ or a ♭ at a place of the staff (`KeySignSymbol`), which
 *   depends on the clef (`conventionalPlace`); a drawn sign has a name only through its place
 *   (`symbolName`), so a sign copied to the same place of the other clef is another name;
 * - the **written note**: letter, octave and the sign printed before it (`WrittenNote`);
 * - the **pitch it sounds** (`resolveBars`), read from the bar's own signs first and the key
 *   signature after. The major scale a key signature corresponds to is not the key of a piece:
 *   nothing here infers a tonality.
 */
import { type PrintedSign, type WrittenNote, accidentalOfSign } from './accidentals';
import { majorScaleNotes } from './major-scale';
import type { Accidental, Letter, Note } from './notes';
import {
  type Clef,
  type PitchedNote,
  diatonicIndex,
  diatonicShift,
  midiOf,
  noteAtStep,
  parsePitchedNote,
  pitchedNote,
  staffPosition,
} from './staff';

/** The two signs of a key signature. */
export const KEY_SIGNS = ['sharp', 'flat'] as const;
export type KeySign = (typeof KEY_SIGNS)[number];

/** The order of the sharps: Fá Dó Sol Ré Lá Mi Si. Only the first two are assessed in T9. */
export const SHARP_ORDER: readonly Letter[] = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
/** The order of the flats: Si Mi Lá Ré Sol Dó Fá. Only the first two are assessed in T9. */
export const FLAT_ORDER: readonly Letter[] = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];

/** The order of a sign's letters. */
export const orderOf = (sign: KeySign): readonly Letter[] => (sign === 'sharp' ? SHARP_ORDER : FLAT_ORDER);

/** The accidental a key sign gives (♯ +1, ♭ −1). */
export const accidentalOfKeySign = (sign: KeySign): 1 | -1 => (sign === 'sharp' ? 1 : -1);

/**
 * A key signature: the altered names in the order they are written (Ré maior: Fá♯, Dó♯). Empty: a
 * key signature with no signs (Dó maior), which is still a key signature, not a missing one.
 */
export type KeySignature = readonly Note[];

/**
 * The key signature of the major scale of a tonic, derived from the scale itself (the formula
 * T–T–ST–T–T–T–ST and the seven letters, `majorScaleNotes`): its altered names, put in the order of
 * the sharps or of the flats. Sol → Fá♯; Ré → Fá♯ Dó♯; Fá → Si♭; Si♭ → Si♭ Mi♭; Dó → none.
 */
export function keySignatureOf(tonic: Note): Note[] {
  const altered = majorScaleNotes(tonic).filter((n) => n.accidental !== 0);
  if (altered.some((n) => Math.abs(n.accidental) !== 1)) throw new Error('no double signs in a key signature');
  const sharp = altered.every((n) => n.accidental === 1);
  if (!sharp && !altered.every((n) => n.accidental === -1)) throw new Error('a key signature has one kind of sign');
  const order = sharp ? SHARP_ORDER : FLAT_ORDER;
  return [...altered].sort((a, b) => order.indexOf(a.letter) - order.indexOf(b.letter));
}

/**
 * The alteration a key signature gives a letter in every octave while it holds: Fá under Fá♯ is
 * +1 (Fá4, Fá5, Fá3 alike), a letter it does not name is 0. The time signature never changes it.
 */
export function keyAlteration(key: KeySignature, letter: Letter): Accidental {
  return key.find((n) => n.letter === letter)?.accidental ?? 0;
}

/** True when the signs are the first ones of one order, all of the same kind (Fá♯ Dó♯; Si♭ Mi♭; none). */
export function isConventionalKey(key: KeySignature): boolean {
  if (key.length === 0) return true;
  const sign = key[0]!.accidental === 1 ? 'sharp' : key[0]!.accidental === -1 ? 'flat' : undefined;
  if (!sign) return false;
  const order = orderOf(sign);
  return key.every((n, i) => n.accidental === accidentalOfKeySign(sign) && n.letter === order[i]);
}

/** True when two key signatures have the same names in the same order. */
export const sameKey = (a: KeySignature, b: KeySignature): boolean =>
  a.length === b.length && a.every((n, i) => n.letter === b[i]!.letter && n.accidental === b[i]!.accidental);

/**
 * A sign of a key signature as it is drawn: ♯ or ♭ on a place of the staff, in steps above the
 * bottom line (the 5th line is 8, the space above it 9). Its name comes from its place and the clef
 * (`symbolName`); the order of a list of them is the order they are written, left to right.
 */
// a type, not an interface: answers carry it, and Prisma stores them as JSON objects
export type KeySignSymbol = {
  readonly sign: KeySign;
  readonly step: number;
};

/**
 * Where each sign is written on the treble clef, by the convention the sheet teaches (YAML
 * `posicoes_convencionais`, the first ones; the rest of each order is a reference only):
 * sharps Fá5 Dó5 Sol5 Ré5 Lá4 Mi5 Si4, flats Si4 Mi5 Lá4 Ré5 Sol4 Dó5 Fá4.
 */
const TREBLE_PLACES: Readonly<Record<KeySign, Readonly<Partial<Record<Letter, string>>>>> = {
  sharp: { F: 'F5', C: 'C5', G: 'G5', D: 'D5', A: 'A4', E: 'E5', B: 'B4' },
  flat: { B: 'B4', E: 'E5', A: 'A4', D: 'D5', G: 'G4', C: 'C5', F: 'F4' },
};

const signOfNote = (n: Note): KeySign => {
  if (n.accidental === 1) return 'sharp';
  if (n.accidental === -1) return 'flat';
  throw new Error(`no key sign for ${n.letter}${n.accidental}`);
};

/**
 * The written place (a natural letter and octave) of a sign of a key signature on a clef, by the
 * convention taught: Fá♯ on the 5th line of the treble clef (Fá5) and on the 4th line of the bass
 * clef (Fá3); Si♭ on the 3rd line of the treble clef (Si4) and on the 2nd of the bass clef (Si2).
 * The bass clef is the treble one two octaves (14 letters) lower.
 */
export function conventionalPlace(name: Note, clef: Clef): PitchedNote {
  const text = TREBLE_PLACES[signOfNote(name)][name.letter];
  if (!text) throw new Error(`no place for ${name.letter}`);
  const treble = parsePitchedNote(text);
  return clef === 'treble' ? treble : diatonicShift(treble, -14);
}

/** The signs of a key signature drawn by the convention on a clef, in their order. */
export function keySymbols(key: KeySignature, clef: Clef): KeySignSymbol[] {
  return key.map((name) => ({
    sign: signOfNote(name),
    step: staffPosition(conventionalPlace(name, clef), clef).step,
  }));
}

/** The name a drawn sign gives: the letter of its place and its sign (♯ on the 5th line of the treble clef: Fá♯). */
export function symbolName(symbol: KeySignSymbol, clef: Clef): Note {
  return { letter: noteAtStep(symbol.step, clef).note.letter, accidental: accidentalOfKeySign(symbol.sign) };
}

/** The key signature drawn signs give, in their order (whatever their places). */
export const keyOfSymbols = (symbols: readonly KeySignSymbol[], clef: Clef): Note[] =>
  symbols.map((s) => symbolName(s, clef));

/** True when a drawn sign is on the place the convention gives its name on this clef. */
export function isConventionalSymbol(symbol: KeySignSymbol, clef: Clef): boolean {
  const name = symbolName(symbol, clef);
  return staffPosition(conventionalPlace(name, clef), clef).step === symbol.step;
}

/** True when drawn signs are a conventional key signature: the order of the convention, each on its place. */
export const isConventionalDrawing = (symbols: readonly KeySignSymbol[], clef: Clef): boolean =>
  isConventionalKey(keyOfSymbols(symbols, clef)) && symbols.every((s) => isConventionalSymbol(s, clef));

/** A rest in a bar: time without a sound. It never clears the signs of the bar. */
export interface WrittenRest {
  readonly rest: true;
}

/** A note or a rest of a written bar. */
export type WrittenEvent = WrittenNote | WrittenRest;

export const isRest = (event: WrittenEvent): event is WrittenRest => 'rest' in event;

/**
 * The pitch each written event sounds (null for a rest), bar by bar, under a key signature (sheet,
 * "Estado local"):
 * - the state of a bar starts empty, keyed by the written place (letter and octave): another
 *   octave of the same letter is another place;
 * - a new attack with a printed sign sets the state of its place to that alteration, absolutely
 *   (♮ natural, ♭ flat, ♯ sharp; never added to the key signature's);
 * - a new attack without a sign takes the state of its place, or else the key signature;
 * - a rest clears nothing; the bar line clears the state;
 * - a note tied from the one before keeps its pitch (no new attack) and changes no state, so it
 *   never carries a sign of the old bar into the new one: a later attack in the new bar reads the
 *   key signature again.
 * `bars` holds each bar's events in order. An empty key signature is `[]`.
 */
export function resolveBars(
  bars: readonly (readonly WrittenEvent[])[],
  key: KeySignature = [],
): (PitchedNote | null)[] {
  const out: (PitchedNote | null)[] = [];
  for (const bar of bars) {
    const state = new Map<string, Accidental>();
    for (const event of bar) {
      if (isRest(event)) {
        out.push(null);
        continue;
      }
      if (event.tiedFromPrevious) {
        const previous = out.at(-1);
        if (!previous || previous.note.letter !== event.letter || previous.octave !== event.octave) {
          throw new Error('a tie joins a note to the next one of the same place');
        }
        if (event.sign !== 'none') throw new Error('a tied continuation has no sign of its own');
        out.push(previous);
        continue;
      }
      const place = `${event.letter}${event.octave}`;
      const printed = accidentalOfSign(event.sign);
      if (printed !== undefined) state.set(place, printed);
      out.push(pitchedNote(event.letter, event.octave, state.get(place) ?? keyAlteration(key, event.letter)));
    }
  }
  return out;
}

/**
 * The pitches of written bars that have notes only (T7.6, T9): `resolveBars` without rests. With no
 * key signature, the convention of T7 (no key signature, one voice, one staff).
 */
export function effectivePitches(bars: readonly (readonly WrittenNote[])[], key: KeySignature = []): PitchedNote[] {
  return resolveBars(bars, key).map((p) => {
    if (!p) throw new Error('a written note always sounds');
    return p;
  });
}

/**
 * The sign to print before a new attack so it sounds `target`, writing as little as possible: none
 * when the place already sounds it (the bar's state at the place, `held`, or else the key
 * signature), else the sign of its alteration (♮ for a natural). Fá♯4 under Sol maior: none;
 * Fá4 under Sol maior: ♮.
 */
export function minimalSign(target: PitchedNote, key: KeySignature, held?: Accidental): PrintedSign {
  const sounding = held ?? keyAlteration(key, target.note.letter);
  if (sounding === target.note.accidental) return 'none';
  switch (target.note.accidental) {
    case 0:
      return 'natural';
    case 1:
      return 'sharp';
    case -1:
      return 'flat';
    default:
      throw new Error('no double signs in T9');
  }
}

/** The written places a clef uses in the trail since T9 (sheet: treble Lá3–Dó6, bass Dó2–Mi4). */
export const WRITTEN_RANGE: Readonly<Record<Clef, { readonly low: PitchedNote; readonly high: PitchedNote }>> = {
  treble: { low: pitchedNote('A', 3), high: pitchedNote('C', 6) },
  bass: { low: pitchedNote('C', 2), high: pitchedNote('E', 4) },
};

/** The sounds these places play and the keyboard shows: Dó2 (36) to Dó6 (84). */
export const SOUND_RANGE = { low: 36, high: 84 } as const;

/**
 * True when a note can be written and played on the trail: its place (the letter and octave, the sign
 * apart) in the range of its clef, and its sound in `SOUND_RANGE`. Dó♭2 is written on a place of the
 * bass clef, but sounds 35: refused. Dó♯6 sounds 85: refused.
 */
export function writableAndPlayable(note: PitchedNote, clef: Clef): boolean {
  const { low, high } = WRITTEN_RANGE[clef];
  const place = diatonicIndex(note);
  const midi = midiOf(note);
  return (
    place >= diatonicIndex(low) && place <= diatonicIndex(high) && midi >= SOUND_RANGE.low && midi <= SOUND_RANGE.high
  );
}
