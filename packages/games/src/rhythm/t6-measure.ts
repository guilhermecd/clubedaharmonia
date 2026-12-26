/**
 * T6.4 Monte o compasso and T6.5 O compasso está correto? (sheet T6): M1–M3 and E1–E6, in the
 * three meters of the core (2/4, 3/4, 4/4; the semínima is the beat).
 *
 * - M1 (and P5 of T6.7): the `fill` of T5 with a time signature and a fixed start, from the
 *   approved catalog (`fillCatalog` of the YAML); every way that keeps the explicit conditions is ✓;
 * - M2: the figure (or rest) missing at the end; M3: how long is missing (no gap drawn);
 * - E1: four bars, one that does not close; E2/E3: how much is over or missing;
 * - E4: where the bar line goes in two whole bars; E5: the grouping that keeps each beat's two
 *   colcheias; E6: the whole-bar rest, by its context (never a piece of a sum).
 */
import {
  type Figure,
  type MeterBeats,
  METER_BEATS,
  type MeterNote,
  type RhythmSymbol,
  barPlaces,
  measureUnits,
} from '@clube/theory';
import { type DrawState, evenly, pickNew, pickVaried } from '../drawing';
import { pick, shuffle } from '../random';
import type { Family } from '../v2/rounds';
import type { FillQuestion } from './questions';
import { fillSolutions } from './questions';
import type { MeterScore } from './meter-questions';
import { distinctOfFour } from './t6-bars';
import {
  METER,
  compositions,
  countOption,
  lineKey,
  lineOf,
  meterQuestion,
  n,
  oneBar,
  placeCard,
  placeInOrder,
  r,
  scoreOption,
  scoreVisual,
  symbolOfUnits,
  symbolOption,
  unitsOfLine,
  unitsOption,
} from './t6-common';

// ---- Monte o compasso (fill)

/** A request of the catalog (`fillCatalog` of the YAML), units in sixteenths. */
export interface FillRequest {
  readonly id: string;
  readonly timeSignature: '2/4' | '3/4' | '4/4';
  readonly prefixUnits: readonly number[];
  readonly newPieces: number;
  readonly newRests: number;
  readonly newDottedNotes: number;
}

const req = (
  id: string,
  timeSignature: FillRequest['timeSignature'],
  prefixUnits: number[],
  newPieces: number,
  newRests = 0,
  newDottedNotes = 0,
): FillRequest => ({ id, timeSignature, prefixUnits, newPieces, newRests, newDottedNotes });

/** The 34 requests of the sheet, as the YAML writes them (`t6-v2.test.ts` checks them against it). */
export const FILL_CATALOG: readonly FillRequest[] = [
  req('I1', '3/4', [], 2),
  req('I2', '4/4', [], 2),
  req('I3', '4/4', [], 3),
  req('I4', '4/4', [4], 2),
  req('I5', '3/4', [4], 1),
  req('I6', '2/4', [], 1),
  req('I7', '4/4', [4, 4], 1),
  req('I8', '4/4', [], 1),
  req('H1', '2/4', [], 3),
  req('H2', '2/4', [4], 2),
  req('H3', '3/4', [], 4),
  req('H4', '3/4', [8], 2),
  req('H5', '3/4', [4], 3),
  req('H6', '4/4', [4], 4),
  req('H7', '4/4', [8], 3),
  req('H8', '4/4', [], 5),
  req('H9', '4/4', [4, 8], 2),
  req('R1', '2/4', [], 3, 1),
  req('R2', '2/4', [4], 2, 1),
  req('R3', '3/4', [], 2, 1),
  req('R4', '3/4', [], 3, 1),
  req('R5', '3/4', [4], 3, 1),
  req('R6', '4/4', [], 3, 1),
  req('R7', '4/4', [8], 3, 1),
  req('R8', '4/4', [4], 2, 1),
  req('R9', '4/4', [4], 4, 1),
  req('P01', '2/4', [], 2, 0, 1),
  req('P02', '3/4', [], 1, 0, 1),
  req('P03', '3/4', [4], 2, 0, 1),
  req('P04', '4/4', [], 2, 0, 1),
  req('P05', '4/4', [4], 1, 0, 1),
  req('P06', '4/4', [8], 2, 0, 1),
  req('P07', '4/4', [], 3, 0, 1),
  req('P08', '4/4', [4], 3, 0, 1),
];

