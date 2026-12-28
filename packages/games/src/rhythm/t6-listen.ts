/**
 * T6.8 Ouça e reconstrua (sheet T6): O1–O6.
 *
 * - O1–O3: 12 pulses grouped in 2 or 3 (N1), 2, 3 or 4 (N2), only the accents differ; every sound of
 *   a question has the same pulses, tempo, timbre, length and silence after; it is the recognition of
 *   controlled groupings, never the time signature of any recording;
 * - O4–O6: rhythms in bars with the time signature given (it is never asked of the sound): the pulse
 *   apart from the notes, a terminal mark; nothing lit while it plays; heard to the end.
 */
import {
  type MeterBeats,
  type MeterNote,
  type RhythmSymbol,
  type TimeSignature,
  measureUnits,
  meterSignature,
} from '@clube/theory';
import { evenly, pickNew } from '../drawing';
import type { ListenOption } from '../listen/questions';
import { type Random, pick, shuffle } from '../random';
import type { Family } from '../v2/rounds';
import type { RhythmCard, RhythmSequenceQuestion } from './questions';
import { CARD_GROUP } from './questions';
import { measuresSound, metricSound } from './meter-sounds';
import { listenQuestion } from './t5-common';
import { METER, lineOf, oneBar, timbreOf, timbreOfMeter, unitsOfLine } from './t6-common';

/**
 * Places of the right answer when the sheet asks for each target the same number of times (O1, O2
 * and O3: two of each meter in N1, each once in N2 and one more in O1): `k` options, a whole number
 * of rounds of them, or one more turning by round.
 */
export const eachTarget =
  (k: number) =>
  (random: Random, count: number, round: number): number[] | undefined => {
    const all = Array.from({ length: k }, (_, i) => i);
    if (count % k === 0) return shuffle(random, Array.from({ length: count / k }, () => all).flat());
    if (count === k + 1) return shuffle(random, [...all, round % k]);
    return undefined;
  };

const meterOptions = (meters: readonly MeterBeats[]): ListenOption[] =>
  meters.map((b) => ({ kind: 'meter', value: METER[b] }));
const SOUNDS: readonly ListenOption[] = [
  { kind: 'text', value: 'sound1' },
  { kind: 'text', value: 'sound2' },
  { kind: 'text', value: 'sound3' },
];

/**
 * O1: 12 pulses heard: "A música está contando de quantos em quantos tempos?" 2/4 · 3/4 (N1), also
 * 4/4 (N2), with their names; review A only 2/4 · 4/4 (the contrast).
 */
export function o1(meters: readonly MeterBeats[], evidence: readonly string[]): Family {
  return {
    id: 'O1',
    game: 'listen',
    options: meters.length,
    modality: 'auditory',
    possibleCompetencies: ['C14.f'],
    evidence: () => evidence,
    positions: eachTarget(meters.length),
    draw: ({ state, want }) =>
      listenQuestion(
        state,
        't6CountingBy',
        [metricSound(meters[want]!, timbreOfMeter(state, 'O1', meters[want]!))],
        meterOptions(meters),
        want,
      ),
  };
}

/** O2: "Qual som está em 3/4?" one sound of each meter of the level, in a drawn order. */
export function o2(meters: readonly MeterBeats[], evidence: readonly string[]): Family {
  return {
    id: 'O2',
    game: 'listen',
    options: meters.length,
    modality: 'auditory',
    possibleCompetencies: ['C14.f'],
    evidence: () => evidence,
    positions: eachTarget(meters.length),
    draw: ({ state, want }) => {
      const target = evenly(state, 'o2target', meters);
      const timbre = timbreOfMeter(state, 'O2', target);
      const others = shuffle(
        state.random,
        meters.filter((b) => b !== target),
      );
      const order = [...others.slice(0, want), target, ...others.slice(want)];
      return listenQuestion(
        state,
        't6WhichMeter',
        order.map((b) => metricSound(b, timbre)),
        SOUNDS.slice(0, meters.length),
        want,
        { meter: METER[target] },
      );
    },
  };
}

// ---- N3: rhythms in bars, the time signature given

/**
 * O4: two bars of 3/4 or 4/4, the first all semínimas, the second with one pausa de semínima: "Em
 * qual tempo do segundo compasso houve silêncio?" 1 · 2 · 3 in 3/4; three of the four beats in 4/4,
 * the one asked among them. The pulse goes on in the silence.
 */
export const O4: Family = {
  id: 'O4',
  game: 'listen',
  options: 3,
  modality: 'auditory',
  possibleCompetencies: ['C12', 'C14.f'],
  evidence: () => ['C12', 'C14.f'],
  draw: ({ state, want }) => {
    const beats = evenly(state, 'o4meter', [3, 4] as const);
    let target = want + 1;
    let shown = [1, 2, 3];
    if (beats === 4) {
      const ways = [1, 2, 3, 4].flatMap((t) =>
        [1, 2, 3, 4]
          .filter((e) => e !== t)
          .map((e) => ({ t, options: [1, 2, 3, 4].filter((x) => x !== e) }))
          .filter((w) => w.options.indexOf(t) === want),
      );
      const way = pick(state.random, ways);
      target = way.t;
      shown = way.options;
    }
    const time = METER[beats];
    const quarter: MeterNote = { figure: 'quarter', rest: false };
    const first = Array.from({ length: beats }, () => quarter);
    const rest: MeterNote = { figure: 'quarter', rest: true };
    const second = Array.from({ length: beats }, (_, i) => (i + 1 === target ? rest : quarter));
    const options: ListenOption[] = shown.map((value) => ({ kind: 'number', value }));
    return listenQuestion(
      state,
      't6SilentBeat',
      [measuresSound([...first, ...second], time, timbreOf(state))],
      options,
      want,
      {
        meter: time,
      },
    );
  },
};

