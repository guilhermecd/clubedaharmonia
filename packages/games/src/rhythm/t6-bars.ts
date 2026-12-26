/**
 * T6.1 O compasso e as barras and T6.2 Tempo forte e tempos fracos (sheet T6): families B1–B3 and
 * A1–A6. No time signature yet: groups of pulses, bar lines and the accent of the first beat.
 *
 * - B1: a bar line marked in its context (single: music before and after; final: it ends);
 * - B2: 1 to 4 complete bars of 2 to 4 pulses, on a staff or as marks, 3 different counts a round;
 * - B3: groups counted from 1 again, no bar lines, 4 places marked, one between the groups asked;
 * - A1/A2: loudness only (C04), the same timbre, length and spacing; A3: the first beat strong;
 * - A4/A5/A6: 12 pulses grouped in 2, 3 or 4 (F–f, F–f–f, F–f–m–f).
 */
import { type MeterBeats, METER_BEATS, accentsOf } from '@clube/theory';
import { evenly, pickVaried } from '../drawing';
import type { ListenOption } from '../listen/questions';
import { pick, shuffle } from '../random';
import type { Family } from '../v2/rounds';
import type { PulseDiagram, PulseMark } from './meter-questions';
import { evenClicks, loudestOfFour, METRIC_PULSES, metricSound } from './meter-sounds';
import { listenQuestion, twoSounds } from './t5-common';
import { A4, barsScore, countOption, meterQuestion, n, placeCard, scoreVisual, timbreOf } from './t6-common';

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** Places for `n` questions of 4 options all different, the one left out turning by round (B2, M2 N2). */
export const distinctOfFour = (random: () => number, count: number, round: number): number[] | undefined =>
  count === 3
    ? shuffle(
        random,
        [0, 1, 2, 3].filter((p) => p !== round % 4),
      )
    : undefined;

/** Plain marks grouped in bars (B2 drawn as marks). */
const markBars = (groups: number, size: number): PulseDiagram => ({
  marks: Array.from({ length: groups * size }, (): PulseMark => 'plain'),
  group: size,
  bars: true,
});

/** Semínimas of Lá grouped in bars, on the treble staff (B1, B2 on a staff). */
const quarterBars = (groups: number, size: number) =>
  barsScore(
    undefined,
    Array.from({ length: groups }, () => Array.from({ length: size }, () => n('quarter', { pitch: A4 }))),
    { clef: 'treble' },
  );

/** B1: "Que barra é esta?" Barra simples · Barra final (2 of each in a round, in this order). */
export const B1: Family = {
  id: 'B1',
  game: 'lightning',
  options: 2,
  possibleCompetencies: ['C14.a'],
  evidence: () => ['C14.a'],
  draw: ({ state, want }) => {
    const size = pickVaried(state, [2, 3, 4], (s) => `b1size${s}`);
    const groups = pick(state.random, [2, 3, 4]);
    const base = quarterBars(groups, size);
    // a single one is inside (music before and after), any of the inner bar lines
    const markedBar = want === 0 ? Math.floor(state.random() * base.bars.length) : ('end' as const);
    return meterQuestion(
      state,
      'whichBar',
      scoreVisual({ ...base, markedBar }),
      [
        { kind: 'word', value: 'singleBar' },
        { kind: 'word', value: 'finalBar' },
      ],
      want,
    );
  },
};

/** B2: "Quantos compassos há aqui?" 1 · 2 · 3 · 4; a staff or marks, never the same twice in a round. */
export const B2: Family = {
  id: 'B2',
  game: 'lightning',
  options: 4,
  possibleCompetencies: ['C14.a'],
  evidence: () => ['C14.a'],
  positions: distinctOfFour,
  draw: ({ state, want }) => {
    const groups = want + 1;
    const staff = evenly(state, 'b2staff', [true, false]);
    const size = pickVaried(state, [2, 3, 4], (s) => `b2size${s}`);
    const visual = staff
      ? scoreVisual(quarterBars(groups, size))
      : ({ type: 'pulses', diagram: markBars(groups, size) } as const);
    return meterQuestion(state, 'countMeasures', visual, [1, 2, 3, 4].map(countOption), want);
  },
};

/**
 * B3: groups counted from 1 again, no bar lines, 4 places marked: "Qual marca separa o 1º e o 2º
 * compasso?" The others are inside a group or between another pair. Groups of 2 come four, of 3
 * and 4 come three, so there are always places enough on both sides.
 */
export const B3: Family = {
  id: 'B3',
  game: 'lightning',
  options: 4,
  possibleCompetencies: ['C14.a'],
  evidence: () => ['C14.a'],
  draw: ({ state, want }) => {
    for (let tries = 0; tries < 100; tries++) {
      const size = pickVaried(state, [2, 3, 4], (s) => `b3size${s}`);
      const groups = size === 2 ? 4 : 3;
      const total = size * groups;
      const between = 1 + Math.floor(state.random() * (groups - 1));
      const target = between * size;
      const before = shuffle(state.random, range(1, target - 1)).slice(0, want);
      const after = shuffle(state.random, range(target + 1, total - 1)).slice(0, 3 - want);
      if (before.length < want || after.length < 3 - want) continue;
      const slots = [...before, target, ...after].sort((a, b) => a - b);
      const diagram: PulseDiagram = {
        marks: Array.from({ length: total }, (): PulseMark => 'plain'),
        group: size,
        numbers: true,
        slots,
      };
      return meterQuestion(
        state,
        'whichSlot',
        { type: 'pulses', diagram },
        [0, 1, 2, 3].map((value) => ({ kind: 'slot', value })),
        want,
        { between },
      );
    }
    throw new Error('no B3 fits');
  },
};