/** The requests whose code starts with this letter (I, H, R or P). */
export const fillGroup = (letter: 'I' | 'H' | 'R' | 'P') => FILL_CATALOG.filter((q) => q.id.startsWith(letter));

const fig = (figure: Figure, rest = false, dot = false): RhythmSymbol => ({
  figure,
  rest,
  ...(dot ? { dotted: true } : {}),
});

/**
 * The pieces of each set of requests: I whole beats (semibreve, mínima, semínima); H also the
 * colcheia; R mínima, semínima, colcheia and their rests (never the pausa de semibreve, a whole bar
 * of silence in T6); P the same figures and the two dotted ones of T6.7. Longest first.
 */
export const FILL_BANKS: Readonly<Record<'I' | 'H' | 'R' | 'P', readonly RhythmSymbol[]>> = {
  I: [fig('whole'), fig('half'), fig('quarter')],
  H: [fig('whole'), fig('half'), fig('quarter'), fig('eighth')],
  R: [fig('half'), fig('quarter'), fig('eighth'), fig('half', true), fig('quarter', true), fig('eighth', true)],
  P: [fig('whole'), fig('half', false, true), fig('half'), fig('quarter', false, true), fig('quarter'), fig('eighth')],
};

const METER_OF: Readonly<Record<FillRequest['timeSignature'], MeterBeats>> = { '2/4': 2, '3/4': 3, '4/4': 4 };

/** The `fill` question of a request: what the bar still holds, its fixed start, the pieces and conditions. */
export function fillQuestionOf(request: FillRequest, index = 0): FillQuestion {
  const time = METER[METER_OF[request.timeSignature]];
  const letter = request.id[0] as 'I' | 'H' | 'R' | 'P';
  const prefix = request.prefixUnits.map((u) => symbolOfUnits(u)!);
  const filled = request.prefixUnits.reduce((s, u) => s + u, 0);
  return {
    kind: 'fill',
    index,
    units: measureUnits(time) - filled,
    pieces: request.newPieces,
    rests: request.newRests,
    bank: FILL_BANKS[letter],
    time,
    prefix,
    ...(request.newDottedNotes > 0 ? { dotted: request.newDottedNotes } : {}),
  };
}

/** True when a request can be filled only with semínimas (the sheet forbids it outside guided examples). */
export function onlyQuarters(question: FillQuestion): boolean {
  const solutions = fillSolutions(question);
  return (
    solutions.length > 0 &&
    solutions.every((s) => s.every((i) => question.bank[i]!.figure === 'quarter' && !question.bank[i]!.dotted))
  );
}

/**
 * M1 (P5 in T6.7): a request of the catalog, never the same twice in a round, the time signatures
 * turning so the round meets all of them it can. The review's "R plus I or H" is two families
 * (`fillFamily` of R and of I+H).
 */
export function fillFamily(id: 'M1' | 'P5', requests: readonly FillRequest[]): Family {
  for (const request of requests) {
    const q = fillQuestionOf(request);
    if (fillSolutions(q).length === 0) throw new Error(`${request.id} cannot be filled`);
    if (onlyQuarters(q)) throw new Error(`${request.id} is filled only with semínimas`);
  }
  const meters = [...new Set(requests.map((q) => q.timeSignature))];
  return {
    id,
    game: 'fill',
    modality: 'constructive',
    possibleCompetencies: ['C13', 'C14.e'],
    evidence: () => ['C13', 'C14.e'],
    draw: ({ state }) => {
      const meter = evenly(state, `${id}meter`, meters);
      const fresh = requests.filter((q) => q.timeSignature === meter);
      const request = pickNew(state, fresh.length > 0 ? fresh : requests, (q) => `fill:${q.id}`);
      return fillQuestionOf(request, state.index);
    },
  };
}

// ---- M2 and M3

/** What a level of T6.4 writes with. */
export interface MeasureLevel {
  /** The figures of the starts (and their rests in N3). */
  readonly figures: readonly Figure[];
  readonly rests: boolean;
}

