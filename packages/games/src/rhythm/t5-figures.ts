/**
 * T5.1 O pulso, T5.2 As figuras e suas partes and T5.3 Quanto vale (T5-O01 to T5-O07): the
 * families of the sheet `docs/trilha/T5-figuras-e-pausas/FICHA.md` (T5-P01, T5-P02, T5-P06).
 *
 * - by ear (T5.1): 80 BPM, 4 clicks, the same window for every sound of a family, heard to the end
 *   with the sound on; the length of the whole stretch is asked, never the number of attacks;
 * - figures: names and drawings in their order; FE and VE: 4 different cards, one wrong, its label
 *   the fifth one absent (a neighbour);
 * - stems (O04): lone notes inside the staff, one voice; the 3rd line takes both ways and is
 *   never an error; HE exactly one stem against the rule.
 */
import { type Clef, type Figure, isRightStem, noteAtStep, type Stem, stemSide } from '@clube/theory';
import { type DrawState, evenly, insertedAt, pickVaried } from '../drawing';
import { listenQuestion, twoSounds } from '../listen/listen-question';
import type { ListenOption, Sound } from '../listen/questions';
import { pick, shuffle } from '../random';
import { eachPlaceOnce } from '../recipe';
import type { Family } from '../v2/rounds';
import { type FigureTrait, type RhythmSpotCard, type RhythmSpotQuestion, TRAIT_FIGURE } from './questions';
import { clickPattern, eventsSound } from './sounds';
import {
  BEAT,
  comparePair,
  FIVE,
  FOUR,
  group,
  namedSpot,
  nameOption,
  orderedPick,
  rhythmQuestion,
  stemFor,
  symbolOption,
  unitsOfFigure,
  unitsOption,
} from './t5-common';

// ---- T5.1 O pulso (by ear)

/** Every sound of a family of T5.1 has this window after the clicks: 4 beats and one more. */
const PULSE_WINDOW = 5;

/** The sound of a stretch of `beats` beats: one sustained note, or repeated semínimas. */
function stretch(beats: number, repeated: boolean): Sound {
  const events = repeated
    ? Array.from({ length: beats }, (_, i) => ({ start: i * BEAT, length: BEAT, sound: true }))
    : [{ start: 0, length: beats * BEAT, sound: true }];
  return eventsSound(events, PULSE_WINDOW);
}

/**
 * PC: "Quantos tempos durou o som?", 1 to 4 beats, one count of each in a level (the 4 places of
 * the right answer). The stretch is one sustained sound or repeated semínimas, evenly: the
 * question asks the length of the whole stretch, never the number of attacks.
 */
export const PC: Family = {
  id: 'PC',
  game: 'listen',
  options: 4,
  modality: 'auditory',
  evidence: () => ['C10', 'C03'],
  draw: ({ state, want }) => {
    const beats = want + 1;
    const repeated = beats > 1 && evenly(state, 'pcRepeated', [true, false]);
    const options: ListenOption[] = [1, 2, 3, 4].map((value) => ({ kind: 'beats', value }));
    return listenQuestion(state, 't5CountBeats', [stretch(beats, repeated)], options, want);
  },
};

/** PI: two stretches of different lengths, "Qual trecho dura N tempos?" One sustained, one repeated. */
export const PI: Family = {
  id: 'PI',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  evidence: () => ['C10', 'C03'],
  draw: ({ state, want }) => {
    const beats = pickVaried(state, [2, 3, 4], (b) => `pi${b}`);
    const other = pick(
      state.random,
      [1, 2, 3, 4].filter((b) => b !== beats),
    );
    // the one asked is not always the one with more attacks
    const askedRepeated = evenly(state, 'piRepeated', [true, false]);
    const asked = stretch(beats, askedRepeated);
    const shown = stretch(other, !askedRepeated);
    const sounds = want === 0 ? [asked, shown] : [shown, asked];
    return listenQuestion(state, 't5WhichLasts', sounds, twoSounds, want, { beats });
  },
};

