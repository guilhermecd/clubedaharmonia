/**
 * Durations: figures and rests, their relative values, and what a written rhythm sounds like.
 *
 * Durations are whole numbers of sixteenths (the semicolcheia is 1, the semibreve 16), never
 * fractions of a beat: comparing them never meets a rounding error. Which figure is "one beat"
 * is a choice of the lesson, not a rule of music: T5 takes the semínima (`QUARTER_BEAT`), and the
 * time signatures of T6 will say it again for each bar.
 */
import { type Clef, type PitchedNote, type Stem, stemDirection, stemSide } from './staff';

/** The five figures, from the longest: semibreve, mínima, semínima, colcheia, semicolcheia. */
export const FIGURES = ['whole', 'half', 'quarter', 'eighth', 'sixteenth'] as const;
export type Figure = (typeof FIGURES)[number];

/** How long each figure (and the rest of the same name) lasts, in sixteenths. */
export const FIGURE_UNITS: Readonly<Record<Figure, number>> = {
  whole: 16,
  half: 8,
  quarter: 4,
  eighth: 2,
  sixteenth: 1,
};

/** Sixteenths in one beat when the semínima is the beat (T5: "a semínima vale um tempo"). */
export const QUARTER_BEAT = 4;

/** A figure or its rest. */
export interface RhythmSymbol {
  readonly figure: Figure;
  /** True for the rest (pausa) of the figure: silence of the same length. */
  readonly rest: boolean;
  /** T6: the augmentation dot (ponto de aumento), half the figure's value more. */
  readonly dotted?: boolean;
}

/**
 * Figures written together: one symbol, or `count` notes of one figure side by side (a group).
 * Colcheias and semicolcheias of a group are joined by a beam (barra de ligação), which changes
 * neither their value nor their attacks. A rest is always alone (`count` 1).
 */
export interface RhythmGroup {
  readonly figure: Figure;
  readonly rest: boolean;
  readonly count: number;
  /** T6: every figure of the group dotted (a group of one, in practice). */
  readonly dotted?: boolean;
}

/** The parts of a figure: the head (open or filled), the stem and the flags (colchetes). */
export interface FigureParts {
  readonly openHead: boolean;
  readonly stem: boolean;
  readonly flags: 0 | 1 | 2;
}

const PARTS: Readonly<Record<Figure, FigureParts>> = {
  whole: { openHead: true, stem: false, flags: 0 },
  half: { openHead: true, stem: true, flags: 0 },
  quarter: { openHead: false, stem: true, flags: 0 },
  eighth: { openHead: false, stem: true, flags: 1 },
  sixteenth: { openHead: false, stem: true, flags: 2 },
};

/** Head, stem and flags of a figure. */
export const figureParts = (figure: Figure): FigureParts => PARTS[figure];

/** True when a figure is drawn with a stem (every one but the semibreve). */
export const hasStem = (figure: Figure): boolean => PARTS[figure].stem;

/** True for the figures a beam can join (they have flags). */
export const isBeamable = (figure: Figure): boolean => PARTS[figure].flags > 0;

/**
 * Sixteenths of a dotted figure: its value and half of it (mínima 8 + 4 = 12, semínima 4 + 2 = 6).
 * Only figures of 2 sixteenths or more can be dotted with a whole result.
 */
export function dottedUnits(figure: Figure): number {
  const units = FIGURE_UNITS[figure];
  if (units < 2) throw new RangeError(`a dotted ${figure} has no whole number of sixteenths`);
  return units + units / 2;
}

/** Sixteenths of a symbol (with its dot, when it has one). */
export const unitsOf = ({ figure, dotted }: Pick<RhythmSymbol, 'figure' | 'dotted'>): number =>
  dotted ? dottedUnits(figure) : FIGURE_UNITS[figure];

/** Sixteenths of a group: its figure times how many. */
export const groupUnits = (group: RhythmGroup): number => unitsOf(group) * group.count;

