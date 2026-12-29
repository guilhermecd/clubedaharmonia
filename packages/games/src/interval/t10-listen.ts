/**
 * T10 · the ear (sheet `docs/trilha/T10-intervalos/FICHA.md`, "Escuta"; IN01, IN03, IN04, IN58–IN72,
 * IN79).
 *
 * - Piano, 500 ms a note, an attack every 650 ms, one level; two notes together start in the same
 *   instant, each 3 dB lower (the pair as loud as one note), and the sound goes on in silence until
 *   the length of two notes in a row: neither the length nor the force tells how it is presented.
 * - Every sound is heard to its end with the app's sound on before answering, and again freely.
 * - The answers are distances in semitones, never a class: 6 semitons are a 4ª aumentada or a 5ª
 *   diminuta, and the ear does not tell which.
 * - Two pairs compared start on the same note and go the same way; the ones matched to a model start
 *   on another note, so the register never gives the answer.
 */
import { type IntervalDirection, simpleSpellings } from '@clube/theory';
import { evenly, half, pickNew } from '../drawing';
import type { FindQuestion } from '../keyboard/questions';
import { pitchName } from '../listen/pitch';
import type { ListenOption, ListenPrompt, ListenQuestion, Sound, SoundEvent, TextAnswer } from '../listen/questions';
import { shuffle } from '../random';
import type { FamilyDraw } from '../v2/rounds';
import { family, keysView, one, placedAt, usual } from './t10-common';

// ---- sound

/** Seconds a note of T10 sounds, and from one attack to the next (sheet, proposed: to calibrate in V3). */
export const T10_NOTE_SECONDS = 0.5;
export const T10_ATTACK_SECONDS = 0.65;
/** The level of each of two notes together, in dB: the pair as loud as one note alone. */
export const TOGETHER_DB = -3;
/** The lowest and the highest sound of T10's listening: Dó3 and Sol5. */
export const HEARD_LOW = 48;
export const HEARD_HIGH = 79;

const tone = (midi: number, at: number, levelDb = 0): SoundEvent => ({
  at,
  duration: T10_NOTE_SECONDS,
  pitch: pitchName(midi),
  instrument: 'piano',
  levelDb,
  gain: levelDb === 0 ? 1 : 0.708,
});

/** Notes one after the other: a repeated one is attacked again. */
export const inARow = (keys: readonly number[]): Sound => ({
  events: keys.map((k, i) => tone(k, Math.round(i * T10_ATTACK_SECONDS * 1000) / 1000)),
});
/** Two notes in the same instant, as long on the screen as two in a row. */
export const together = (keys: readonly number[]): Sound => ({
  events: keys.map((k) => tone(k, 0, TOGETHER_DB)),
  length: T10_ATTACK_SECONDS + T10_NOTE_SECONDS,
});

// ---- the pairs heard

const way = (direction: IntervalDirection) => (direction === 'up' ? 1 : -1);

/** A start from which every distance (with its way) stays in the range heard, new in the round. */
function startFor(input: FamilyDraw, reaches: readonly number[], not: readonly number[] = []): number {
  const starts: number[] = [];
  for (let m = HEARD_LOW; m <= HEARD_HIGH; m++) {
    if (!not.includes(m) && reaches.every((r) => m + r >= HEARD_LOW && m + r <= HEARD_HIGH)) starts.push(m);
  }
  return pickNew(input.state, starts, (m) => `T10:heard:${m}`);
}

const direction = (input: FamilyDraw, id: string): IntervalDirection =>
  evenly(input.state, `T10:${id}:way`, ['up', 'down'] as const);

const listen = (
  input: FamilyDraw,
  prompt: ListenPrompt,
  sounds: readonly Sound[],
  options: readonly ListenOption[],
  correctIndex: number,
  more: Partial<ListenQuestion> = {},
): ListenQuestion => ({
  kind: 'listen',
  index: input.state.index,
  prompt,
  sounds,
  options,
  correctIndex,
  mustHear: true,
  ...more,
});
const text = (value: TextAnswer): ListenOption => ({ kind: 'text', value });
const distances = (values: readonly number[]): ListenOption[] => values.map((value) => ({ kind: 'semitones', value }));