const LESS_SAME_MORE: readonly ListenOption[] = [
  { kind: 'text', value: 'lastedLess' },
  { kind: 'text', value: 'equal' },
  { kind: 'text', value: 'lastedMore' },
];

/**
 * PR: "O segundo trecho durou menos, o mesmo ou mais que o primeiro?" The two of a level are one
 * equal (the same length with a different number of attacks) and one shorter or longer, which
 * turns by round (T5-P06: two comparisons cannot cover three relations in one round).
 */
export const PR: Family = {
  id: 'PR',
  game: 'listen',
  options: 3,
  modality: 'auditory',
  evidence: () => ['C10', 'C03'],
  positions: (random, n, round) => (n === 2 ? shuffle(random, [1, round % 2 === 0 ? 0 : 2]) : undefined),
  draw: ({ state, want }) => {
    if (want === 1) {
      const beats = pickVaried(state, [2, 3, 4], (b) => `pr${b}`);
      const firstRepeated = evenly(state, 'prRepeated', [true, false]);
      return listenQuestion(
        state,
        't5CompareLength',
        [stretch(beats, firstRepeated), stretch(beats, !firstRepeated)],
        LESS_SAME_MORE,
        1,
      );
    }
    const first = pickVaried(state, [1, 2, 3, 4], (b) => `pr${b}`);
    const seconds = [1, 2, 3, 4].filter((b) => (want === 0 ? b < first : b > first));
    const second = seconds.length > 0 ? pick(state.random, seconds) : undefined;
    // a first length with room on the right side
    const a = second === undefined ? (want === 0 ? 3 : 2) : first;
    const b = second ?? (want === 0 ? 1 : 4);
    // the longer one with fewer attacks: a sustained sound against repeated ones
    const longerFirst = a > b;
    return listenQuestion(
      state,
      't5CompareLength',
      [stretch(a, !longerFirst), stretch(b, longerFirst)],
      LESS_SAME_MORE,
      want,
    );
  },
};

/** Gaps of a regular pattern and of irregular ones: 6 clicks, 5 beats in all (T5-P01). */
const REGULAR_GAPS: readonly number[] = [1, 1, 1, 1, 1];
const IRREGULAR_GAPS: readonly (readonly number[])[] = [
  [0.7, 1.3, 1, 1.3, 0.7],
  [1.3, 0.7, 1, 0.7, 1.3],
  [1, 0.7, 1.3, 0.7, 1.3],
];

/** REG: "Qual tem a pulsação regular?", two patterns with the same clicks and total. */
export const REG: Family = {
  id: 'REG',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  evidence: () => ['C10'],
  draw: ({ state, want }) => {
    const irregular = pickVaried(state, IRREGULAR_GAPS, (g) => `reg${g.join()}`);
    const regular = clickPattern(REGULAR_GAPS);
    const other = clickPattern(irregular);
    return listenQuestion(state, 't5Regular', want === 0 ? [regular, other] : [other, regular], twoSounds, want);
  },
};

// ---- T5.2 As figuras e suas partes

/** FN (O02): the figure shown, stem up, and the 4 names in order: the right one at `want`. */
export const FN_FOUR: Family = {
  id: 'FN',
  game: 'lightning',
  options: 4,
  positions: eachPlaceOnce(4),
  evidence: () => ['C11'],
  draw: ({ state, want }) => {
    const figure = FOUR[want]!;
    return rhythmQuestion(
      state,
      { type: 'name', shown: group(figure), stem: 'up' },
      FOUR.map((f) => nameOption(f)),
      want,
    );
  },
};

/** NF (O02): "Qual é a mínima?", the 4 figures drawn in order. */
export const NF: Family = {
  id: 'NF',
  game: 'lightning',
  options: 4,
  positions: eachPlaceOnce(4),
  evidence: () => ['C11'],
  draw: ({ state, want }) =>
    rhythmQuestion(
      state,
      { type: 'symbol', figure: FOUR[want]!, rest: false },
      FOUR.map((f) => symbolOption(f)),
      want,
    ),
};