/** Sixteenths of a line of symbols or groups. */
export function totalUnits(items: readonly (RhythmSymbol | RhythmGroup)[]): number {
  return items.reduce((sum, item) => sum + unitsOf(item) * ('count' in item ? item.count : 1), 0);
}

/** The figure that lasts exactly these sixteenths, if one does. */
export function figureOfUnits(units: number): Figure | undefined {
  return FIGURES.find((f) => FIGURE_UNITS[f] === units);
}

/** How many of `small` last as long as one `big` (2, 4, 8 or 16); undefined when `small` is not shorter. */
export function figureRatio(big: Figure, small: Figure): number | undefined {
  const ratio = FIGURE_UNITS[big] / FIGURE_UNITS[small];
  return ratio > 1 ? ratio : undefined;
}

/** The figure twice as long, if there is one among the five. */
export const doubleOf = (figure: Figure): Figure | undefined => figureOfUnits(FIGURE_UNITS[figure] * 2);

/** The figure half as long, if there is one among the five. */
export const halfOf = (figure: Figure): Figure | undefined => figureOfUnits(FIGURE_UNITS[figure] / 2);

/** A length as a fraction of a beat, in lowest terms: 8 sixteenths are 2/1, 2 are 1/2. */
export interface BeatFraction {
  readonly numerator: number;
  readonly denominator: number;
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Sixteenths as beats of the given size (the semínima by default), with no rounding. */
export function beatsOf(units: number, unitsPerBeat = QUARTER_BEAT): BeatFraction {
  const d = gcd(units, unitsPerBeat);
  return { numerator: units / d, denominator: unitsPerBeat / d };
}

/**
 * One event of a rhythm as it sounds: from `start`, for `length` sixteenths, a sound or a
 * silence. Two notes in a row are two events (two attacks); two rests in a row are one silence.
 */
export interface RhythmEvent {
  readonly start: number;
  readonly length: number;
  readonly sound: boolean;
}

/** Every note of a line as one event and every run of silence as one. */
export function rhythmEvents(items: readonly (RhythmSymbol | RhythmGroup)[]): RhythmEvent[] {
  const events: RhythmEvent[] = [];
  let at = 0;
  for (const item of items) {
    const length = unitsOf(item);
    const count = 'count' in item ? item.count : 1;
    for (let i = 0; i < count; i++) {
      const last = events.at(-1);
      // silences side by side are heard as one
      if (item.rest && last && !last.sound) events[events.length - 1] = { ...last, length: last.length + length };
      else events.push({ start: at, length, sound: !item.rest });
      at += length;
    }
  }
  return events;
}

/**
 * What a rhythm sounds like, written as text: each attack with its start and length in
 * sixteenths, and where it ends. Two lines written differently that sound the same (a group with
 * a beam or the same notes with flags; two rests or one longer) have the same signature.
 */
export function rhythmSignature(items: readonly (RhythmSymbol | RhythmGroup)[]): string {
  const notes = rhythmEvents(items)
    .filter((e) => e.sound)
    .map((e) => `${e.start}+${e.length}`);
  return `${notes.join(',')}|${totalUnits(items)}`;
}

/** True when two lines sound the same (same attacks, lengths, silences and end). */
export const soundsTheSame = (
  a: readonly (RhythmSymbol | RhythmGroup)[],
  b: readonly (RhythmSymbol | RhythmGroup)[],
): boolean => rhythmSignature(a) === rhythmSignature(b);

/**
 * True when a stem is right for a lone note in one voice: below the 3rd line it goes up on the
 * right, above it down on the left, and on the 3rd line either way, each on its own side.
 */
export function isRightStem(note: PitchedNote, clef: Clef, stem: Stem): boolean {
  const way = stemDirection(note, clef);
  return (way === 'either' || way === stem.direction) && stem.side === stemSide(stem.direction);
}
