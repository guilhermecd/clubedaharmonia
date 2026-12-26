/**
 * T6.6 Ligadura de prolongamento and T6.7 Ponto de aumento (sheet T6): L1–L6 and P1–P7.
 *
 * - a tie joins two notes next to each other with the same pitch: one attack, each figure keeping
 *   its written length (also over a bar line); the cards of ties are on the treble staff, with
 *   natural notes inside it; the tied pair asked about is outlined;
 * - the dot adds half the value (mínima pontuada 3, semínima pontuada 1½), never over a bar line;
 * - by ear: the same pulse, pitch, timbre and length in both sounds, only the attacks or the
 *   length change; a tie is never a second attack.
 */
import {
  type Figure,
  type MeterBeats,
  METER_BEATS,
  type MeterNote,
  type PitchedNote,
  type RhythmSymbol,
  diatonicShift,
  measureUnits,
  notesUnits,
  unitsOf,
} from '@clube/theory';
import { type DrawState, evenly, pickNew, pickVaried } from '../drawing';
import type { ListenQuestion } from '../listen/questions';
import { pick, shuffle } from '../random';
import type { Family } from '../v2/rounds';
import type { MeterScore } from './meter-questions';
import { measuresSound, notesSound } from './meter-sounds';
import { listenQuestion, twoSounds } from './t5-common';
import { distinctOfFour } from './t6-bars';
import {
  A4,
  METER,
  STAFF_NOTES,
  barsScore,
  lineOf,
  meterQuestion,
  n,
  oneBar,
  placeCard,
  placeInOrder,
  scoreOption,
  scoreVisual,
  symbolKey,
  symbolOfUnits,
  symbolOption,
  timbreOf,
  unitsOption,
} from './t6-common';

const at = (notes: readonly MeterNote[], pitch: PitchedNote) => notes.map((x) => (x.rest ? x : { ...x, pitch }));
const noteOf = (units: number, pitch?: PitchedNote, tie = false): MeterNote => ({
  ...symbolOfUnits(units)!,
  ...(pitch ? { pitch } : {}),
  ...(tie ? { tie: true } : {}),
});

/** A tied pair of these lengths (sixteenths) at a pitch: the first tied to the second. */
const tiedPair = (a: number, b: number, pitch: PitchedNote): MeterNote[] => [noteOf(a, pitch, true), noteOf(b, pitch)];

/** Pieces that fill the rest of a bar around a pair: mínima, semínima, colcheia, pausa de semínima. */
const FILLERS: readonly RhythmSymbol[] = [
  { figure: 'half', rest: false },
  { figure: 'quarter', rest: false },
  { figure: 'eighth', rest: false },
  { figure: 'quarter', rest: true },
];

/** Fillers of `units` sixteenths, each note on a pitch of the staff other than `avoid`. */
function fillerOf(state: DrawState, units: number, avoid: PitchedNote): MeterNote[] | undefined {
  if (units === 0) return [];
  for (const count of shuffle(state.random, [1, 2, 3])) {
    const line = lineOf(state, FILLERS, count, units);
    if (!line) continue;
    const pitches = STAFF_NOTES.filter((p) => p !== avoid);
    return line.map((x) => (x.rest ? x : { ...x, pitch: pick(state.random, pitches) }));
  }
  return undefined;
}

/** Tied pairs of N1 (sixteenths): ½+½, 1+½, ½+1, 1+1, 2+½, ½+2, 2+1, 1+2, 2+2. */
export const L_PAIRS_N1: readonly (readonly [number, number])[] = [
  [2, 2],
  [4, 2],
  [2, 4],
  [4, 4],
  [8, 2],
  [2, 8],
  [8, 4],
  [4, 8],
  [8, 8],
];
/** Tied pairs over the bar line of N2: 1+1, 2+1, 1+2, ½+1, 1+½, 2+2. */
export const L_PAIRS_N2: readonly (readonly [number, number])[] = [
  [4, 4],
  [8, 4],
  [4, 8],
  [2, 4],
  [4, 2],
  [8, 8],
];
/** Pairs compared by ear (L2): 1+1, 2+1, 1+2, ½+1, 1+½ (never ½+½ before the pilot). */
export const L2_PAIRS: readonly (readonly [number, number])[] = [
  [4, 4],
  [8, 4],
  [4, 8],
  [2, 4],
  [4, 2],
];