const TRAIT_OF: Readonly<Record<string, FigureTrait>> = Object.fromEntries(
  Object.entries(TRAIT_FIGURE).map(([trait, figure]) => [figure, trait as FigureTrait]),
);

/**
 * FB (O02): "Qual tem cabeça vazia e haste?" between two neighbour figures (the confusion of
 * the sheet: open and filled heads), longer one first.
 */
export const FB: Family = {
  id: 'FB',
  game: 'lightning',
  options: 2,
  evidence: () => ['C11'],
  draw: ({ state, want }) => {
    // the right one first needs a shorter neighbour; second, a longer one
    const rights = FOUR.filter((_, i) => (want === 0 ? i < 3 : i > 0));
    const right = pickVaried(state, rights, (f) => `figure:${f}`);
    const at = FOUR.indexOf(right);
    const other = FOUR[want === 0 ? at + 1 : at - 1]!;
    const pair = want === 0 ? [right, other] : [other, right];
    return rhythmQuestion(
      state,
      { type: 'trait', trait: TRAIT_OF[right]! },
      pair.map((f) => symbolOption(f)),
      want,
    );
  },
};

/** FN (O03): any of the five figures, stem up or down, 4 of the 5 names. */
export const FN_FIVE: Family = {
  id: 'FN',
  game: 'lightning',
  options: 4,
  evidence: () => ['C11'],
  draw: ({ state, want }) => {
    const { right, options } = orderedPick(state, FIVE, 4, want, (f) => `figure:${f}`);
    return rhythmQuestion(
      state,
      { type: 'name', shown: group(right), stem: stemFor(state, right, true) },
      options.map((f) => nameOption(f)),
      options.indexOf(right),
    );
  },
};

/**
 * FG (O03): a colcheia or semicolcheia alone (with its flags) or two joined by a beam, stem up or
 * down: "Que figura é cada nota?" The tipo, not how many. The names keep their order, so the
 * right one is 3rd or 4th of the 4 (an exception of balance kept as the sheet asks: options of
 * durations are never shuffled).
 */
export const FG: Family = {
  id: 'FG',
  game: 'lightning',
  options: 4,
  evidence: () => ['C11'],
  // the names keep their order (T5-P06), so colcheia is always 3rd and semicolcheia 4th: the two
  // places alternate, the extra one by round (2, 3, 2 / 3, 2, 3)
  positions: (_random, n, round) => Array.from({ length: n }, (_, i) => 2 + ((i + round) % 2)),
  draw: ({ state, want }) => {
    // both flagged figures always among the options, so the answer is never "the only one with
    // flags": one of the three longer figures stays out, in turn
    const out = evenly(state, 'fgOut', ['whole', 'half', 'quarter'] as const);
    const options = FIVE.filter((f) => f !== out);
    const right = options[want]!;
    state.recent.push(`figure:${right}`);
    const count = evenly(state, 'fgBeam', [1, 2]);
    return rhythmQuestion(
      state,
      { type: 'name', shown: group(right, count), stem: stemFor(state, right, true) },
      options.map((f) => nameOption(f)),
      options.indexOf(right),
    );
  },
};

/** FE (O03): figures named, one name wrong. */
export const FE: Family = {
  id: 'FE',
  game: 'spot',
  options: 4,
  evidence: () => ['C11'],
  draw: ({ state, want }) => namedSpot(state, want, false),
};

// ---- T5.2 N3: stems (T5-O04, T5-P02)

