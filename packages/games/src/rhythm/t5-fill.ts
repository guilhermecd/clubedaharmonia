/**
 * T5.6 Complete os tempos (T5-O12 to T5-O14): the families of the sheet
 * `docs/trilha/T5-figuras-e-pausas/FICHA.md` (T5-P04). Lengths, not bars: no time signature,
 * no order asked, no grouping; a piece is one figure or one rest.
 *
 * - FILL: the approved requests ([beats, pieces]), 4 different ones a round; O14 exactly one rest;
 * - SUM: 3 to 5 pieces, whole beats (3–6 in O12, 2–4 in O13/O14), O14 exactly one rest;
 * - GAP: one gap, 3 options of one type (figures or rests), distinct values; O14 2 figures and 1
 *   rest or 1 figure and 2 rests, turning by round, the line with exactly one rest once filled.
 */
import { type Figure, type RhythmGroup, type RhythmSymbol, totalUnits } from '@clube/theory';
import { type DrawState, pickNew, pickVaried } from '../drawing';
import { type Random, pick, shuffle } from '../random';
import type { Family } from '../v2/rounds';
import { type FillQuestion, fillSolutions } from './questions';
import { BEAT, group, rhythmQuestion, symbolOption, unitsOfFigure, unitsOption } from './t5-common';

/** What a level of T5.6 builds with: its figures (and their rests), requests and totals. */
export interface FillLevel {
  readonly figures: readonly Figure[];
  /** Exactly this many rests in every answer, sum and gap (O14: 1). */
  readonly rests: 0 | 1;
  /** The approved requests: [beats, pieces]. */
  readonly requests: readonly (readonly [number, number])[];
  /** Sums and gaps: totals from and to, in beats. */
  readonly beats: readonly [number, number];
}

/** `details.fill.O12` of the YAML: whole beats with semibreve, mínima and semínima. */
export const O12_FILL: FillLevel = {
  figures: ['whole', 'half', 'quarter'],
  rests: 0,
  requests: [
    [3, 2],
    [4, 2],
    [4, 3],
    [5, 2],
    [5, 3],
    [5, 4],
    [6, 2],
    [6, 3],
    [6, 4],
  ],
  beats: [3, 6],
};
const O13_REQUESTS: FillLevel['requests'] = [
  [2, 3],
  [3, 4],
  [3, 5],
  [4, 5],
  [4, 6],
];
/** `details.fill.O13`: halves of a beat with mínima, semínima and colcheia. */
export const O13_FILL: FillLevel = {
  figures: ['half', 'quarter', 'eighth'],
  rests: 0,
  requests: O13_REQUESTS,
  beats: [2, 4],
};
/** `details.fill.O14`: the same figures and their rests, exactly one rest. */
export const O14_FILL: FillLevel = {
  figures: ['half', 'quarter', 'eighth'],
  rests: 1,
  requests: O13_REQUESTS,
  beats: [2, 4],
};

/** The pieces of a level: its figures, then their rests when the level has rests. */
const bankOf = (level: FillLevel): RhythmSymbol[] => [
  ...level.figures.map((figure) => ({ figure, rest: false })),
  ...(level.rests > 0 ? level.figures.map((figure) => ({ figure, rest: true })) : []),
];

/** The requests of a level as questions are built from them. */
export const fillRequests = (level: FillLevel): Omit<FillQuestion, 'kind' | 'index'>[] =>
  level.requests.map(([beats, pieces]) => ({ units: beats * BEAT, pieces, rests: level.rests, bank: bankOf(level) }));

/** FILL: one of the approved requests, 4 different ones in a level. */
export function fill(level: FillLevel): Family {
  const requests = fillRequests(level);
  for (const r of requests) {
    if (fillSolutions(r).length === 0) throw new Error(`no way to fill ${r.units} with ${r.pieces} pieces`);
  }
  return {
    id: 'FILL',
    game: 'fill',
    modality: 'constructive',
    evidence: () => ['C13', 'C11'],
    draw: ({ state }): FillQuestion => {
      const request = pickNew(state, requests, (r) => `fill:${r.units}:${r.pieces}`);
      return { kind: 'fill', index: state.index, ...request };
    },
  };
}

/**
 * A line of `count` pieces of a level lasting `units` sixteenths, with exactly `rests` rests;
 * undefined when the draws find none. Each piece alone, with its flags: no grouping is asked.
 */
function lineOf(
  random: Random,
  level: FillLevel,
  count: number,
  units: number,
  rests: number,
): RhythmGroup[] | undefined {
  for (let tries = 0; tries < 400; tries++) {
    const restAt = new Set(shuffle(random, [...Array(count).keys()]).slice(0, rests));
    const line = Array.from({ length: count }, (_, i) => group(pick(random, level.figures), 1, restAt.has(i)));
    if (totalUnits(line) === units) return line;
  }
  return undefined;
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const piecesCount = (random: Random) => 3 + Math.floor(random() * 3);

/** SUM: "Quantos tempos duram estas figuras?", 3 to 5 pieces; 3 whole totals in order. */
export function sum(level: FillLevel): Family {
  return {
    id: 'SUM',
    game: 'lightning',
    options: 3,
    evidence: () => ['C13', 'C11'],
    draw: ({ state, want }) => {
      // the right total with room for `want` smaller totals above 0
      const totals = range(Math.max(level.beats[0], want + 1), level.beats[1]);
      for (let tries = 0; tries < 200; tries++) {
        const beats = pickVaried(state, totals, (b) => `sum${b}`);
        const line = lineOf(state.random, level, piecesCount(state.random), beats * BEAT, level.rests);
        if (!line) continue;
        const options = [0, 1, 2].map((i) => unitsOption((beats - want + i) * BEAT));
        return rhythmQuestion(state, { type: 'sum', line }, options, want);
      }
      throw new Error('no sum fits the level');
    },
  };
}

/** O14: the gaps of a round are figure, figure, rest or figure, rest, rest, turning by round. */
function restGapOf(state: DrawState, round: number): boolean {
  const left = (state.halves.get('gapRest') as boolean[] | undefined) ?? [];
  if (left.length === 0)
    left.push(...shuffle(state.random, round % 2 === 0 ? [false, false, true] : [false, true, true]));
  state.halves.set('gapRest', left);
  return left.pop()!;
}

/**
 * GAP: "O total é 4 tempos. Qual figura completa?" (or pausa): the 3 figures (or rests) of the
 * level as options, in order. The line has 3 to 5 places with the gap; in O14 exactly one rest
 * once filled.
 */
export function gap(level: FillLevel): Family {
  return {
    id: 'GAP',
    game: 'lightning',
    options: 3,
    evidence: () => ['C13', 'C11'],
    draw: ({ state, want, round }) => {
      const restGap = level.rests > 0 && restGapOf(state, round);
      const missing = level.figures[want]!;
      for (let tries = 0; tries < 200; tries++) {
        const beats = pickVaried(state, range(level.beats[0], level.beats[1]), (b) => `gap${b}`);
        const places = piecesCount(state.random);
        const known = beats * BEAT - unitsOfFigure(missing);
        const line =
          known > 0 ? lineOf(state.random, level, places - 1, known, level.rests - (restGap ? 1 : 0)) : undefined;
        if (!line) continue;
        return rhythmQuestion(
          state,
          { type: 'gap', line, gapAt: Math.floor(state.random() * places), units: beats * BEAT, rest: restGap },
          level.figures.map((f) => symbolOption(f, restGap)),
          want,
        );
      }
      throw new Error('no gap fits the level');
    },
  };
}