export const M_LEVELS: Readonly<Record<1 | 2 | 3, MeasureLevel>> = {
  1: { figures: ['whole', 'half', 'quarter'], rests: false },
  2: { figures: ['whole', 'half', 'quarter', 'eighth'], rests: false },
  3: { figures: ['half', 'quarter', 'eighth'], rests: true },
};

/** A start of 0 to 4 pieces of the level lasting `units` (with a rest when `withRest`). */
function startOf(state: DrawState, level: MeasureLevel, units: number, withRest = false): MeterNote[] | undefined {
  if (units === 0) return [];
  const pieces: RhythmSymbol[] = [
    ...level.figures.map((f) => fig(f)),
    ...(level.rests ? level.figures.map((f) => fig(f, true)) : []),
  ];
  for (const count of shuffle(state.random, [1, 2, 3, 4])) {
    const line = lineOf(state, pieces, count, units, withRest ? 1 : level.rests ? undefined : 0);
    if (line && (!withRest || line.some((x) => x.rest))) return line;
  }
  return undefined;
}

/** The figures of M2 options, longest first: N1 3, N2 4, N3 3 of one class. */
const M2_OPTIONS: Readonly<Record<1 | 2 | 3, readonly Figure[]>> = {
  1: ['whole', 'half', 'quarter'],
  2: ['whole', 'half', 'quarter', 'eighth'],
  3: ['half', 'quarter', 'eighth'],
};

/**
 * M2: a bar with its last piece missing ("?"): "Qual figura falta?" (N3 also "Qual pausa falta?").
 * The options are all of the class asked, so no two last the same. A gap of a whole bar only in an
 * empty 4/4; a gap of half a beat after a start ending on half a beat.
 */
export function m2(levelNumber: 1 | 2 | 3): Family {
  const level = M_LEVELS[levelNumber];
  const options = M2_OPTIONS[levelNumber];
  return {
    id: 'M2',
    game: 'lightning',
    options: options.length,
    possibleCompetencies: ['C14.e'],
    evidence: () => ['C14.e'],
    ...(levelNumber === 2 ? { positions: distinctOfFour } : {}),
    draw: ({ state, want }) => {
      const missing = options[want]!;
      const restAnswer = levelNumber === 3 && evenly(state, 'm2rest', [true, false]);
      const gap = { figure: missing, rest: restAnswer } as const;
      const units = unitsOfLine([gap]);
      for (let tries = 0; tries < 100; tries++) {
        const beats = missing === 'whole' ? 4 : pickVaried(state, METER_BEATS, (b) => `m2${b}`);
        const time = METER[beats];
        const startUnits = measureUnits(time) - units;
        if (startUnits < 0 || (missing === 'whole' && startUnits !== 0)) continue;
        const withRest = levelNumber === 3 && !restAnswer && evenly(state, 'm2startRest', [true, false]);
        const start = startOf(state, level, startUnits, withRest);
        if (!start) continue;
        // half a beat missing only after a start that ends on half a beat
        const key = `m2:${beats}:${lineKey(start)}`;
        if (state.used.has(key)) continue;
        state.used.add(key);
        return meterQuestion(
          state,
          restAnswer ? 'missingRest' : 'missingFigure',
          scoreVisual(oneBar(time, start, { gap: start.length })),
          options.map((f) => symbolOption({ figure: f, rest: restAnswer })),
          want,
        );
      }
      throw new Error(`no M2 of level ${levelNumber} misses ${missing}`);
    },
  };
}

/** Lengths of M3, E2 and E3 options, longest first (sheet: "da maior duração para a menor"). */
const HALVES = [16, 12, 10, 8, 6, 4, 2];

/**
 * Four lengths with `right` at `want`, longest first, from `pool`, the plausible ones preferred
 * (half a beat more or less, and the others given).
 */
function lengthsAt(state: DrawState, pool: readonly number[], right: number, want: number, plausible: number[]) {
  return placeInOrder(
    state,
    pool,
    right,
    4,
    want,
    (a, b) => a === b,
    (x) => plausible.includes(x),
  );
}

