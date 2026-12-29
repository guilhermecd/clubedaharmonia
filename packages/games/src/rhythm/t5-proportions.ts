/**
 * T5.4 Dobro e metade and T5.5 As pausas (T5-O08 to T5-O11): the families of the sheet
 * `docs/trilha/T5-figuras-e-pausas/FICHA.md` (T5-P03).
 *
 * - durations compared, never the number of symbols: the longer group never has more figures;
 * - ratios 2, 4, 8 (O08) and 2, 4, 8, 16 (O09), a figure against a shorter one;
 * - Pares: 3 different lengths, a bijection; boards of the YAML, never repeated in a round; in
 *   RP at least 2 boards a level have the semibreve and the mínima.
 */
import { type Figure, type RhythmGroup, doubleOf, figureRatio, groupUnits, halfOf } from '@clube/theory';
import { type DrawState, evenly, pickNew, pickVaried } from '../drawing';
import { shuffle } from '../random';
import type { Family } from '../v2/rounds';
import { eachPlaceOnce } from '../recipe';
import type { RhythmOption, RhythmPairsQuestion } from './questions';
import {
  FIVE,
  FOUR,
  comparePair,
  figureOf,
  group,
  nameOption,
  namedSpot,
  orderedPick,
  restOf,
  rhythmQuestion,
  symbolOption,
  unitsOfFigure,
  unitsOption,
} from './t5-common';

// ---- T5.4 Dobro e metade

/** EQ: "Quantas colcheias cabem numa mínima?", the counts in order (O08 2, 4, 8; O09 also 16). */
export function eq(set: readonly Figure[], ratios: readonly number[]): Family {
  return {
    id: 'EQ',
    game: 'lightning',
    options: ratios.length,
    evidence: () => ['C11'],
    // O08: one of each ratio; O09: three different ones, the one left out turning by round (T5-P03)
    positions: (random, n, round) =>
      n === ratios.length
        ? shuffle(
            random,
            ratios.map((_, i) => i),
          )
        : n === ratios.length - 1
          ? shuffle(
              random,
              ratios.map((_, i) => i).filter((i) => i !== round % ratios.length),
            )
          : undefined,
    draw: ({ state, want }) => {
      const ratio = ratios[want]!;
      const pairs = set.flatMap((big) =>
        set.filter((small) => figureRatio(big, small) === ratio).map((small) => [big, small] as const),
      );
      const [big, small] = pickVaried(state, pairs, ([b, s]) => `figure:${b}:${s}`);
      return rhythmQuestion(
        state,
        { type: 'ratio', big, small },
        ratios.map((value) => ({ kind: 'count', value })),
        want,
      );
    },
  };
}

/** DM: "Qual figura é a metade da mínima?" (or o dobro), only when it is among the figures studied. */
export function dm(set: readonly Figure[], size: number): Family {
  const inSet = (f: Figure | undefined): f is Figure => f !== undefined && set.includes(f);
  return {
    id: 'DM',
    game: 'lightning',
    options: size,
    evidence: () => ['C11'],
    draw: ({ state, want }) => {
      const { right, options } = orderedPick(
        state,
        set,
        size,
        want,
        (f) => `figure:${f}`,
        (f) => inSet(halfOf(f)) || inSet(doubleOf(f)),
      );
      // the right one is the double of its half, or the half of its double
      const relations = (['double', 'half'] as const).filter((r) =>
        inSet(r === 'double' ? halfOf(right) : doubleOf(right)),
      );
      const relation = relations.length === 2 ? evenly(state, 'dmRelation', relations) : relations[0]!;
      const figure = relation === 'double' ? halfOf(right)! : doubleOf(right)!;
      return rhythmQuestion(
        state,
        { type: 'doubleHalf', relation, figure },
        options.map((f) => symbolOption(f)),
        options.indexOf(right),
      );
    },
  };
}

const FIRST_SAME_SECOND: readonly RhythmOption[] = (['first', 'same', 'second'] as const).map((value) => ({
  kind: 'word',
  value,
}));

