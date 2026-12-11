/**
 * Intervals and degrees.
 *
 * An interval has two numbers: how many letters it moves (steps) and how many
 * semitones it spans. That is what guarantees the right spelling: from C, a minor
 * third moves 2 letters and 3 semitones, so it is E♭, never D♯.
 *
 * Degrees follow the Brazilian chord notation: "3" is a major third, "b3" a minor
 * third, "5" a perfect fifth, "#5" an augmented fifth, "b7" a minor seventh,
 * "7" a major seventh, "bb7" a diminished seventh.
 */

import { type Accidental, type Note, LETTERS, letterIndex, letterSemitones, mod } from './notes';

export interface Interval {
  /** How many letters the interval moves: 0 = unison, 2 = third, 4 = fifth... */
  readonly steps: number;
  /** How many semitones the interval spans. */
  readonly semitones: number;
}

/** Semitones of the major or perfect interval of each number (1 to 13). */
const BASE: Record<number, number> = {
  1: 0,
  2: 2,
  3: 4,
  4: 5,
  5: 7,
  6: 9,
  7: 11,
  8: 12,
  9: 14,
  10: 16,
  11: 17,
  12: 19,
  13: 21,
};

/** Numbers whose reference interval is perfect (the others are major). */
const PERFECT = new Set([1, 4, 5, 8, 11, 12]);

/** Parses a degree such as "b3", "#5", "bb7", "9" or "#11" into an interval. */
export function degree(label: string): Interval {
  const match = /^(bb|b|##|#)?(\d{1,2})$/.exec(label.replace(/♭/g, 'b').replace(/♯/g, '#'));
  if (!match) throw new Error(`Invalid degree: "${label}"`);
  const number = Number(match[2]);
  const base = BASE[number];
  if (base === undefined) throw new Error(`Invalid degree: "${label}"`);
  const shift = { '': 0, b: -1, bb: -2, '#': 1, '##': 2 }[match[1] ?? ''] ?? 0;
  return { steps: number - 1, semitones: base + shift };
}

/** Degree label of an interval, up to the seventh: "b3", "5", "#5", "b7"... */
export function intervalLabel(interval: Interval): string {
  const steps = mod(interval.steps, 7);
  const number = steps + 1;
  const base = BASE[number] ?? 0;
  let diff = mod(interval.semitones, 12) - base;
  if (diff > 6) diff -= 12;
  if (diff < -6) diff += 12;
  return (diff > 0 ? '#'.repeat(diff) : 'b'.repeat(-diff)) + number;
}

/** The note an interval above the given note, with the right spelling. */
export function transpose(n: Note, interval: Interval): Note {
  const letter = LETTERS[mod(letterIndex(n.letter) + interval.steps, 7)]!;
  const target = letterSemitones(n.letter) + n.accidental + interval.semitones;
  let accidental = mod(target - letterSemitones(letter), 12);
  if (accidental > 6) accidental -= 12;
  if (accidental < -2 || accidental > 2) {
    throw new Error(`Impossible spelling: ${n.letter}${n.accidental} + ${interval.steps}/${interval.semitones}`);
  }
  return { letter, accidental: accidental as Accidental };
}

/** Interval from one note up to another, within an octave. */
export function intervalBetween(from: Note, to: Note): Interval {
  const steps = mod(letterIndex(to.letter) - letterIndex(from.letter), 7);
  const semitones = mod(
    letterSemitones(to.letter) + to.accidental - (letterSemitones(from.letter) + from.accidental),
    12,
  );
  return { steps, semitones };
}

/** Degree of a note relative to another: degreeBetween(C, Eb) === "b3". */
export function degreeBetween(from: Note, to: Note): string {
  return intervalLabel(intervalBetween(from, to));
}

export type Quality = 'perfect' | 'major' | 'minor' | 'augmented' | 'diminished';

/**
 * Quality of a degree, to name the interval ("minor third", "perfect fifth").
 * The spelled-out names live in the translation files; here only the classification.
 */
export function degreeQuality(label: string): Quality {
  const match = /^(bb|b|##|#)?(\d{1,2})$/.exec(label);
  if (!match) throw new Error(`Invalid degree: "${label}"`);
  const accidental = match[1] ?? '';
  const perfect = PERFECT.has(Number(match[2]));
  if (accidental === '') return perfect ? 'perfect' : 'major';
  if (accidental === 'b') return perfect ? 'diminished' : 'minor';
  if (accidental === 'bb') return 'diminished';
  return 'augmented';
}