/** The distances two white keys make, from 1 to 12 semitones, and white keys that far apart. */
const WHITE = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79];
function whitePair(input: FamilyDraw, id: string, to: IntervalDirection): [number, number] {
  const size = evenly(input.state, `T10:${id}:size`, [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12]);
  const starts = WHITE.filter((m) => WHITE.includes(m + way(to) * size));
  const start = pickNew(input.state, starts, (m) => `T10:heard:${m}`);
  return [start, start + way(to) * size];
}

// ---- T10.1

const presented = (input: FamilyDraw, id: string, harmonic: boolean): Sound => {
  const keys = whitePair(input, id, harmonic ? 'up' : direction(input, id));
  return harmonic ? together(keys) : inARow(keys);
};

/** IN01: one after the other (melódico) or together (harmônico). */
export const IN01 = family(
  'IN01',
  'listen',
  (input) =>
    listen(
      input,
      't10Presentation',
      [presented(input, 'IN01', input.want === 1)],
      [text('melodic'), text('harmonic')],
      input.want,
    ),
  2,
  true,
);

/** IN03: the drawing of the two notes in time, without names. */
export const IN03 = family(
  'IN03',
  'listen',
  (input) =>
    listen(
      input,
      't10WhichTimeline',
      [presented(input, 'IN03', input.want === 1)],
      [
        { kind: 'timeline', value: 'sequence' },
        { kind: 'timeline', value: 'together' },
      ],
      input.want,
    ),
  2,
  true,
);

/** IN04: the movement heard: up, down, or the same height played again. */
export const IN04 = family(
  'IN04',
  'listen',
  (input) => {
    const moves = ['up', 'down', 'same'] as const;
    const right = moves[input.want]!;
    const keys = right === 'same' ? [startFor(input, [0]), 0] : whitePair(input, 'IN04', right);
    if (right === 'same') keys[1] = keys[0]!;
    return listen(input, 't10Movement', [inARow(keys)], moves.map(text), input.want);
  },
  3,
  true,
);

// ---- comparing distances

const SOUND_NAMES = ['sound1', 'sound2', 'sound3'] as const;

/** The blocks two pairs are compared in, by family (sheet, T10.9: small blocks, neighbours last). */
type Block = readonly [number, number];

/** Two pairs from the same note, the same way: which is wider or narrower. */
function compareTwo(input: FamilyDraw, block: Block, to: IntervalDirection, wider: boolean): ListenQuestion {
  const [small, large] = [Math.min(...block), Math.max(...block)];
  const start = startFor(input, [small * way(to), large * way(to)]);
  const right = wider ? large : small;
  const other = wider ? small : large;
  const sizes = input.want === 0 ? [right, other] : [other, right];
  return listen(
    input,
    wider ? 't10Wider' : 't10Narrower',
    sizes.map((s) => inARow([start, start + way(to) * s])),
    [text('sound1'), text('sound2')],
    input.want,
  );
}

const blocksOf = (values: readonly number[]): Block[] =>
  values.flatMap((a, i) => values.slice(i + 1).map((b): Block => [a, b]));
const FIRST_BLOCK = [0, 3, 4, 7, 12];

/** IN58: two pairs going up, one clearly wider. */
export const IN58 = family(
  'IN58',
  'listen',
  (input) => compareTwo(input, evenly(input.state, 'T10:IN58', blocksOf(FIRST_BLOCK)), 'up', true),
  2,
);

/** IN64: 3 against 4 semitones, the narrower and the wider asked in turn. */
export const IN64 = family(
  'IN64',
  'listen',
  (input) => compareTwo(input, [3, 4], direction(input, 'IN64'), half(input.state, 'T10:IN64')),
  2,
);