/** Lengths of the options of ties and dots, longest first (from 1 beat in L, from ½ in P). */
const TIE_LENGTHS = [16, 12, 10, 8, 6, 4];

/**
 * One bar with a tied pair inside it (starting on a beat when it can), the rest filled; the pair's
 * place is `pair`. Undefined when the pair does not fit the bar.
 */
function barWithPair(
  state: DrawState,
  beats: MeterBeats,
  pair: readonly [number, number],
  pitch: PitchedNote,
  tie = true,
): MeterScore | undefined {
  const capacity = measureUnits(METER[beats]);
  const free = capacity - pair[0] - pair[1];
  if (free < 0) return undefined;
  const onBeat = Array.from({ length: Math.floor(free / 4) + 1 }, (_, i) => i * 4);
  const before = pick(state.random, onBeat);
  const head = fillerOf(state, before, pitch);
  const tail = fillerOf(state, free - before, pitch);
  if (!head || !tail) return undefined;
  const notes = [
    ...head,
    ...(tie ? tiedPair(pair[0], pair[1], pitch) : [noteOf(pair[0], pitch), noteOf(pair[1], pitch)]),
    ...tail,
  ];
  return oneBar(METER[beats], notes, { clef: 'treble', pair: head.length });
}

/** Two bars with a pair over the bar line: the first note ends the first bar, the second starts the next. */
function barsWithPair(
  state: DrawState,
  beats: MeterBeats,
  pair: readonly [number, number],
  pitch: PitchedNote,
  tie = true,
): MeterScore | undefined {
  const capacity = measureUnits(METER[beats]);
  if (pair[0] > capacity || pair[1] > capacity) return undefined;
  const head = fillerOf(state, capacity - pair[0], pitch);
  const tail = fillerOf(state, capacity - pair[1], pitch);
  if (!head || !tail) return undefined;
  const first = [...head, { ...noteOf(pair[0], pitch), ...(tie ? { tie: true } : {}) }];
  const second = [noteOf(pair[1], pitch), ...tail];
  return barsScore(METER[beats], [first, second], { clef: 'treble', pair: head.length });
}

/** The lengths of a units question with `right` at `want`, longest first. */
const lengthsAt = (state: DrawState, pool: readonly number[], right: number, want: number) =>
  placeInOrder(
    state,
    pool,
    right,
    4,
    want,
    (a, b) => a === b,
    (x) => Math.abs(x - right) <= 4,
  );

/**
 * L1 (and L4 over the bar line): "Quanto dura esse som?" the tied pair outlined; four lengths from 1
 * to 4 beats, three different sums in a round. L4: once in three "Quantos tempos dura a nota, do
 * início até o fim da ligadura?" (the same target).
 */