/** Figures with a stem whose heads are asked about. */
const STEMMED: readonly Figure[] = ['half', 'quarter', 'eighth', 'sixteenth'];
/** Figures drawn with a stem on the wrong side (no flag to draw on a stem placed by hand). */
const PLAIN_STEMMED: readonly Figure[] = ['half', 'quarter'];
/** The 9 places inside the staff, from the 1st line (0) to the 5th (8); the 3rd line is 4. */
const BELOW: readonly number[] = [0, 1, 2, 3];
const ABOVE: readonly number[] = [5, 6, 7, 8];
const MIDDLE = 4;

const clefOf = (state: DrawState): Clef => evenly(state, 'stemClef', ['treble', 'bass'] as const);
const placeIn = (state: DrawState, steps: readonly number[]) => pickVaried(state, steps, (s) => `step${s}`);

/** HD: a lone note head inside the staff, "Para que lado vai a haste?": up, down or both ways. */
export const HD: Family = {
  id: 'HD',
  game: 'lightning',
  options: 3,
  evidence: () => ['C11'],
  // below, above and on the 3rd line, the fourth turning by round (T5-P02)
  positions: (random, n, round) => (n === 4 ? shuffle(random, [0, 1, 2, round % 3]) : undefined),
  draw: ({ state, want }) => {
    const clefSign = clefOf(state);
    const step = want === 0 ? placeIn(state, BELOW) : want === 1 ? placeIn(state, ABOVE) : MIDDLE;
    const figure = evenly(state, 'hdFigure', STEMMED);
    return rhythmQuestion(
      state,
      { type: 'stemDirection', note: noteAtStep(step, clefSign), clefSign, figure },
      (['up', 'down', 'both'] as const).map((value) => ({ kind: 'word', value })),
      want,
    );
  },
};

/** HL: the way told, "De que lado da cabeça fica a haste?": left (down) or right (up). */
export const HL: Family = {
  id: 'HL',
  game: 'lightning',
  options: 2,
  evidence: () => ['C11'],
  draw: ({ state, want }) => {
    const direction = want === 0 ? 'down' : 'up';
    const clefSign = clefOf(state);
    // a place where that way is right, so nothing contradicts the way told
    const step = placeIn(state, direction === 'up' ? [...BELOW, MIDDLE] : [MIDDLE, ...ABOVE]);
    const figure = evenly(state, 'hlFigure', STEMMED);
    return rhythmQuestion(
      state,
      { type: 'stemSide', note: noteAtStep(step, clefSign), clefSign, figure, direction },
      (['left', 'right'] as const).map((value) => ({ kind: 'word', value })),
      want,
    );
  },
};

/** The right stem of a place (on the 3rd line, either way). */
function rightStemAt(state: DrawState, step: number): Stem {
  const direction = step < MIDDLE ? 'up' : step > MIDDLE ? 'down' : evenly(state, 'middleWay', ['up', 'down'] as const);
  return { direction, side: stemSide(direction) };
}

/**
 * HE: 4 lone notes with stems, exactly one against the rule (its way, or its side), on one clef.
 * The 3rd line appears with either way and is never the error.
 */
export const HE: Family = {
  id: 'HE',
  game: 'spot',
  options: 4,
  evidence: () => ['C11'],
  draw: ({ state, want }): RhythmSpotQuestion => {
    const clefSign = clefOf(state);
    const error = evenly(state, 'heError', ['direction', 'side'] as const);
    // the wrong one is never on the 3rd line; one of the others is, when it can
    const wrongStep = placeIn(state, [...BELOW, ...ABOVE]);
    const others = shuffle(
      state.random,
      [0, 1, 2, 3, 5, 6, 7, 8].filter((s) => s !== wrongStep),
    ).slice(0, 2);
    const steps = shuffle(state.random, [MIDDLE, ...others]);
    const right = rightStemAt(state, wrongStep);
    const wrongStem: Stem =
      error === 'direction'
        ? { direction: right.direction === 'up' ? 'down' : 'up', side: right.direction === 'up' ? 'left' : 'right' }
        : { direction: right.direction, side: right.side === 'right' ? 'left' : 'right' };
    const wrongFigure = pick(state.random, error === 'side' ? PLAIN_STEMMED : STEMMED);
    const cards: RhythmSpotCard[] = steps.map((step) => ({
      type: 'stem',
      note: noteAtStep(step, clefSign),
      figure: pick(state.random, STEMMED),
      stem: rightStemAt(state, step),
    }));
    cards.splice(want, 0, {
      type: 'stem',
      note: noteAtStep(wrongStep, clefSign),
      figure: wrongFigure,
      stem: wrongStem,
    });
    return { kind: 'rhythmSpot', index: state.index, clefSign, options: cards, correctIndex: want };
  },
};