/** IN68: two neighbour distances of the larger blocks. */
export const IN68 = family(
  'IN68',
  'listen',
  (input) => {
    const block = evenly(input.state, 'T10:IN68', [
      [8, 9],
      [10, 11],
      [5, 6],
      [6, 7],
    ] as const);
    return compareTwo(input, block, direction(input, 'IN68'), half(input.state, 'T10:IN68:which'));
  },
  2,
);

/** IN60: the widest of three pairs, each from its own note, all going up. */
export const IN60 = family(
  'IN60',
  'listen',
  (input) => {
    const { state, want } = input;
    const left = evenly(
      state,
      'T10:IN60',
      FIRST_BLOCK.flatMap((a, i) =>
        FIRST_BLOCK.slice(i + 1).flatMap((b, j) => FIRST_BLOCK.slice(i + j + 2).map((c) => [a, b, c] as const)),
      ),
    );
    const widest = Math.max(...left);
    const sizes = placedAt(
      state,
      want,
      widest,
      left.filter((s) => s !== widest),
    );
    const starts: number[] = [];
    for (const s of sizes) starts.push(startFor(input, [s], starts));
    return listen(
      input,
      't10Widest',
      sizes.map((s, i) => inARow([starts[i]!, starts[i]! + s])),
      SOUND_NAMES.map(text),
      want,
    );
  },
  3,
);

/** A model first, then two pairs from another note: which one has the distance of the model. */
function matchModel(
  input: FamilyDraw,
  [right, other]: Block,
  modelWay: IntervalDirection,
  pairWay: IntervalDirection,
): ListenQuestion {
  const model = startFor(input, [right * way(modelWay)]);
  const start = startFor(input, [right * way(pairWay), other * way(pairWay)], [model]);
  const sizes = input.want === 0 ? [right, other] : [other, right];
  return listen(
    input,
    't10SameDistance',
    [inARow([model, model + right * way(modelWay)]), ...sizes.map((s) => inARow([start, start + way(pairWay) * s]))],
    [text('sound1'), text('sound2')],
    input.want,
    { reference: true },
  );
}
/** Both sizes of a block in turn as the model. */
const ordered = (blocks: readonly Block[]): Block[] =>
  blocks.flatMap(([a, b]): Block[] => [
    [a, b],
    [b, a],
  ]);

/** IN59: the model and the pairs go up. */
export const IN59 = family(
  'IN59',
  'listen',
  (input) => matchModel(input, evenly(input.state, 'T10:IN59', ordered(blocksOf(FIRST_BLOCK))), 'up', 'up'),
  2,
);

/** IN63: the model goes one way and the pairs the other (0, the repeated note, only as the wrong one). */
export const IN63 = family(
  'IN63',
  'listen',
  (input) => {
    const block = evenly(
      input.state,
      'T10:IN63',
      ordered(blocksOf([0, 5, 7, 12])).filter(([right]) => right !== 0),
    );
    const to = direction(input, 'IN63');
    return matchModel(input, block, to, to === 'up' ? 'down' : 'up');
  },
  2,
);

/** IN66: 1 against 2 semitones. */
export const IN66 = family(
  'IN66',
  'listen',
  (input) => {
    const to = direction(input, 'IN66');
    return matchModel(input, evenly(input.state, 'T10:IN66', ordered([[1, 2]])), to, to);
  },
  2,
);

// ---- the distance of one pair

/** One pair heard alone: its distance among the ones of a block, always in the same order. */
const distanceOf = (id: string, block: readonly number[], to?: IntervalDirection, harmonic = false) =>
  family(
    id,
    'listen',
    (input) => {
      const size = block[input.want]!;
      const goes = harmonic ? 'up' : (to ?? direction(input, id));
      const start = startFor(input, [size * way(goes)]);
      const keys = [start, start + size * way(goes)];
      return listen(input, 't10Distance', [harmonic ? together(keys) : inARow(keys)], distances(block), input.want);
    },
    block.length,
    true,
  );