export function tiedLength(id: 'L1' | 'L4'): Family {
  const pairs = id === 'L1' ? L_PAIRS_N1 : L_PAIRS_N2;
  return {
    id,
    game: 'lightning',
    // three places apart: three different sums fit the order of the options
    positions: distinctOfFour,
    options: 4,
    possibleCompetencies: id === 'L1' ? ['C11'] : ['C11', 'C14.a', 'C14.e'],
    evidence: () => ['C11'],
    draw: ({ state, want }) => {
      // the sums that fit this place; L4 has only four, so the one fitting fewer places goes first
      // (else the three places of a round could be left without three different sums)
      const fits = (sum: number, place: number) => {
        const at = TIE_LENGTHS.indexOf(sum);
        return at >= place && TIE_LENGTHS.length - 1 - at >= 3 - place;
      };
      const places = (sum: number) => [0, 1, 2, 3].filter((p) => fits(sum, p)).length;
      const free = [...new Set(pairs.map((p) => p[0] + p[1]))].filter(
        (sum) => fits(sum, want) && !state.used.has(`${id}sum${sum}`),
      );
      const fewest = Math.min(...free.map(places));
      const sums = id === 'L4' ? free.filter((sum) => places(sum) === fewest) : free;
      for (let tries = 0; tries < 200; tries++) {
        const pair = pick(
          state.random,
          pairs.filter((p) => sums.includes(p[0] + p[1])),
        );
        if (!pair) break;
        const total = pair[0] + pair[1];
        const options = lengthsAt(state, TIE_LENGTHS, total, want);
        if (!options) continue;
        const beats = pickVaried(state, METER_BEATS, (b) => `${id}meter${b}`);
        const pitch = pick(state.random, STAFF_NOTES);
        const score = id === 'L1' ? barWithPair(state, beats, pair, pitch) : barsWithPair(state, beats, pair, pitch);
        if (!score) continue;
        state.used.add(`${id}sum${total}`);
        const span = id === 'L4' && evenly(state, 'l4span', [true, false, false]);
        return meterQuestion(
          state,
          span ? 'tiedSpan' : 'tiedLength',
          scoreVisual(score),
          options.map(unitsOption),
          want,
        );
      }
      throw new Error(`no ${id} fits`);
    },
  };
}

/** A pitch next to this one (a step up or down), to make a curve that cannot be a tie. */
const neighbour = (state: DrawState, pitch: PitchedNote) => {
  const options = [diatonicShift(pitch, 1), diatonicShift(pitch, -1)].filter((p) =>
    STAFF_NOTES.some((s) => s.note.letter === p.note.letter && s.octave === p.octave),
  );
  return pick(state.random, options);
};

/**
 * L3 (one bar) and L6 (two bars, the curve over the bar line): four cards, each with a curve
 * between two notes next to each other; three with the same pitch, one with two pitches: "Qual NÃO
 * pode ser uma ligadura de prolongamento?" Every bar complete; the pitches change from card to card.
 */
export function notATie(id: 'L3' | 'L6'): Family {
  const pairs = id === 'L3' ? L_PAIRS_N1 : L_PAIRS_N2;
  return {
    id,
    game: 'spot',
    options: 4,
    possibleCompetencies: id === 'L3' ? ['C11'] : ['C11', 'C14.a', 'C14.e'],
    evidence: () => ['C11'],
    draw: ({ state, want }) => {
      for (let tries = 0; tries < 200; tries++) {
        const beats = pickVaried(state, METER_BEATS, (b) => `${id}meter${b}`);
        const pitches = shuffle(state.random, STAFF_NOTES).slice(0, 4);
        const cards: MeterScore[] = [];
        for (const pitch of pitches) {
          const pair = pick(state.random, pairs);
          const card = id === 'L3' ? barWithPair(state, beats, pair, pitch) : barsWithPair(state, beats, pair, pitch);
          if (card) cards.push(card);
        }
        if (cards.length < 4) continue;
        // the wrong one: its second note moves a step, keeping the curve
        const [bad, ...good] = cards as [MeterScore, ...MeterScore[]];
        const second = bad.pair! + 1;
        const moved = neighbour(state, bad.notes[second]!.pitch!);
        const wrong: MeterScore = {
          ...bad,
          notes: bad.notes.map((x, i) => (i === second ? { ...x, pitch: moved } : x)),
        };
        const key = `${id}:${[wrong, ...good].map((c) => c.notes.map(symbolKey).join()).join('|')}`;
        if (state.used.has(key)) continue;
        state.used.add(key);
        // the outline would point at the answer: no pair is marked on these cards
        const plain = (c: MeterScore): MeterScore => {
          const { pair: _pair, ...rest } = c;
          return rest;
        };
        const options = placeCard(state, plain(wrong), good.map(plain), want);
        return meterQuestion(state, 'notATie', undefined, options.map(scoreOption), want, { spot: true });
      }
      throw new Error(`no ${id} fits`);
    },
  };
}

