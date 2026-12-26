/**
 * Tom e semitom (T7): distances between pitches, the signs printed before a note, enharmonic
 * spellings and the effect of an accidental inside a bar.
 *
 * Three things stay apart, as the sheet asks (`docs/trilha/T7-tom-e-semitom/FICHA.md`, "Modelo
 * musical interno"): the written note (letter and octave, its place on the staff), the sign printed
 * before it (none, ♯, ♭, ♮) and the pitch it sounds (`midiOf`, 12-TET). A pitch never replaces a
 * spelling: Dó♯4 and Ré♭4 sound the same and are different notes; Si♯4 sounds as Dó5.
 */
import { type Accidental, type Letter, LETTERS, letterIndex, letterSemitones, mod } from './notes';
import { type PitchedNote, midiOf, pitchedNote } from './staff';

/** The sign printed before a note: none, sustenido, bemol, bequadro. No double signs in T7. */
export const PRINTED_SIGNS = ['none', 'sharp', 'flat', 'natural'] as const;
export type PrintedSign = (typeof PRINTED_SIGNS)[number];

/** The accidental a printed sign gives the note (♮ gives the natural, 0); none gives no new one. */
export function accidentalOfSign(sign: PrintedSign): Accidental | undefined {
  switch (sign) {
    case 'sharp':
      return 1;
    case 'flat':
      return -1;
    case 'natural':
      return 0;
    case 'none':
      return undefined;
  }
}

/** The sign that writes an accidental of T7 (♯, ♭) or, for a natural, none (an isolated natural note). */
export function signOfAccidental(accidental: number): PrintedSign {
  if (accidental === 1) return 'sharp';
  if (accidental === -1) return 'flat';
  if (accidental === 0) return 'none';
  throw new Error(`T7 has no sign for the accidental ${accidental}`);
}

/** Semitones from a to b: positive when b is higher. The pitch, never the spelling. */
export const semitonesBetween = (a: PitchedNote, b: PitchedNote): number => midiOf(b) - midiOf(a);

/**
 * The size of a distance as T7.7 classifies it: the same pitch, a semitone, a tone, or more than a
 * tone. Its direction is apart: −2 and +2 are both a tone.
 */
export const DISTANCE_CLASSES = ['same', 'semitone', 'tone', 'more'] as const;
export type DistanceClass = (typeof DISTANCE_CLASSES)[number];

export function distanceClass(semitones: number): DistanceClass {
  const size = Math.abs(semitones);
  return size === 0 ? 'same' : size === 1 ? 'semitone' : size === 2 ? 'tone' : 'more';
}

/** Two spellings of the same pitch (Fá♯4 and Sol♭4; Si♯4 and Dó5): the same sound, different notes. */
export function areEnharmonicPitches(a: PitchedNote, b: PitchedNote): boolean {
  const sameSpelling =
    a.octave === b.octave && a.note.letter === b.note.letter && a.note.accidental === b.note.accidental;
  return !sameSpelling && midiOf(a) === midiOf(b);
}

/**
 * The kind of a semitone by its spelling (T7.8): chromatic when the letter stays (Dó–Dó♯),
 * diatonic when it changes (Dó–Ré♭, Mi–Fá, Si–Dó). Undefined when the two do not measure exactly one
 * semitone: Dó♯–Ré♭ is the same pitch (enharmonic), never a semitone.
 */
export type SemitoneKind = 'chromatic' | 'diatonic';

export function semitoneKind(a: PitchedNote, b: PitchedNote): SemitoneKind | undefined {
  if (Math.abs(semitonesBetween(a, b)) !== 1) return undefined;
  return a.note.letter === b.note.letter ? 'chromatic' : 'diatonic';
}

/** Semitones between two natural notes next to each other going up: Mi–Fá and Si–Dó 1, the others 2. */
export const naturalStep = (letter: Letter): 1 | 2 => (letter === 'E' || letter === 'B' ? 1 : 2);