/** True when exactly the card at `wrong` breaks the rule of stems (the tests and the API check it). */
export function oneWrongStem(q: RhythmSpotQuestion): boolean {
  const clef = q.clefSign ?? 'treble';
  return q.options.every(
    (card, i) => card.type === 'stem' && isRightStem(card.note, clef, card.stem) === (i !== q.correctIndex),
  );
}

// ---- T5.3 Quanto vale

/** The values of each objective: semibreve to semínima, then colcheia, then semicolcheia. */
export const VALUES_O05: readonly Figure[] = ['whole', 'half', 'quarter'];
export const VALUES_O06: readonly Figure[] = FOUR;

/** FV: "Quanto vale esta figura?" with the values in order (O05 3, O06 4, O07 4 of 5). */
export function fv(set: readonly Figure[], size: number): Family {
  return {
    id: 'FV',
    game: 'lightning',
    options: size,
    positions: eachPlaceOnce(size),
    evidence: () => ['C11'],
    draw: ({ state, want }) => {
      const { right, options } = orderedPick(state, set, size, want, (f) => `figure:${f}`);
      return rhythmQuestion(
        state,
        { type: 'value', shown: group(right), stem: 'up' },
        options.map((f) => unitsOption(unitsOfFigure(f))),
        options.indexOf(right),
      );
    },
  };
}

/** VF: "Qual figura vale 1/2 tempo?", the figures in order. */
export function vf(set: readonly Figure[], size: number): Family {
  return {
    id: 'VF',
    game: 'lightning',
    options: size,
    positions: eachPlaceOnce(size),
    evidence: () => ['C11'],
    draw: ({ state, want }) => {
      const { right, options } = orderedPick(state, set, size, want, (f) => `figure:${f}`);
      return rhythmQuestion(
        state,
        { type: 'valueSymbol', units: unitsOfFigure(right), rest: false },
        options.map((f) => symbolOption(f)),
        options.indexOf(right),
      );
    },
  };
}

/** VC: "Qual figura dura mais?" (or menos). */
export function vc(set: readonly Figure[]): Family {
  return {
    id: 'VC',
    game: 'lightning',
    options: 2,
    evidence: () => ['C11'],
    draw: ({ state, want }) => comparePair(state, set, want, false, 'vc'),
  };
}

/** VE (O07): 4 different figures with their values written, one value wrong (the fifth absent one). */
export const VE: Family = {
  id: 'VE',
  game: 'spot',
  options: 4,
  evidence: () => ['C11'],
  draw: ({ state, want }): RhythmSpotQuestion => {
    const pairs = FIVE.flatMap((absent, a) =>
      [a - 1, a + 1].filter((w) => w >= 0 && w < FIVE.length).map((w) => ({ absent, wrong: FIVE[w]! })),
    );
    const { absent, wrong } = pickVaried(state, pairs, (p) => `figure:${p.wrong}`);
    const others = shuffle(
      state.random,
      FIVE.filter((f) => f !== absent && f !== wrong),
    );
    const figures = insertedAt(want, wrong, others);
    const options: RhythmSpotCard[] = figures.map((figure) => ({
      type: 'valued',
      figure,
      units: unitsOfFigure(figure === wrong ? absent : figure),
    }));
    return { kind: 'rhythmSpot', index: state.index, options, correctIndex: want };
  },
};
