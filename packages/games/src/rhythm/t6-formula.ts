/**
 * T6.3 Fórmula e unidades (sheet T6): F1–F9. The numerator counts the beats; the denominator names
 * the figure of one beat (N1/N2: the semínima, /4; N3 also /2 and /8). Never a number of notes.
 *
 * - F1–F3: 2/4, 3/4, 4/4 read and named (targets 2, 3, 4 spread over the round);
 * - F4/F5: whole bars and the time signature they fit (semínima = 1 tempo, choices delimited);
 * - F6: the beat divided in two (a), two colcheias in a beat (b), the figure of the 4 (c), once each;
 * - F7: the beat figure of n/d; F8: what fills the bar (unidade de compasso); F9: C, C cortado, words.
 */
import {
  type Figure,
  type MeterBeats,
  METER_BEATS,
  METER_UNITS,
  type MeterNote,
  type MeterUnit,
  type TimeSignature,
  beatFigure,
  measureFigure,
  timeSignature,
} from '@clube/theory';
import { type DrawState, evenly, pickNew, pickVaried } from '../drawing';
import { pick, shuffle } from '../random';
import type { Family } from '../v2/rounds';
import type { MeterScore, MeterWord, PulseMark } from './meter-questions';
import {
  METER,
  barsScore,
  countOption,
  lineKey,
  meterOption,
  meterQuestion,
  n,
  oneBar,
  placeCard,
  scoreOption,
  scoreVisual,
  symbolOption,
} from './t6-common';

const KIND_WORD: Readonly<Record<MeterBeats, MeterWord>> = { 2: 'binary', 3: 'ternary', 4: 'quaternary' };
const CORE_OPTIONS = METER_BEATS.map((b) => meterOption(METER[b]));

/** Blocks of whole beats (/4): semibreve 4, mínima 2, semínima 1, two colcheias 1. */
type Block = 'whole' | 'half' | 'quarter' | 'eighths';
const BLOCK_BEATS: Readonly<Record<Block, number>> = { whole: 4, half: 2, quarter: 1, eighths: 1 };
const blockNotes = (block: Block): MeterNote[] =>
  block === 'eighths' ? [n('eighth'), n('eighth')] : [n(block === 'whole' ? 'whole' : block)];

/** A bar of `beats` beats made of these blocks (random), as notes. */
export function measureOfBlocks(state: DrawState, beats: number, blocks: readonly Block[]): MeterNote[] {
  for (let tries = 0; tries < 200; tries++) {
    const chosen: Block[] = [];
    let left = beats;
    while (left > 0) {
      const fit = blocks.filter((b) => BLOCK_BEATS[b] <= left);
      if (fit.length === 0) break;
      const block = pick(state.random, fit);
      chosen.push(block);
      left -= BLOCK_BEATS[block];
    }
    if (left === 0) return chosen.flatMap(blockNotes);
  }
  throw new Error(`no bar of ${beats} beats with ${blocks.join(', ')}`);
}

/** F1: "Quantos tempos tem cada compasso?" 2 · 3 · 4; the time signature alone or on a short stretch. */
export const F1: Family = {
  id: 'F1',
  game: 'lightning',
  options: 3,
  possibleCompetencies: ['C14.c'],
  evidence: () => ['C14.c'],
  draw: ({ state, want }) => {
    const beats = METER_BEATS[want]!;
    const alone = evenly(state, 'f1alone', [true, false]);
    const visual = alone
      ? ({ type: 'meter', time: METER[beats] } as const)
      : scoreVisual(oneBar(METER[beats], measureOfBlocks(state, beats, ['half', 'quarter'])));
    return meterQuestion(state, 'beatsOfMeter', visual, METER_BEATS.map(countOption), want);
  },
};