/** A1: 4 clicks, one louder: "Qual batida foi mais forte?" 1 · 2 · 3 · 4, each place once in a level. */
export const A1: Family = {
  id: 'A1',
  game: 'listen',
  options: 4,
  modality: 'auditory',
  possibleCompetencies: ['C04'],
  evidence: () => ['C04'],
  positions: (random, count) => (count === 4 ? shuffle(random, [0, 1, 2, 3]) : undefined),
  draw: ({ state, want }) => {
    const options: ListenOption[] = [1, 2, 3, 4].map((value) => ({ kind: 'number', value }));
    return listenQuestion(state, 't6LoudestBeat', [loudestOfFour(want, timbreOf(state))], options, want);
  },
};

/** Loud and soft pairs of A2 (relative gains): several audible differences. */
const A2_PAIRS: readonly (readonly [number, number])[] = [
  [1, 0.4],
  [1, 0.5],
  [0.9, 0.4],
];

/**
 * A2: two sounds (one click or 2–3 clicks each), each of one loudness: "Qual som foi mais forte?"
 * or "mais fraco?", both asks and both orders in a level.
 */
export const A2: Family = {
  id: 'A2',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  possibleCompetencies: ['C04'],
  evidence: () => ['C04'],
  draw: ({ state, want }) => {
    const louder = evenly(state, 'a2ask', [true, false]);
    const count = pick(state.random, [1, 2, 3]);
    const [loud, soft] = pick(state.random, A2_PAIRS);
    const timbre = timbreOf(state);
    const asked = evenClicks(count, louder ? loud : soft, timbre);
    const other = evenClicks(count, louder ? soft : loud, timbre);
    const sounds = want === 0 ? [asked, other] : [other, asked];
    return listenQuestion(state, louder ? 't6Louder' : 't6Softer', sounds, twoSounds, want);
  },
};

/** A diagram of 4 pulses with one strong (`at`), the others with no weight. */
const oneStrong = (at: number): PulseDiagram => ({
  marks: [0, 1, 2, 3].map((i): PulseMark => (i === at ? 'strong' : 'plain')),
});

/** A3: four drawings of 4 pulses, each with one strong place: "Qual mostra o início do compasso como tempo forte?" */
export const A3: Family = {
  id: 'A3',
  game: 'lightning',
  options: 4,
  possibleCompetencies: ['C14.b'],
  evidence: () => ['C14.b'],
  draw: ({ state, want }) => {
    const cards = placeCard(state, oneStrong(0), [1, 2, 3].map(oneStrong), want);
    return meterQuestion(
      state,
      'startsStrong',
      undefined,
      cards.map((diagram) => ({ kind: 'pulses', diagram })),
      want,
    );
  },
};

/** The diagram of 12 pulses of a grouping (F, m and f by size and symbol), grouped or not. */
export const metricDiagram = (beats: MeterBeats, grouped = false): PulseDiagram => ({
  marks: accentsOf(beats, METRIC_PULSES),
  ...(grouped ? { group: beats, bars: true } : {}),
});

const NUMBERS = METER_BEATS.map((value): ListenOption => ({ kind: 'number', value }));

/** A4: 12 pulses heard: "De quantas em quantas batidas volta o tempo mais forte?" 2 · 3 · 4. */
export function a4(evidence: readonly string[]): Family {
  return {
    id: 'A4',
    game: 'listen',
    options: 3,
    modality: 'auditory',
    possibleCompetencies: ['C14.b', 'C14.f'],
    evidence: () => evidence,
    draw: ({ state, want }) => {
      const beats = METER_BEATS[want]!;
      return listenQuestion(state, 't6AccentEvery', [metricSound(beats, timbreOf(state))], NUMBERS, want);
    },
  };
}

/** A5 (and O3): 12 pulses heard: "Qual desenho combina com o que ouviu?" three diagrams, 2 to 4. */
export function whichDiagram(
  id: 'A5' | 'O3',
  meters: readonly MeterBeats[],
  evidence: readonly string[],
  possible: readonly string[],
  positions?: Family['positions'],
): Family {
  return {
    id,
    ...(positions ? { positions } : {}),
    game: 'listen',
    options: meters.length,
    modality: 'auditory',
    possibleCompetencies: possible,
    evidence: () => evidence,
    draw: ({ state, want }) => {
      const beats = meters[want]!;
      const options: ListenOption[] = meters.map((b) => ({ kind: 'pulses', value: metricDiagram(b) }));
      return listenQuestion(state, 't6WhichDiagram', [metricSound(beats, timbreOf(state))], options, want);
    },
  };
}

/**
 * A6: diagrams already grouped. "Quantos tempos há em cada grupo?" 2 · 3 · 4, or once at most
 * "Em qual há também um tempo meio-forte?" (three groupings, only the quaternary one).
 */
export const A6: Family = {
  id: 'A6',
  game: 'lightning',
  options: 3,
  possibleCompetencies: ['C14.b'],
  evidence: () => ['C14.b'],
  draw: ({ state, want }) => {
    const medium = evenly(state, 'a6medium', [true, false, false]);
    if (medium) {
      const others = shuffle(state.random, [2, 3] as const);
      const order: MeterBeats[] = [...others.slice(0, want), 4, ...others.slice(want)];
      return meterQuestion(
        state,
        'whichHasMedium',
        undefined,
        order.map((b) => ({ kind: 'pulses', diagram: metricDiagram(b, true) })),
        want,
      );
    }
    const beats = METER_BEATS[want]!;
    return meterQuestion(
      state,
      'beatsPerGroup',
      { type: 'pulses', diagram: metricDiagram(beats, true) },
      METER_BEATS.map(countOption),
      want,
    );
  },
};
