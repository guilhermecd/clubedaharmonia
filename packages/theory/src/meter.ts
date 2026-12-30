/**
 * Meter (T6 · Compasso simples): time signatures, bars, the metric accents, ties and dots.
 *
 * Durations stay whole sixteenths (`rhythm.ts`), so a bar's sum never meets a rounding error. A
 * simple time signature says how many beats (`beats`) and which figure is one beat (`unit`, as a
 * fraction of the semibreve: 2 the mínima, 4 the semínima, 8 the colcheia); each beat divides in
 * two. The denominator is never a number of beats, and the semínima is the beat only when it is 4.
 */
import { type Figure, type RhythmSymbol, figureOfUnits, unitsOf } from './rhythm';
import type { PrintedSign } from './accidentals';
import { type PitchedNote, samePitchedNote } from './staff';

/** The unit of a simple time signature, as a fraction of the semibreve. */
export const METER_UNITS = [2, 4, 8] as const;
export type MeterUnit = (typeof METER_UNITS)[number];

/** Beats of the simple meters of T6: binary, ternary, quaternary. */
export const METER_BEATS = [2, 3, 4] as const;
export type MeterBeats = (typeof METER_BEATS)[number];

/** A simple time signature (fórmula de compasso): 3/4 is `{ beats: 3, unit: 4 }`. */
export interface TimeSignature {
  readonly beats: MeterBeats;
  readonly unit: MeterUnit;
}

/** How a time signature is written: two numbers, or the traditional signs C (4/4) and C cortado (2/2). */
export type MeterSign = 'numbers' | 'common' | 'cut';

export const timeSignature = (beats: MeterBeats, unit: MeterUnit = 4): TimeSignature => ({ beats, unit });

/** The three time signatures of the core of T6, binary to quaternary: 2/4, 3/4, 4/4. */
export const CORE_METERS: readonly TimeSignature[] = METER_BEATS.map((beats) => timeSignature(beats));

/** "3/4", for keys and texts. */
export const meterText = (ts: TimeSignature): string => `${ts.beats}/${ts.unit}`;

/** True when two time signatures are the same. */
export const sameMeter = (a: TimeSignature, b: TimeSignature): boolean => a.beats === b.beats && a.unit === b.unit;

/** Sixteenths of one beat: the figure the denominator names (16 / unit). */
export const beatUnitsOf = (ts: TimeSignature): number => 16 / ts.unit;

/** Sixteenths a bar holds: beats times the beat (2/4 = 8, 3/4 = 12, 4/4 = 16, 3/8 = 6, 2/2 = 16). */
export const measureUnits = (ts: TimeSignature): number => ts.beats * beatUnitsOf(ts);

/** The figure that is one beat (unidade de tempo): the mínima in /2, the semínima in /4, the colcheia in /8. */
export function beatFigure(ts: TimeSignature): Figure {
  const figure = figureOfUnits(beatUnitsOf(ts));
  if (!figure) throw new Error(`no figure is the beat of ${meterText(ts)}`);
  return figure;
}

/**
 * The one figure that fills a whole bar (unidade de compasso), when there is one without a dot:
 * semibreve in 4/4 and 2/2, mínima in 2/4, semínima in 2/8. Undefined otherwise (3/4 needs a dot).
 */
export const measureFigure = (ts: TimeSignature): Figure | undefined => figureOfUnits(measureUnits(ts));

/** Binary, ternary or quaternary, by the number of beats (never by the number of notes). */
export type MeterKind = 'binary' | 'ternary' | 'quaternary';
export const METER_KIND: Readonly<Record<MeterBeats, MeterKind>> = { 2: 'binary', 3: 'ternary', 4: 'quaternary' };

/** The weight of a beat in the bar: forte, meio-forte, fraco. A place in the group, not an order to play louder. */
export type Accent = 'strong' | 'medium' | 'weak';

/** The usual accents of a simple meter: F–f, F–f–f, F–f–m–f. */
export const METER_ACCENTS: Readonly<Record<MeterBeats, readonly Accent[]>> = {
  2: ['strong', 'weak'],
  3: ['strong', 'weak', 'weak'],
  4: ['strong', 'weak', 'medium', 'weak'],
};

/** The accent of every beat of `count` beats grouped in bars of `beats`. */
export const accentsOf = (beats: MeterBeats, count: number): Accent[] =>
  Array.from({ length: count }, (_, i) => METER_ACCENTS[beats][i % beats]!);

/**
 * A note or rest of a written bar. `tie` ties it to the next one (ligadura de prolongamento):
 * one attack for both, each keeping its own written length. `pitch` places it on a staff (the
 * condition of a tie is the same pitch, same spelling); a rhythm line has none.
 */
export interface MeterNote extends RhythmSymbol {
  readonly tie?: boolean;
  readonly pitch?: PitchedNote;
  /**
   * T7.6: the sign printed before the note (none, ♯, ♭, ♮). `pitch` is then only the written place
   * (letter and octave, accidental 0): what the note sounds comes from the state of its bar
   * (`effectivePitches`), never from the score, so the score does not tell the answer. Without it
   * (T6), the accidental of `pitch` is what is printed.
   */
  readonly sign?: PrintedSign;
  /** The other notes of a chord struck with `pitch`, the lowest first, each with its own accidental printed. */
  readonly above?: readonly PitchedNote[];
}