/** F2: 2, 3 or 4 semínimas (or marks of the pulse), semínima = 1 tempo: "Qual fórmula combina?" */
export const F2: Family = {
  id: 'F2',
  game: 'lightning',
  options: 3,
  possibleCompetencies: ['C14.c'],
  evidence: () => ['C14.c'],
  draw: ({ state, want }) => {
    const beats = METER_BEATS[want]!;
    const marks = evenly(state, 'f2marks', [true, false]);
    const visual = marks
      ? ({
          type: 'pulses',
          diagram: { marks: Array.from({ length: beats }, (): PulseMark => 'plain'), group: beats, bars: true },
        } as const)
      : scoreVisual(
          oneBar(
            undefined,
            Array.from({ length: beats }, () => n('quarter')),
          ),
        );
    return meterQuestion(state, 'meterOfPulses', visual, CORE_OPTIONS, want);
  },
};

/** F3: a time signature on a short stretch: "Que tipo de compasso é este?" Binário · Ternário · Quaternário. */
export const F3: Family = {
  id: 'F3',
  game: 'lightning',
  options: 3,
  possibleCompetencies: ['C14.c'],
  evidence: () => ['C14.c'],
  draw: ({ state, want }) => {
    const beats = METER_BEATS[want]!;
    const bars = Array.from({ length: pick(state.random, [1, 2]) }, () =>
      measureOfBlocks(state, beats, ['half', 'quarter', 'eighths']),
    );
    return meterQuestion(
      state,
      'meterKind',
      scoreVisual(barsScore(METER[beats], bars)),
      METER_BEATS.map((b) => ({ kind: 'word', value: KIND_WORD[b] })),
      want,
    );
  },
};

/**
 * F4: one or two whole bars of the same length, no time signature (semibreve, mínima, semínima, and
 * pairs of colcheias filling a beat): "Qual fórmula combina?" between 2/4, 3/4 and 4/4.
 */
export const F4: Family = {
  id: 'F4',
  game: 'lightning',
  options: 3,
  possibleCompetencies: ['C14.c'],
  evidence: () => ['C14.c'],
  draw: ({ state, want }) => {
    const beats = METER_BEATS[want]!;
    const blocks: Block[] = beats === 4 ? ['whole', 'half', 'quarter', 'eighths'] : ['half', 'quarter', 'eighths'];
    for (let tries = 0; tries < 50; tries++) {
      const bars = Array.from({ length: pick(state.random, [1, 2]) }, () => measureOfBlocks(state, beats, blocks));
      const key = `f4:${bars.map(lineKey).join('|')}`;
      if (state.used.has(key)) continue;
      state.used.add(key);
      return meterQuestion(state, 'meterOfBars', scoreVisual(barsScore(undefined, bars)), CORE_OPTIONS, want);
    }
    throw new Error('no new F4');
  },
};

/** F5: a time signature and three bars of 2, 3 and 4 beats: "Qual compasso cabe nesta fórmula?" */
export const F5: Family = {
  id: 'F5',
  game: 'lightning',
  options: 3,
  possibleCompetencies: ['C14.c', 'C14.e'],
  // the family may give C14.c/e, but its objective lists C14.c/d and C11: only what both say
  // (divergence recorded in IMPLEMENTACAO.md)
  evidence: () => ['C14.c'],
  draw: ({ state, want }) => {
    const beats = pickVaried(state, METER_BEATS, (b) => `f5${b}`);
    const card = (b: number): MeterScore =>
      oneBar(undefined, measureOfBlocks(state, b, ['half', 'quarter', 'eighths']));
    const others = METER_BEATS.filter((b) => b !== beats).map(card);
    const cards = placeCard(state, card(beats), others, want);
    return meterQuestion(state, 'barOfMeter', { type: 'meter', time: METER[beats] }, cards.map(scoreOption), want);
  },
};

/** The subtypes of F6 (sheet: a, b, c; `F6RequiredSubtypes` of the YAML). */
export type F6Subtype = 'binary_subdivision' | 'two_eighths_per_beat' | 'denominator_quarter';

/** A beat as a card: one semínima, two colcheias or four semicolcheias, joined by a beam. */
const beatCard = (figure: Figure, count: number): MeterScore => {
  const notes = Array.from({ length: count }, () => n(figure));
  return { notes, bars: [], end: 'none', ...(count > 1 ? { beams: [notes.map((_, i) => i)] } : {}) };
};