/**
 * GC: two groups of one figure each (up to 4 a side), "Qual dura mais?". Durations, not symbols:
 * the longer group never has more figures than the other, and equal groups have different
 * figures. The two of a level have different results, the third one turning by round.
 */
export function gc(set: readonly Figure[]): Family {
  const groups = set.flatMap((figure) => [1, 2, 3, 4].map((count) => group(figure, count)));
  const fitsWant = (want: number, first: RhythmGroup, second: RhythmGroup) => {
    if (want === 1) return groupUnits(first) === groupUnits(second);
    const [longer, shorter] = want === 0 ? [first, second] : [second, first];
    return groupUnits(longer) > groupUnits(shorter) && longer.count <= shorter.count;
  };
  return {
    id: 'GC',
    game: 'lightning',
    options: 3,
    evidence: () => ['C11'],
    positions: (random, n, round) =>
      n === 2
        ? shuffle(
            random,
            [0, 1, 2].filter((p) => p !== round % 3),
          )
        : undefined,
    draw: ({ state, want }) => {
      const fits = groups.flatMap((first) =>
        groups
          .filter((second) => second.figure !== first.figure && fitsWant(want, first, second))
          .map((second) => [first, second] as const),
      );
      const [first, second] = pickVaried(state, fits, ([a, b]) => `gc:${a.figure}${a.count}:${b.figure}${b.count}`);
      return rhythmQuestion(state, { type: 'compareGroups', first, second }, FIRST_SAME_SECOND, want);
    },
  };
}

/** A board of Pares: each figure and its partner, cards and partners shuffled apart. */
function pairsBoard(state: DrawState, links: readonly (readonly [RhythmGroup, RhythmGroup])[]): RhythmPairsQuestion {
  const cards = shuffle(state.random, links);
  const partners = shuffle(
    state.random,
    cards.map(([, partner]) => partner),
  );
  return {
    kind: 'rhythmPairs',
    index: state.index,
    cards: cards.map(([card]) => card),
    partners,
    matches: cards.map(([, partner]) => partners.indexOf(partner)),
  };
}

/** A board of the YAML: for each figure (sixteenths), the shorter one and how many of it. */
export type PairBoard = readonly (readonly [number, number, number])[];

/** EP: a board of the sheet, never twice in a round: each figure with its group of 2 or 4 shorter ones. */
export function ep(boards: readonly PairBoard[]): Family {
  return {
    id: 'EP',
    game: 'pairs',
    evidence: () => ['C11'],
    draw: ({ state }) => {
      const board = pickNew(state, boards, (b) => `ep:${b.flat().join(',')}`);
      return pairsBoard(
        state,
        board.map(([value, small, count]) => [group(figureOf(value)), group(figureOf(small), count)] as const),
      );
    },
  };
}

/** The boards of Pares de equivalência approved in the YAML (`details.O08.pairBoards`). */
export const O08_BOARDS: readonly PairBoard[] = [
  [
    [16, 8, 2],
    [8, 4, 2],
    [4, 2, 2],
  ],
  [
    [16, 8, 2],
    [8, 2, 4],
    [4, 2, 2],
  ],
  [
    [16, 4, 4],
    [8, 4, 2],
    [4, 2, 2],
  ],
  [
    [16, 4, 4],
    [8, 2, 4],
    [4, 2, 2],
  ],
];

/** `details.O09.pairBoards`: the 20 boards with the semicolcheia too. */
export const O09_BOARDS: readonly PairBoard[] = (
  [
    '16.8.2 8.4.2 4.2.2',
    '16.8.2 8.4.2 4.1.4',
    '16.8.2 8.2.4 4.2.2',
    '16.8.2 8.2.4 4.1.4',
    '16.4.4 8.4.2 4.2.2',
    '16.4.4 8.4.2 4.1.4',
    '16.4.4 8.2.4 4.2.2',
    '16.4.4 8.2.4 4.1.4',
    '16.8.2 8.4.2 2.1.2',
    '16.8.2 8.2.4 2.1.2',
    '16.4.4 8.4.2 2.1.2',
    '16.4.4 8.2.4 2.1.2',
    '16.8.2 4.2.2 2.1.2',
    '16.8.2 4.1.4 2.1.2',
    '16.4.4 4.2.2 2.1.2',
    '16.4.4 4.1.4 2.1.2',
    '8.4.2 4.2.2 2.1.2',
    '8.4.2 4.1.4 2.1.2',
    '8.2.4 4.2.2 2.1.2',
    '8.2.4 4.1.4 2.1.2',
  ] as const
).map((board) =>
  board.split(' ').map((link) => link.split('.').map(Number) as unknown as readonly [number, number, number]),
);