/**
 * M3: "Quanto tempo falta para completar?" a bar not complete, no gap drawn. N1 1 · 2 · 3 · 4
 * beats; N2 and N3 four of ½ to 4, longest first, distractors plausible (what is written, half a
 * beat more or less, the whole bar). An empty start at most once in a level; N3 starts with a rest
 * at least once.
 */
export function m3(levelNumber: 1 | 2 | 3): Family {
  const level = M_LEVELS[levelNumber];
  return {
    id: 'M3',
    game: 'lightning',
    options: 4,
    // N1: four fixed options, one length each; the empty bar (4 of 4/4) at most once
    ...(levelNumber === 1 ? { positions: distinctOfFour } : {}),
    possibleCompetencies: ['C14.e'],
    evidence: () => ['C14.e'],
    draw: ({ state, want }) => {
      for (let tries = 0; tries < 200; tries++) {
        const beats = pickVaried(state, METER_BEATS, (b) => `m3${b}`);
        const time = METER[beats];
        const capacity = measureUnits(time);
        const pool = levelNumber === 1 ? [16, 12, 8, 4] : HALVES;
        const missing =
          levelNumber === 1
            ? pool[want]!
            : pick(
                state.random,
                pool.filter((u) => u <= capacity),
              );
        if (missing > capacity) continue;
        // the empty bar once at most; in N1 only for the 4 of 4/4 (the only place 4 tempos fits)
        if (missing === capacity && (levelNumber === 1 ? missing !== 16 : state.used.has('m3empty'))) continue;
        const withRest = levelNumber === 3 && !state.used.has('m3rest') && missing < capacity;
        const start = startOf(state, level, capacity - missing, withRest);
        if (!start) continue;
        const options =
          levelNumber === 1
            ? pool
            : lengthsAt(state, pool, missing, want, [missing + 2, missing - 2, capacity - missing, capacity]);
        if (!options || options.indexOf(missing) !== want) continue;
        const key = `m3:${beats}:${lineKey(start)}`;
        if (state.used.has(key)) continue;
        state.used.add(key);
        if (missing === capacity) state.used.add('m3empty');
        if (start.some((x) => x.rest)) state.used.add('m3rest');
        return meterQuestion(
          state,
          'howMuchMissing',
          scoreVisual(oneBar(time, start, { end: 'none' })),
          options.map(unitsOption),
          want,
        );
      }
      throw new Error(`no M3 of level ${levelNumber}`);
    },
  };
}

// ---- E1 to E3

/** The pieces of the bars of T6.5 N1: figures from the mínima down, rests of mínima to colcheia. */
const E_PIECES: readonly RhythmSymbol[] = [
  fig('half'),
  fig('quarter'),
  fig('eighth'),
  fig('half', true),
  fig('quarter', true),
];

/** A bar of `units` with 2 to 5 pieces (semibreve allowed only when `whole`). */
function barOf(
  state: DrawState,
  units: number,
  count: number,
  whole: boolean,
  rests: boolean,
): MeterNote[] | undefined {
  const pieces = [...(whole ? [fig('whole')] : []), ...E_PIECES.filter((p) => rests || !p.rest)];
  return lineOf(state, pieces, count, units);
}

/**
 * E1: four bars of one time signature, each written on its own: three complete (different), one
 * half a beat or a beat short or over: "Qual compasso não fecha?" The wrong one has a number of
 * pieces within the others' and no figure the others could not have.
 */