/** The window of a pair by ear: its longest length in beats, rounded up, and one more beat. */
const windowOf = (units: number) => Math.ceil(units / 4) + 1;

/**
 * L2: the pair written on the staff, two sounds of the same length and pitch, one sustained and one
 * with two attacks: "Qual som corresponde às notas ligadas?", "Qual tem dois ataques?" (the pair
 * written without the tie) or "Qual continuou sem tocar de novo?" Four different pairs a round.
 */
export const L2: Family = {
  id: 'L2',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  possibleCompetencies: ['C12'],
  evidence: () => ['C12'],
  draw: ({ state, want }) => {
    const [a, b] = pickNew(state, L2_PAIRS, (p) => `l2:${p.join('+')}`);
    const prompt = evenly(state, 'l2ask', ['t6TiedSound', 't6TwoAttacks', 't6NoReattack'] as const);
    const tied = tiedPair(a, b, A4);
    const apart = [noteOf(a, A4), noteOf(b, A4)];
    const window = windowOf(a + b);
    const timbre = timbreOf(state);
    const asked = prompt === 't6TwoAttacks' ? apart : tied;
    const other = prompt === 't6TwoAttacks' ? tied : apart;
    const sounds = [notesSound(asked, window, timbre), notesSound(other, window, timbre)];
    const score: MeterScore = { clef: 'treble', notes: asked, bars: [], end: 'none' };
    return listenQuestion(state, prompt, want === 0 ? sounds : [sounds[1]!, sounds[0]!], twoSounds, want, { score });
  },
};

/**
 * L5: the same two bars twice, with the same notes and pulse: in one the note over the bar line is
 * tied (no new attack), in the other it is struck again: "Em qual o som continua na troca de
 * compasso, sem novo ataque?" The accent of the new bar is on the click, not the note. Four
 * different pairs a round.
 */
export const L5: Family = {
  id: 'L5',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  possibleCompetencies: ['C12'],
  evidence: () => ['C12'],
  draw: ({ state, want }) => {
    for (let tries = 0; tries < 100; tries++) {
      const pair = pickNew(state, L_PAIRS_N2, (p) => `l5:${p.join('+')}`);
      const beats = pickVaried(state, METER_BEATS, (b) => `l5meter${b}`);
      const tied = barsWithPair(state, beats, pair, A4);
      if (!tied) continue;
      // every note on the Lá: only the attack at the bar line differs
      const notes = at(tied.notes, A4);
      const apart = notes.map((x) => {
        const { tie: _tie, ...rest } = x;
        return rest;
      });
      const time = METER[beats];
      const sounds = [measuresSound(notes, time), measuresSound(apart, time)];
      const { pair: _pair, ...shown } = { ...tied, notes };
      return listenQuestion(state, 't6NoAttackAtBar', want === 0 ? sounds : [sounds[1]!, sounds[0]!], twoSounds, want, {
        score: shown,
        meter: time,
      });
    }
    throw new Error('no L5 fits');
  },
};

// ---- T6.7 Ponto de aumento

const DOTTED_FIGURES = ['half', 'quarter'] as const;
const dottedNote = (figure: Figure, pitch?: PitchedNote): MeterNote =>
  n(figure, { dotted: true, ...(pitch ? { pitch } : {}) });
const alone = (notes: readonly MeterNote[]): MeterScore => ({ notes, bars: [], end: 'none' });