/** Pieces of O5: colcheia, semínima, mínima and the rests of colcheia and semínima. */
const O5_PIECES: readonly RhythmSymbol[] = [
  { figure: 'half', rest: false },
  { figure: 'quarter', rest: false },
  { figure: 'eighth', rest: false },
  { figure: 'quarter', rest: true },
  { figure: 'eighth', rest: true },
];

/** 3 to 5 events, at most one rest and never at the ends. */
const goodLine = (line: readonly MeterNote[]) =>
  line.filter((x) => x.rest).length <= 1 && !line[0]!.rest && !line.at(-1)!.rest;

/**
 * O5: one bar heard (2/4, 3/4, 4/4 once each): "Qual escrita mostra o ritmo que você ouviu?" three
 * cards of the same time signature with different signatures; the others change the order of the
 * lengths or of the rest, or split one note and join others (the same number of pieces when it can).
 */
export const O5: Family = {
  id: 'O5',
  game: 'listen',
  options: 3,
  modality: 'auditory',
  possibleCompetencies: ['C12'],
  evidence: () => ['C12'],
  draw: ({ state, want }) => {
    const beats = evenly(state, 'o5meter', [2, 3, 4] as const);
    const time = METER[beats];
    const capacity = measureUnits(time);
    for (let tries = 0; tries < 300; tries++) {
      const count = 3 + Math.floor(state.random() * 3);
      const target = lineOf(state, O5_PIECES, count, capacity);
      if (!target || !goodLine(target)) continue;
      const signature = meterSignature(target);
      // the same pieces in another order first, then other lines of about as many pieces
      const shuffled = Array.from({ length: 30 }, () => shuffle(state.random, target));
      const others = Array.from({ length: 30 }, () =>
        lineOf(state, O5_PIECES, count + pick(state.random, [-1, 0, 0, 1]), capacity),
      );
      const distractors: MeterNote[][] = [];
      for (const line of [...shuffled, ...others]) {
        if (!line || line.length < 3 || line.length > 5 || !goodLine(line)) continue;
        const s = meterSignature(line);
        if (s === signature || distractors.some((d) => meterSignature(d) === s)) continue;
        distractors.push(line);
        if (distractors.length === 2) break;
      }
      if (distractors.length < 2) continue;
      if (state.used.has(`o5:${signature}`)) continue;
      state.used.add(`o5:${signature}`);
      const order = [...distractors.slice(0, want), target, ...distractors.slice(want)];
      const options: ListenOption[] = order.map((line) => ({ kind: 'score', value: oneBar(time, line) }));
      return listenQuestion(state, 't6WhichNotation', [measuresSound(target, time, timbreOf(state))], options, want, {
        meter: time,
      });
    }
    throw new Error('no O5 fits');
  },
};

/** The cards of O6: mínima, semínima, colcheia and the rests of semínima and colcheia. */
export const O6_CARDS: readonly RhythmCard[] = ['half', 'quarter', 'eighth', 'quarterRest', 'eighthRest'];
const cardUnits = (card: RhythmCard) => unitsOfLine([CARD_GROUP[card]]) * CARD_GROUP[card].count;

/** The rhythms O6 asks for: 3 or 4 cards filling one bar, notes at both ends, one rest inside. */
export function o6Targets(time: TimeSignature, places: number): RhythmCard[][] {
  const capacity = measureUnits(time);
  const out: RhythmCard[][] = [];
  const walk = (line: RhythmCard[], units: number) => {
    if (line.length === places) {
      const rests = line.filter((c) => CARD_GROUP[c].rest).length;
      if (units === capacity && rests === 1 && !CARD_GROUP[line[0]!].rest && !CARD_GROUP[line.at(-1)!].rest) {
        out.push(line);
      }
      return;
    }
    for (const card of O6_CARDS)
      if (units + cardUnits(card) <= capacity) walk([...line, card], units + cardUnits(card));
  };
  walk([], 0);
  return out;
}

const toNotes = (cards: readonly RhythmCard[]): MeterNote[] =>
  cards.map((c): MeterNote => ({ figure: CARD_GROUP[c].figure, rest: CARD_GROUP[c].rest }));

/**
 * O6: one bar heard (3/4 or 4/4, both in a level), rebuilt with 3 or 4 cards: the cards of the rhythm
 * and one more of another value or kind, in a drawn order, each usable many times. ✓ the same
 * signature; ~ at least half the places (rounded up) right; ✗ the rest. The cards make no sound
 * before "Pronto".
 */
export const O6: Family = {
  id: 'O6',
  game: 'sequence',
  modality: 'auditory',
  possibleCompetencies: ['C12', 'C13'],
  evidence: () => ['C12', 'C13'],
  draw: ({ state }): RhythmSequenceQuestion => {
    const beats = evenly(state, 'o6meter', [3, 4] as const);
    const places = evenly(state, 'o6places', [3, 4]);
    const time = METER[beats];
    const target = pickNew(state, o6Targets(time, places), (line) => `o6:${meterSignature(toNotes(line))}`);
    const used = [...new Set(target)];
    const extra = pick(
      state.random,
      O6_CARDS.filter((c) => !used.includes(c)),
    );
    const cards = shuffle(state.random, [...used, extra]);
    return {
      kind: 'rhythmSequence',
      index: state.index,
      heard: measuresSound(toNotes(target), time, timbreOf(state)),
      places,
      cards,
      answer: target.map((c) => cards.indexOf(c)),
      mustHear: true,
      soundRequired: true,
      time,
      partialMinimum: Math.ceil(places / 2),
    };
  },
};