// ---- T5.5 As pausas

/** Every set of 3 different figures among these. */
const trios = (set: readonly Figure[]): Figure[][] =>
  set.flatMap((a, i) => set.slice(i + 1).flatMap((b, j) => set.slice(i + j + 2).map((c) => [a, b, c])));

/**
 * RP: 3 figures and their 3 rests. `withWholeAndHalf`: one value for each board of a level, true
 * when it has the semibreve and the mínima (`minBoardsWholeAndHalf`: 2 a level), false when it
 * has not both; never the same 3 twice.
 */
export function rp(set: readonly Figure[], withWholeAndHalf: readonly boolean[]): Family {
  return {
    id: 'RP',
    game: 'pairs',
    evidence: () => ['C11'],
    draw: ({ state }) => {
      // the boards without the pair take none of the few with it, so those are never repeated
      const both = evenly(state, 'rpWholeHalf', withWholeAndHalf);
      const all = trios(set).filter((t) => (t.includes('whole') && t.includes('half')) === both);
      const trio = pickNew(state, all, (t) => `rp:${t.join()}`);
      return pairsBoard(
        state,
        trio.map((f) => [group(f), restOf(f)] as const),
      );
    },
  };
}

/** RN (O10): a rest, "Que pausa é esta?", the 4 names in order. */
export const RN: Family = {
  id: 'RN',
  game: 'lightning',
  options: 4,
  positions: eachPlaceOnce(4),
  evidence: () => ['C11'],
  draw: ({ state, want }) =>
    rhythmQuestion(
      state,
      { type: 'name', shown: restOf(FOUR[want]!), stem: 'up' },
      FOUR.map((f) => nameOption(f, true)),
      want,
    ),
};

/** NR (O10): "Qual é a pausa de mínima?", the 4 rests drawn in order. */
export const NR: Family = {
  id: 'NR',
  game: 'lightning',
  options: 4,
  positions: eachPlaceOnce(4),
  evidence: () => ['C11'],
  draw: ({ state, want }) =>
    rhythmQuestion(
      state,
      { type: 'symbol', figure: FOUR[want]!, rest: true },
      FOUR.map((f) => symbolOption(f, true)),
      want,
    ),
};

/** RV (O11): "Quanto vale esta pausa?", 4 of the 5 values in order. */
export const RV: Family = {
  id: 'RV',
  game: 'lightning',
  options: 4,
  evidence: () => ['C11'],
  draw: ({ state, want }) => {
    const { right, options } = orderedPick(state, FIVE, 4, want, (f) => `rest:${f}`);
    return rhythmQuestion(
      state,
      { type: 'value', shown: restOf(right), stem: 'up' },
      options.map((f) => unitsOption(unitsOfFigure(f))),
      options.indexOf(right),
    );
  },
};

/** RC (O11): two rests, "Qual dura mais?" (or menos); one a level, its place turning by round. */
export const RC: Family = {
  id: 'RC',
  game: 'lightning',
  options: 2,
  evidence: () => ['C11'],
  positions: (random, n, round) => (n === 1 ? [round % 2] : undefined),
  draw: ({ state, want }) => comparePair(state, FIVE, want, true, 'rc'),
};

/** RE (O11): rests named, one name wrong. */
export const RE: Family = {
  id: 'RE',
  game: 'spot',
  options: 4,
  evidence: () => ['C11'],
  draw: ({ state, want }) => namedSpot(state, want, true),
};