function drawF6(state: DrawState, want: number, subtype: F6Subtype) {
  if (subtype === 'binary_subdivision') {
    // no order of their own: the cards go anywhere
    const cards = placeCard(state, beatCard('eighth', 2), [beatCard('quarter', 1), beatCard('sixteenth', 4)], want);
    return meterQuestion(state, 'splitsBeat', undefined, cards.map(scoreOption), want);
  }
  if (subtype === 'two_eighths_per_beat') {
    // 1, 2 or 4 colcheias, in order: two is always the middle one
    const cards = [1, 2, 4].map((count) => beatCard('eighth', count));
    return meterQuestion(state, 'eighthsInBeat', undefined, cards.map(scoreOption), 1);
  }
  const beats = pick(state.random, METER_BEATS);
  return meterQuestion(
    state,
    'denominatorFigure',
    { type: 'meter', time: METER[beats] },
    (['half', 'quarter', 'eighth'] as const).map((figure) => symbolOption({ figure, rest: false })),
    1,
  );
}

/**
 * F6: the three subtypes once each in a level (b and c answer in the middle, a anywhere: F4
 * compensates); in reviews, the subtype the recipe asks for (`binary_subdivision`, or the
 * subdivision and the denominator alternating by round, review C).
 */
export function f6(mode: 'all' | 'subdivision' | 'alternate'): Family {
  return {
    id: 'F6',
    game: 'lightning',
    options: 3,
    possibleCompetencies: ['C14.c', 'C14.d'],
    evidence: (q) => (q.kind === 'meter' && q.ask === 'denominatorFigure' ? ['C14.c'] : ['C14.d']),
    positions: (random, count, round) => {
      if (mode === 'all' && count === 3) return shuffle(random, [1, 1, round % 2 === 0 ? 0 : 2]);
      if (mode === 'alternate' && count === 1 && round % 2 === 1) return [1];
      return undefined;
    },
    draw: ({ state, want, round }) => {
      if (mode === 'subdivision') return drawF6(state, want, 'binary_subdivision');
      if (mode === 'alternate') {
        return drawF6(state, want, round % 2 === 1 && want === 1 ? 'denominator_quarter' : 'binary_subdivision');
      }
      if (want !== 1) return drawF6(state, want, 'binary_subdivision');
      return drawF6(state, want, evenly(state, 'f6bc', ['two_eighths_per_beat', 'denominator_quarter'] as const));
    },
  };
}

const UNIT_FIGURE: Readonly<Record<MeterUnit, Figure>> = { 2: 'half', 4: 'quarter', 8: 'eighth' };

/** F7: n/d (n 2–4, d 2, 4, 8): "Qual figura vale um tempo neste compasso simples?" mínima · semínima · colcheia. */
export const F7: Family = {
  id: 'F7',
  game: 'lightning',
  options: 3,
  possibleCompetencies: ['C14.c'],
  evidence: () => ['C14.c'],
  draw: ({ state, want }) => {
    const unit = METER_UNITS[want]!;
    const time = pickNew(
      state,
      METER_BEATS.map((b) => timeSignature(b, unit)),
      (t) => `f7:${t.beats}/${t.unit}`,
    );
    return meterQuestion(
      state,
      'beatFigure',
      { type: 'meter', time },
      METER_UNITS.map((u) => symbolOption({ figure: UNIT_FIGURE[u], rest: false })),
      want,
      { figure: beatFigure(time) },
    );
  },
};

/** A group of `count` figures of the beat of `time`, joined when they are colcheias. */
const unitGroup = (time: TimeSignature, count: number): MeterScore => {
  const figure = beatFigure(time);
  const notes = Array.from({ length: count }, () => n(figure));
  return { notes, bars: [], end: 'none', ...(figure === 'eighth' ? { beams: [notes.map((_, i) => i)] } : {}) };
};