/** P1: a dotted figure: "Quanto o ponto acrescenta?" ¼ · ½ · 1 · 2 (longest first): 1 for the mínima, ½ for the semínima. */
export const P1: Family = {
  id: 'P1',
  game: 'lightning',
  options: 4,
  possibleCompetencies: ['C11'],
  evidence: () => ['C11'],
  positions: (random, count) => (count === 2 ? shuffle(random, [1, 2]) : undefined),
  draw: ({ state, want }) => {
    const figure = want === 1 ? 'half' : want === 2 ? 'quarter' : pick(state.random, DOTTED_FIGURES);
    const options = [8, 4, 2, 1];
    const right = options.indexOf(unitsOf({ figure }) / 2);
    return meterQuestion(state, 'dotAdds', scoreVisual(alone([dottedNote(figure)])), options.map(unitsOption), right);
  },
};

/** Lengths of P2, longest first. */
const P2_POOL = [16, 12, 10, 8, 6, 4, 2];

/**
 * P2: a dotted figure: "Quantos tempos dura a figura inteira?" four lengths with the value without
 * the dot and the value added among them: 3 for the mínima (1st or 2nd place), 1½ for the semínima
 * (2nd). One of each in a level.
 */
export const P2: Family = {
  id: 'P2',
  game: 'lightning',
  options: 4,
  possibleCompetencies: ['C11'],
  evidence: () => ['C11'],
  positions: (random, count, round) => (count === 2 ? shuffle(random, [0, 1]) : count === 1 ? [round % 2] : undefined),
  draw: ({ state, want }) => {
    const figure = want === 0 ? 'half' : 'quarter';
    const plain = unitsOf({ figure });
    const total = plain + plain / 2;
    const must = [total, plain, plain / 2];
    const extras = shuffle(
      state.random,
      P2_POOL.filter((u) => !must.includes(u)),
    );
    const sets = extras.map((x) => [...must, x].sort((a, b) => b - a));
    const set = sets.find((s) => s.indexOf(total) === want) ?? sets[0]!;
    return meterQuestion(
      state,
      'dottedLength',
      scoreVisual(alone([dottedNote(figure)])),
      set.map(unitsOption),
      set.indexOf(total),
    );
  },
};

/** The tied pair that sounds like each dotted figure (the longer first, the usual order). */
const EQUIVALENT: Readonly<Record<'half' | 'quarter', readonly [number, number]>> = { half: [8, 4], quarter: [4, 2] };

/** Symbols for the options of P3, P6 and P7, longest first. */
const SYMBOLS: readonly RhythmSymbol[] = [16, 12, 8, 6, 4, 2].map((u) => symbolOfUnits(u)!);

/** Four symbols with the one of `units` at `want`, longest first. */
const symbolsAt = (state: DrawState, units: number, want: number) =>
  placeInOrder(state, SYMBOLS, symbolOfUnits(units)!, 4, want, (a, b) => symbolKey(a) === symbolKey(b));

/** Cards of tied pairs (or two attacks), none equal to the right one. */
function pairCards(right: readonly [number, number], allowReattack: boolean): MeterScore[] {
  const total = right[0] + right[1];
  const pairs: (readonly [number, number])[] = [
    [8, 8],
    [4, 4],
    [8, 2],
    [2, 2],
    [8, 4],
    [4, 2],
    [2, 4],
  ];
  // never the same pair reversed (an equally right writing), never the same sum
  const tied = pairs.filter((p) => p[0] + p[1] !== total).map((p) => alone(tiedPair(p[0], p[1], A4)));
  const reattack = allowReattack ? [alone([noteOf(right[0], A4), noteOf(right[1], A4)])] : [];
  return [...reattack, ...tied];
}

/**
 * P3: "Qual escrita representa o mesmo som contínuo?" a dotted figure and four cards (one tied pair
 * of the same sum; the others two attacks with the same sum, or another sum), or the other way
 * round, the tied pair and four figures. One of each value and of each way in a level.
 */