/**
 * The simple spellings of a key (natural, one ♯ or one ♭), the natural first: 60 is Dó4 and
 * Si♯3; 61 is Dó♯4 and Ré♭4; 64 is Mi4 and Fá♭4. Never a double sign.
 */
export function simpleSpellings(midi: number): PitchedNote[] {
  const spellings: PitchedNote[] = [];
  for (const accidental of [0, 1, -1] as const) {
    for (const letter of LETTERS) {
      if (mod(letterSemitones(letter) + accidental, 12) !== mod(midi, 12)) continue;
      // the octave of the letter: Si♯ is written an octave below the Dó it sounds as
      const octave = Math.floor((midi - letterSemitones(letter) - accidental) / 12) - 1;
      const spelled = pitchedNote(letter, octave, accidental);
      if (midiOf(spelled) === midi) spellings.push(spelled);
    }
  }
  return spellings;
}

/** The simple spelling of a key with this letter, if a single sign reaches it (61 with Ré is Ré♭4). */
export function spellWithLetter(midi: number, letter: Letter): PitchedNote | undefined {
  return simpleSpellings(midi).find((p) => p.note.letter === letter);
}

/** The letter `steps` names away, going up or down the order (Si + 1 is Dó). */
export const letterAfter = (letter: Letter, steps: number): Letter => LETTERS[mod(letterIndex(letter) + steps, 7)]!;

/**
 * A note written on a staff in a bar (T7.6): its place (letter and octave), the sign printed before
 * it, and whether it continues the previous note through a tie (no new attack).
 */
export interface WrittenNote {
  readonly letter: Letter;
  readonly octave: number;
  readonly sign: PrintedSign;
  /** Tied from the previous note (the continuation of the same sound, across a bar or not). */
  readonly tiedFromPrevious?: boolean;
}

/**
 * The pitch each written note sounds, by the convention of T7 (no key signature, one voice, one
 * staff): a printed sign holds for the later notes of the same place (letter and octave) in the
 * same bar, until another sign or the bar line; a new sign replaces the old one (never adds); ♮
 * gives the natural; another octave is not touched. A note tied from the previous one keeps its
 * pitch and does not change the state of the bar: a new attack after it reads the bar's own state.
 * `bars` holds each bar's notes in order.
 */
export function effectivePitches(bars: readonly (readonly WrittenNote[])[]): PitchedNote[] {
  const out: PitchedNote[] = [];
  for (const bar of bars) {
    const state = new Map<string, Accidental>();
    for (const written of bar) {
      const previous = out.at(-1);
      if (written.tiedFromPrevious) {
        if (!previous || previous.note.letter !== written.letter || previous.octave !== written.octave) {
          throw new Error('a tie joins notes of the same place');
        }
        // the bank of T7 never prints a sign on a tied continuation (sheet, "Estado por compasso")
        if (written.sign !== 'none') throw new Error('a tied continuation has no new sign in T7');
        out.push(previous);
        continue;
      }
      const place = `${written.letter}${written.octave}`;
      const printed = accidentalOfSign(written.sign);
      if (printed !== undefined) state.set(place, printed);
      out.push(pitchedNote(written.letter, written.octave, state.get(place) ?? 0));
    }
  }
  return out;
}

/** The keys of a path (T7.10): from the start, each step added to the last arrival (not to the start). */
export function pathKeys(start: number, steps: readonly number[]): number[] {
  const keys: number[] = [];
  let at = start;
  for (const step of steps) {
    if (step === 0) throw new Error('a step of a path is never zero');
    at += step;
    keys.push(at);
  }
  return keys;
}

/**
 * Which steps of a path were taken right, each measured from the key the student chose before (the
 * start for the first): one mistake does not hide the right steps after it (sheet, "Caminho das
 * notas"). `keys` are the keys tapped, one per step.
 */
export function pathStepsRight(start: number, steps: readonly number[], keys: readonly number[]): boolean[] {
  return steps.map((step, i) => {
    const from = i === 0 ? start : keys[i - 1];
    const to = keys[i];
    return from !== undefined && to !== undefined && to - from === step;
  });
}