/** Sixteenths of a line of notes. */
export const notesUnits = (notes: readonly RhythmSymbol[]): number => notes.reduce((sum, n) => sum + unitsOf(n), 0);

/** Where each note starts, in sixteenths from the start of the line. */
export function startsOf(notes: readonly RhythmSymbol[]): number[] {
  let at = 0;
  return notes.map((n) => {
    const start = at;
    at += unitsOf(n);
    return start;
  });
}

/**
 * True when a curve between these two notes can be a tie: both sound, they are next to each
 * other, and they have the same pitch with the same spelling (or both no pitch, on a rhythm line).
 * Rests are never tied. (A curve between different pitches may be something else, out of T6.)
 */
export function canTie(a: MeterNote, b: MeterNote): boolean {
  if (a.rest || b.rest) return false;
  if (!a.pitch || !b.pitch) return !a.pitch && !b.pitch;
  return samePitchedNote(a.pitch, b.pitch);
}

/** One event as it sounds: from `start`, `length` sixteenths, an attack or a silence. */
export interface MeterEvent {
  readonly start: number;
  readonly length: number;
  readonly sound: boolean;
}

/**
 * What a line sounds like: a note tied to the next makes one event with both lengths (no second
 * attack, never a length counted twice); rests side by side are one silence. Throws on a tie that
 * cannot be (to a rest, to another pitch or at the end).
 */
export function meterEvents(notes: readonly MeterNote[]): MeterEvent[] {
  const events: MeterEvent[] = [];
  let at = 0;
  let tiedFromPrevious = false;
  notes.forEach((n, i) => {
    const length = unitsOf(n);
    const last = events.at(-1);
    if (tiedFromPrevious && last) events[events.length - 1] = { ...last, length: last.length + length };
    else if (n.rest && last && !last.sound) events[events.length - 1] = { ...last, length: last.length + length };
    else events.push({ start: at, length, sound: !n.rest });
    if (n.tie) {
      const next = notes[i + 1];
      if (!next || !canTie(n, next)) throw new Error(`the tie after note ${i} joins no note of the same pitch`);
    }
    tiedFromPrevious = Boolean(n.tie);
    at += length;
  });
  return events;
}

/**
 * The signature of a line (T6 "assinatura"): each attack with its start and length, then the end,
 * in sixteenths. Lines written differently that sound the same (a tie or a dot, two rests or one)
 * have the same signature.
 */
export function meterSignature(notes: readonly MeterNote[]): string {
  const attacks = meterEvents(notes)
    .filter((e) => e.sound)
    .map((e) => `${e.start}+${e.length}`);
  return `${attacks.join(',')}|${notesUnits(notes)}`;
}

/**
 * The notes split into bars of `capacity` sixteenths, when every bar line falls between two notes
 * and the line fills whole bars; undefined when a note would cross a bar line or a bar is left
 * short or too long. (A tie, not a longer note, carries a sound over a bar line.)
 */
export function splitMeasures<T extends RhythmSymbol>(notes: readonly T[], capacity: number): T[][] | undefined {
  const measures: T[][] = [];
  let current: T[] = [];
  let filled = 0;
  for (const n of notes) {
    filled += unitsOf(n);
    current.push(n);
    if (filled > capacity) return undefined;
    if (filled === capacity) {
      measures.push(current);
      current = [];
      filled = 0;
    }
  }
  return current.length === 0 && measures.length > 0 ? measures : undefined;
}

/**
 * Where a bar line can go after each note (1 is after the first): the places where the sum so far
 * is a whole number of bars. Used to check that a "Onde fica a barra?" has one answer.
 */
export function barPlaces(notes: readonly RhythmSymbol[], capacity: number): number[] {
  const places: number[] = [];
  let filled = 0;
  notes.forEach((n, i) => {
    filled += unitsOf(n);
    if (filled % capacity === 0 && i < notes.length - 1) places.push(i + 1);
  });
  return places;
}

/**
 * The beat each note starts on, from 0, and whether it starts exactly on it. Colcheias of one beat
 * share a beam (barra de ligação) when the lesson asks for it (T6 E5).
 */
export function beatOf(notes: readonly RhythmSymbol[], ts: TimeSignature): number[] {
  return startsOf(notes).map((start) => Math.floor(start / beatUnitsOf(ts)));
}

/**
 * The groups of beamed notes that keep each beat apart: indexes of the colcheias of every beat
 * with two or more of them (the usual grouping of T6 E5, one beam per beat). A rest breaks a group.
 */
export function beatBeams(notes: readonly RhythmSymbol[], ts: TimeSignature): number[][] {
  const beats = beatOf(notes, ts);
  const groups: number[][] = [];
  let current: number[] = [];
  const close = () => {
    if (current.length > 1) groups.push(current);
    current = [];
  };
  notes.forEach((n, i) => {
    const beamable = !n.rest && !n.dotted && (n.figure === 'eighth' || n.figure === 'sixteenth');
    if (!beamable || (current.length > 0 && beats[current[0]!] !== beats[i])) close();
    if (beamable) current.push(i);
  });
  close();
  return groups;
}