export const P3: Family = {
  id: 'P3',
  game: 'lightning',
  options: 4,
  // P1 and P2 keep the order of their lengths (1st to 3rd place): left to the balance of the group,
  // P3 would always take the 4th place; two places of its own, drawn
  positions: (random, count) => (count <= 4 ? shuffle(random, [0, 1, 2, 3]).slice(0, count) : undefined),
  possibleCompetencies: ['C11'],
  evidence: () => ['C11'],
  draw: ({ state, want }) => {
    const figure = evenly(state, 'p3figure', DOTTED_FIGURES);
    const pair = EQUIVALENT[figure];
    // the figures keep their order: when the planned place cannot hold the right one, the cards
    const symbols = symbolsAt(state, pair[0] + pair[1], want);
    const writing = evenly(state, 'p3way', [true, false]) || !symbols;
    if (writing) {
      const right = alone(tiedPair(pair[0], pair[1], A4));
      const others = shuffle(state.random, pairCards(pair, true).slice(1));
      const distractors = [pairCards(pair, true)[0]!, ...others.slice(0, 2)];
      const cards = placeCard(state, right, distractors, want);
      return meterQuestion(
        state,
        'sameSoundWriting',
        scoreVisual(alone([dottedNote(figure, A4)])),
        cards.map(scoreOption),
        want,
      );
    }
    return meterQuestion(
      state,
      'sameSoundFigure',
      scoreVisual(alone(tiedPair(pair[0], pair[1], A4))),
      symbols!.map(symbolOption),
      want,
    );
  },
};

/**
 * P4: a dotted figure written, two sounds with the pulse, the same pitch and timbre: one lasts as the
 * figure, the other less, more, or has two attacks (the tied pair struck twice). "Qual som corresponde
 * a esta figura pontuada?" Two of each figure in a level.
 */
export const P4: Family = {
  id: 'P4',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  possibleCompetencies: ['C12'],
  evidence: () => ['C12'],
  draw: ({ state, want }) => {
    const figure = evenly(state, 'p4figure', DOTTED_FIGURES);
    const kind = evenly(state, 'p4other', ['shorter', 'longer', 'reattack'] as const);
    const plain = unitsOf({ figure });
    const right = [dottedNote(figure, A4)];
    const [a, b] = EQUIVALENT[figure];
    const other =
      kind === 'reattack' ? [noteOf(a, A4), noteOf(b, A4)] : [noteOf(kind === 'shorter' ? plain : plain * 2, A4)];
    const window = windowOf(plain * 2);
    const timbre = timbreOf(state);
    const sounds = [notesSound(right, window, timbre), notesSound(other, window, timbre)];
    return listenQuestion(state, 't6DottedSound', want === 0 ? sounds : [sounds[1]!, sounds[0]!], twoSounds, want, {
      score: alone(right),
    } satisfies Partial<ListenQuestion>);
  },
};

/** The bars of P6: (beats, before, after, missing), sixteenths; the missing one is a "?". */
const P6_BARS: readonly { beats: MeterBeats; before: number[]; after: number[]; missing: number }[] = [
  { beats: 3, before: [4], after: [2], missing: 6 },
  { beats: 2, before: [], after: [2], missing: 6 },
  { beats: 4, before: [8], after: [2], missing: 6 },
  { beats: 3, before: [], after: [2, 4], missing: 6 },
  { beats: 4, before: [4, 4], after: [2], missing: 6 },
  { beats: 4, before: [4], after: [], missing: 12 },
  { beats: 4, before: [], after: [4], missing: 12 },
  { beats: 3, before: [], after: [], missing: 12 },
  { beats: 4, before: [2, 2], after: [], missing: 12 },
  { beats: 4, before: [12], after: [], missing: 4 },
  { beats: 3, before: [6, 2], after: [], missing: 4 },
  { beats: 2, before: [6], after: [], missing: 2 },
  { beats: 4, before: [8], after: [], missing: 8 },
];