export const E1: Family = {
  id: 'E1',
  game: 'spot',
  options: 4,
  possibleCompetencies: ['C14.e'],
  evidence: () => ['C14.e'],
  draw: ({ state, want }) => {
    const over = evenly(state, 'e1over', [true, false]);
    for (let tries = 0; tries < 200; tries++) {
      const beats = pickVaried(state, METER_BEATS, (b) => `e1${b}`);
      const time = METER[beats];
      const capacity = measureUnits(time);
      const off = pick(state.random, [2, 4]);
      const counts = [0, 1, 2].map(() => 2 + Math.floor(state.random() * 3));
      const right: MeterNote[][] = [];
      for (const count of counts) {
        const bar = barOf(state, capacity, count, beats === 4, true);
        if (bar && !right.some((b) => lineKey(b) === lineKey(bar))) right.push(bar);
      }
      if (right.length < 3) continue;
      const lengths = right.map((b) => b.length);
      const count =
        Math.min(...lengths) + Math.floor(state.random() * (Math.max(...lengths) - Math.min(...lengths) + 1));
      const wrong = barOf(state, capacity + (over ? off : -off), count, beats === 4, true);
      if (!wrong || wrong.length > 5) continue;
      const key = `e1:${beats}:${[...right, wrong].map(lineKey).sort().join('|')}`;
      if (state.used.has(key)) continue;
      state.used.add(key);
      const cards = placeCard(state, wrong, right, want).map((notes) => oneBar(time, notes));
      return meterQuestion(state, 'barWrong', undefined, cards.map(scoreOption), want, { spot: true });
    }
    throw new Error('no E1 fits');
  },
};

/** Lengths over or missing in E2/E3: ½ to 3 beats, longest first. */
const OFF_POOL = [12, 10, 8, 6, 4, 2];

/**
 * E2 ("Quantos tempos sobraram?") and E3 ("Quantos tempos faltam?"): a bar over or short by ½ to 2
 * beats; four lengths, never zero. Rests in one or two of the six.
 */
export function offBy(id: 'E2' | 'E3'): Family {
  const over = id === 'E2';
  return {
    id,
    game: 'lightning',
    options: 4,
    possibleCompetencies: ['C14.e'],
    evidence: () => ['C14.e'],
    draw: ({ state, want }) => {
      for (let tries = 0; tries < 200; tries++) {
        const beats = pickVaried(state, METER_BEATS, (b) => `${id}${b}`);
        const capacity = measureUnits(METER[beats]);
        const off = pick(state.random, [2, 4, 6, 8]);
        const units = capacity + (over ? off : -off);
        if (units <= 0) continue;
        const rests = evenly(state, 'e23rest', [true, false, false]);
        const bar = barOf(state, units, 2 + Math.floor(state.random() * 3), beats === 4 && units >= 16, rests);
        if (!bar || (rests && !bar.some((x) => x.rest))) continue;
        const options = lengthsAt(state, OFF_POOL, off, want, [off + 2, off - 2, capacity]);
        if (!options) continue;
        return meterQuestion(
          state,
          over ? 'howMuchExtra' : 'howMuchMissing',
          scoreVisual(oneBar(METER[beats], bar)),
          options.map(unitsOption),
          want,
        );
      }
      throw new Error(`no ${id} fits`);
    },
  };
}

// ---- E4 to E6

/** Pieces of E4: colcheia, semínima and mínima, and the rests of colcheia and semínima. */
const E4_PIECES: readonly RhythmSymbol[] = [
  fig('half'),
  fig('quarter'),
  fig('eighth'),
  fig('quarter', true),
  fig('eighth', true),
];

/**
 * E4: two whole bars written without the bar line between them (5 to 8 pieces, none crossing it),
 * four places between pieces marked: "Onde inserir a barra?" Only one place has the sum of a bar
 * before it. Chosen first and sent with "Pronto".
 */