/** The bars of F8 with one figure filling them (no dot before T6.7): the right one by its place. */
const SINGLE: readonly { time: TimeSignature; want: number }[] = [
  { time: timeSignature(2, 2), want: 0 },
  { time: timeSignature(4, 4), want: 0 },
  { time: timeSignature(2, 8), want: 2 },
];

/**
 * F8: n/d: "Qual grupo preenche o compasso inteiro?" groups of 2, 3 and 4 beat figures (the right
 * one has n), or once a round "Qual figura preenche o compasso inteiro?" semibreve · mínima ·
 * semínima in 2/2, 4/4 or 2/8. The denominators other than 4 come at least twice in three.
 */
export const F8: Family = {
  id: 'F8',
  game: 'lightning',
  options: 3,
  possibleCompetencies: ['C14.c', 'C14.e'],
  evidence: () => ['C14.c', 'C14.e'],
  draw: ({ state, want }) => {
    const singles = SINGLE.filter((s) => s.want === want);
    if (singles.length > 0 && !state.used.has('f8single')) {
      state.used.add('f8single');
      const { time } = pick(state.random, singles);
      const figure = measureFigure(time)!;
      return meterQuestion(
        state,
        'figureFillsMeasure',
        { type: 'meter', time },
        (['whole', 'half', 'quarter'] as const).map((f) => symbolOption({ figure: f, rest: false })),
        want,
        { figure },
      );
    }
    const unit = evenly(state, 'f8unit', [2, 8, 4] as const);
    const time = timeSignature(METER_BEATS[want]!, unit);
    return meterQuestion(
      state,
      'fillsMeasure',
      { type: 'meter', time },
      METER_BEATS.map((count) => scoreOption(unitGroup(time, count))),
      want,
    );
  },
};

/** The time signatures in the order of their options: by beats, then by unit. */
const byNumbers = (a: TimeSignature, b: TimeSignature) => a.beats - b.beats || a.unit - b.unit;

/**
 * F9: C means 4/4 (2/2 and 3/4 besides), C cortado means 2/2 (4/4 and 2/4 besides), and "Três
 * tempos, colcheia como unidade" (n/d among the three units of the same n). The signs answer in
 * their fixed places (C cortado first, C last), the words anywhere; in review B only the words.
 */
export function f9(mode: 'all' | 'words'): Family {
  return {
    id: 'F9',
    game: 'lightning',
    options: 3,
    possibleCompetencies: ['C14.c'],
    evidence: () => ['C14.c'],
    positions: (random, count, round) =>
      mode === 'all' && count === 3 ? shuffle(random, [0, 2, round % 3]) : undefined,
    draw: ({ state, want }) => {
      if (mode === 'all' && want === 0 && !state.used.has('f9cut')) {
        state.used.add('f9cut');
        const options = [timeSignature(2, 2), timeSignature(2, 4), timeSignature(4, 4)].sort(byNumbers);
        const right = options.findIndex((t) => t.beats === 2 && t.unit === 2);
        return meterQuestion(
          state,
          'signMeans',
          { type: 'meter', time: timeSignature(2, 2), sign: 'cut' },
          options.map(meterOption),
          right,
        );
      }
      if (mode === 'all' && want === 2 && !state.used.has('f9common')) {
        state.used.add('f9common');
        const options = [timeSignature(2, 2), timeSignature(3, 4), timeSignature(4, 4)].sort(byNumbers);
        const right = options.findIndex((t) => t.beats === 4 && t.unit === 4);
        return meterQuestion(
          state,
          'signMeans',
          { type: 'meter', time: timeSignature(4, 4), sign: 'common' },
          options.map(meterOption),
          right,
        );
      }
      const unit = METER_UNITS[want]!;
      const beats = pickVaried(state, METER_BEATS, (b) => `f9beats${b}`);
      const options = METER_UNITS.map((u) => timeSignature(beats, u));
      return meterQuestion(state, 'meterFromWords', undefined, options.map(meterOption), want, {
        beats,
        figure: UNIT_FIGURE[unit],
      });
    },
  };
}