export const IN61 = distanceOf('IN61', [0, 5, 7, 12], 'up');
export const IN62 = distanceOf('IN62', [0, 5, 7, 12], 'down');
export const IN65 = distanceOf('IN65', [1, 2, 3, 4]);
export const IN67 = distanceOf('IN67', [8, 9, 10, 11]);
export const IN69 = distanceOf('IN69', [5, 6, 7]);
export const IN71 = distanceOf('IN71', [3, 4, 6, 7], undefined, true);

/** IN70: which of two harmonic pairs over the same low note has the distance asked for. */
export const IN70 = family(
  'IN70',
  'listen',
  (input) => {
    const [right, other] = evenly(
      input.state,
      'T10:IN70',
      ordered([
        [3, 4],
        [5, 7],
        [6, 7],
        [8, 9],
        [10, 11],
        [7, 12],
      ]),
    );
    const start = startFor(input, [right, other]);
    const sizes = input.want === 0 ? [right, other] : [other, right];
    return listen(
      input,
      't10WhichDistance',
      sizes.map((s) => together([start, start + s])),
      [text('sound1'), text('sound2')],
      input.want,
      { semitones: right },
    );
  },
  2,
);

/**
 * IN72: the first key is named and lit, the two notes are heard, the second is found on the keyboard.
 * The key chosen is silent until the answer is sent (sheet: "só ouvir após confirmar").
 */
export const IN72 = family('IN72', 'find', (input): FindQuestion => {
  const { state } = input;
  const to = direction(input, 'IN72');
  const size = pickNew(
    state,
    Array.from({ length: 12 }, (_, i) => i + 1),
    (v) => `IN72:${v}`,
  );
  const start = startFor(input, [size * way(to)]);
  const target = start + size * way(to);
  return {
    kind: 'find',
    index: state.index,
    // the octaves of both sides are not needed: the keyboard goes past both keys
    keyboard: keysView(state, [start, target], [start]),
    prompt: {
      type: 'heard',
      from: one(state, simpleSpellings(start).filter(usual)),
      sound: inARow([start, target]),
    },
    taps: 1,
    targets: [target],
    confirm: true,
    mustHear: true,
    soundRequired: true,
  };
});

/** The three blocks a distance is asked in, inside a motif. */
const MOTIF_BLOCKS = [
  [1, 2, 3, 4],
  [5, 6, 7],
  [8, 9, 10, 11],
] as const;

/** IN79: four notes in a row, all alike in time: the distance between two neighbours, told by their order. */
export const IN79 = family(
  'IN79',
  'listen',
  (input) => {
    const { state, want } = input;
    // the block of three only when the right answer may be at the place wanted
    const block = evenly(state, `T10:IN79:${want > 2}`, want > 2 ? [MOTIF_BLOCKS[0], MOTIF_BLOCKS[2]] : MOTIF_BLOCKS);
    const between = evenly(state, 'T10:IN79:between', [1, 2, 3]);
    const size = block[want]!;
    for (let tries = 0; tries < 200; tries++) {
      const steps = [1, 2, 3].map((n) => (n === between ? size : one(state, [1, 2, 3, 4, 5])));
      const signs = shuffle(state.random, half(state, 'T10:IN79:shape') ? [1, 1, -1] : [1, -1, -1]);
      const start = one(state, WHITE);
      const keys = steps.reduce<number[]>((all, s, i) => [...all, all.at(-1)! + s * signs[i]!], [start]);
      if (keys.every((k) => k >= HEARD_LOW && k <= HEARD_HIGH)) {
        return listen(input, 't10BetweenAttacks', [inARow(keys)], distances(block), want, { between });
      }
    }
    throw new Error('IN79: no motif');
  },
  4,
);