export const E4: Family = {
  id: 'E4',
  game: 'lightning',
  options: 4,
  // V+P in the sheet: the student places the bar line (chosen, changed, then "Pronto")
  modality: 'constructive',
  possibleCompetencies: ['C14.a', 'C14.e'],
  evidence: () => ['C14.a', 'C14.e'],
  draw: ({ state, want }) => {
    const withRest = !state.used.has('e4rest');
    for (let tries = 0; tries < 300; tries++) {
      const beats = evenly(state, 'e4meter', METER_BEATS);
      const time = METER[beats];
      const capacity = measureUnits(time);
      const count = 5 + Math.floor(state.random() * 4);
      const firstCount = 2 + Math.floor(state.random() * (count - 3));
      const first = lineOf(state, E4_PIECES, firstCount, capacity);
      const second = lineOf(state, E4_PIECES, count - firstCount, capacity);
      if (!first || !second) continue;
      const notes = [...first, ...second];
      if (withRest && !notes.some((x) => x.rest)) continue;
      // the bar's place is the only one with a whole bar before it
      if (barPlaces(notes, capacity).join() !== String(first.length)) continue;
      const others = Array.from({ length: notes.length - 1 }, (_, i) => i + 1).filter((p) => p !== first.length);
      const before = shuffle(
        state.random,
        others.filter((p) => p < first.length),
      ).slice(0, want);
      const after = shuffle(
        state.random,
        others.filter((p) => p > first.length),
      ).slice(0, 3 - want);
      if (before.length < want || after.length < 3 - want) continue;
      if (notes.some((x) => x.rest)) state.used.add('e4rest');
      const slots = [...before, first.length, ...after].sort((a, b) => a - b);
      // colcheias with their own flags: a beam per beat would show where the beats are
      const score: MeterScore = { time, notes, bars: [], end: 'final', beams: [], slots };
      return meterQuestion(
        state,
        'whereBar',
        scoreVisual(score),
        [0, 1, 2, 3].map((value) => ({ kind: 'slot', value })),
        want,
        { confirm: true },
      );
    }
    throw new Error('no E4 fits');
  },
};

/** The beams of a partition of colcheias (sizes in order): groups of 2 or more. */
function beamsOf(sizes: readonly number[]): number[][] {
  const groups: number[][] = [];
  let at = 0;
  for (const size of sizes) {
    if (size > 1) groups.push(Array.from({ length: size }, (_, i) => at + i));
    at += size;
  }
  return groups;
}

/**
 * E5: a bar of colcheias only (2/4, 3/4, 4/4 once each): "Qual escrita mostra as duas colcheias de
 * cada tempo com sua própria barra de ligação?" The same notes in the four cards; the right one is
 * pairs, the others join or move the limits of the beats.
 */
export const E5: Family = {
  id: 'E5',
  game: 'lightning',
  options: 4,
  possibleCompetencies: ['C14.d'],
  evidence: () => ['C14.d'],
  draw: ({ state, want }) => {
    const beats = evenly(state, 'e5meter', METER_BEATS);
    const time = METER[beats];
    const count = beats * 2;
    const pairs = Array.from({ length: beats }, () => 2);
    const key = (s: readonly number[]) => s.join();
    const all: number[][] = [];
    for (let parts = 1; parts <= count; parts++) all.push(...compositions(count, parts));
    // distractors: groupings of 2 or more that are not the pairs, joined or moved
    const wrong = all.filter((s) => key(s) !== key(pairs) && s.some((x) => x > 1) && s.length <= beats + 1);
    const chosen = shuffle(state.random, wrong).slice(0, 3);
    const notes = Array.from({ length: count }, () => n('eighth'));
    const card = (sizes: readonly number[]) => oneBar(time, notes, { beams: beamsOf(sizes) });
    const cards = placeCard(state, card(pairs), chosen.map(card), want);
    return meterQuestion(state, 'whichBeaming', undefined, cards.map(scoreOption), want);
  },
};

/**
 * E6: the rest of a whole bar, alone and centred in an empty bar (2/4, 3/4, 4/4 once each): "Quantos
 * tempos de silêncio neste compasso inteiro?" 1 · 2 · 3 · 4. The answer is never 1, so its places
 * are 2nd to 4th, one each; E4 and E5 balance the first.
 */
export function e6(meters: readonly MeterBeats[] = METER_BEATS): Family {
  return {
    id: 'E6',
    game: 'lightning',
    options: 4,
    possibleCompetencies: ['C14.e'],
    evidence: () => ['C14.e'],
    positions: (random, count, round) => {
      const places = meters.map((b) => b - 1);
      if (count === places.length) return shuffle(random, places);
      if (count === 1) return [places[round % places.length]!];
      return undefined;
    },
    draw: ({ state, want }) => {
      const beats = (meters.includes((want + 1) as MeterBeats) ? want + 1 : pick(state.random, meters)) as MeterBeats;
      const score: MeterScore = { time: METER[beats], notes: [r('whole')], bars: [], end: 'final', fullRest: true };
      return meterQuestion(state, 'fullRestBeats', scoreVisual(score), [1, 2, 3, 4].map(countOption), beats - 1);
    },
  };
}