/**
 * P6: a bar with one figure missing ("?") at its start, middle or end: "Qual figura completa este
 * compasso?" four symbols, only one of the missing length. The gap is 1½ or 3 beats, and once at most
 * a plain figure, so the dotted one is not always the answer.
 */
export function p6(): Family {
  return {
    id: 'P6',
    game: 'lightning',
    options: 4,
    possibleCompetencies: ['C14.e'],
    evidence: () => ['C14.e'],
    draw: ({ state, want }) => {
      const plainAllowed = !state.used.has('p6plain');
      for (let tries = 0; tries < 100; tries++) {
        const bar = pickNew(
          state,
          P6_BARS.filter((b) => plainAllowed || b.missing === 6 || b.missing === 12),
          (b) => `p6:${b.beats}:${b.before.join()}:${b.after.join()}`,
        );
        const options = symbolsAt(state, bar.missing, want);
        if (!options) continue;
        if (bar.missing !== 6 && bar.missing !== 12) state.used.add('p6plain');
        const notes = [...bar.before, ...bar.after].map((u) => noteOf(u));
        const score = oneBar(METER[bar.beats], notes, { gap: bar.before.length });
        if (notesUnits(notes) + bar.missing !== measureUnits(METER[bar.beats]))
          throw new Error('P6 bar does not close');
        return meterQuestion(state, 'missingFigure', scoreVisual(score), options.map(symbolOption), want);
      }
      throw new Error('no P6 fits');
    },
  };
}

/** Pairs inside a bar for P7, with the figure that replaces them (one plain: ½ + ½ = semínima). */
const P7_PAIRS: readonly { pair: readonly [number, number]; dotted: boolean }[] = [
  { pair: [8, 4], dotted: true },
  { pair: [4, 2], dotted: true },
  { pair: [2, 2], dotted: false },
  { pair: [4, 4], dotted: false },
];

/**
 * P7: equivalence inside one bar. A tied pair outlined in a bar: "Qual figura dura o mesmo que as
 * notas ligadas?" (one of the three in a level is the plain ½ + ½ = semínima), or the other way
 * round, a dotted figure: "Qual escrita representa o mesmo som contínuo?" four tied pairs, only one
 * of the same sum. Never a tie over a bar line replaced by one note.
 */
export const P7: Family = {
  id: 'P7',
  game: 'lightning',
  options: 4,
  possibleCompetencies: ['C11'],
  evidence: () => ['C11'],
  draw: ({ state, want }) => {
    const way = evenly(state, 'p7way', ['dotted', 'plain', 'writing'] as const);
    for (let tries = 0; tries < 100; tries++) {
      if (way === 'writing') {
        const figure = pick(state.random, DOTTED_FIGURES);
        const pair = EQUIVALENT[figure];
        const right = alone(tiedPair(pair[0], pair[1], A4));
        const distractors = shuffle(state.random, pairCards(pair, false)).slice(0, 3);
        const cards = placeCard(state, right, distractors, want);
        return meterQuestion(
          state,
          'sameSoundWriting',
          scoreVisual(alone([dottedNote(figure, A4)])),
          cards.map(scoreOption),
          want,
        );
      }
      const { pair } = pick(
        state.random,
        P7_PAIRS.filter((p) => p.dotted === (way === 'dotted')),
      );
      const total = pair[0] + pair[1];
      const options = symbolsAt(state, total, want);
      if (!options) continue;
      const beats = pickVaried(state, METER_BEATS, (b) => `p7meter${b}`);
      const score = barWithPair(state, beats, pair, pick(state.random, STAFF_NOTES));
      if (!score) continue;
      return meterQuestion(state, 'sameSoundFigure', scoreVisual(score), options.map(symbolOption), want);
    }
    throw new Error('no P7 fits');
  },
};
