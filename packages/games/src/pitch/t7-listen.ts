/**
 * T7 · listening to distances: D1–D2 (T7.1, a small step against a large one) and L1–L9 (T7.9,
 * tone and semitone: comparison, recognition, the same size as a reference). Sheet
 * `docs/trilha/T7-tom-e-semitom/FICHA.md`, "Som e estímulos auditivos".
 *
 * Every sound is two piano notes one after the other (`pairSound`), all of the same length and level:
 * only the distance differs. Starts, directions and sizes are balanced so no register, start or way
 * tells the answer; no name, keyboard or animation before the answer. Never the absolute pitch, a
 * spelling, or chromatic against diatonic by ear.
 */
import { type DrawState, evenly, pickNew } from '../drawing';
import { midiOfPitchName } from '../listen/pitch';
import type { ListenOption, ListenPrompt, ListenQuestion, Sound } from '../listen/questions';
import { pick } from '../random';
import type { Family } from '../v2/rounds';
import { LARGE, SMALL } from './t7-distance';
import { pairSound } from './t7-common';

/** Starts of the first levels (Dó4 to Si4) and of T7.9 N3 (Sol3 to Dó5), arrivals between Fá3 and Ré5. */
const STARTS_LOW = 60;
const STARTS_HIGH = 71;
const N3_LOW = 55;
const N3_HIGH = 72;
const N3_FLOOR = 53;
const N3_CEILING = 74;

const SOUND_OPTIONS: readonly ListenOption[] = [
  { kind: 'text', value: 'sound1' },
  { kind: 'text', value: 'sound2' },
];
const SIZE_OPTIONS: readonly ListenOption[] = [
  { kind: 'text', value: 'semitone' },
  { kind: 'text', value: 'tone' },
];

/** A heard pair: its start and its move in semitones (+ up). */
interface Heard {
  readonly start: number;
  readonly move: number;
}
const soundOf = ({ start, move }: Heard): Sound => pairSound(start, start + move);
const heardKey = ({ start, move }: Heard) => `${start}:${move}`;

/** A listening question of T7: heard to its end before answering, every sound the same time on the screen. */
function listening(
  state: DrawState,
  prompt: ListenPrompt,
  heard: readonly Heard[],
  options: readonly ListenOption[],
  correctIndex: number,
  reference = false,
): ListenQuestion {
  return {
    kind: 'listen',
    index: state.index,
    prompt,
    sounds: heard.map(soundOf),
    options,
    correctIndex,
    ...(reference ? { reference: true } : {}),
    mustHear: true,
    evenTiming: true,
  };
}

const between = (state: DrawState, low: number, high: number) => low + Math.floor(state.random() * (high - low + 1));

/** Two pairs from the same start (D1, L1, L2): the right one at `want`. */
function sameStart(state: DrawState, family: string, rightMove: number, otherMove: number, want: number): Heard[] {
  const start = pickNew(
    state,
    Array.from({ length: STARTS_HIGH - STARTS_LOW + 1 }, (_, i) => STARTS_LOW + i),
    (s) => `${family}:${s}`,
  );
  const right = { start, move: rightMove };
  const other = { start, move: otherMove };
  return want === 0 ? [right, other] : [other, right];
}

/** D1: two pairs going up from the same note, one small (1–2) and one large (5–7): "Qual caminho foi menor?". */
export const D1: Family = {
  id: 'D1',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const smaller = evenly(state, 'D1', [true, false]);
    const small = pick(state.random, SMALL);
    const large = pick(state.random, LARGE);
    const heard = smaller ? sameStart(state, 'D1', small, large, want) : sameStart(state, 'D1', large, small, want);
    return listening(state, smaller ? 't7SmallerLeap' : 't7LargerLeap', heard, SOUND_OPTIONS, want);
  },
};

/** D2: one pair and two still drawings (a short and a long way up): "Qual desenho mostra o caminho deste som?". */
export const D2: Family = {
  id: 'D2',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const long = evenly(state, 'D2', [true, false]);
    const move = long ? pick(state.random, LARGE) : pick(state.random, SMALL);
    const start = between(state, STARTS_LOW, STARTS_HIGH);
    const drawing = (value: 'short' | 'long'): ListenOption => ({ kind: 'leap', value, direction: 'up' });
    const [right, other] = long ? [drawing('long'), drawing('short')] : [drawing('short'), drawing('long')];
    const options = want === 0 ? [right, other] : [other, right];
    return listening(state, 't7WhichLeap', [{ start, move }], options, want);
  },
};

// ---- T7.9 N1: the same start, a reference (L1–L3)

/** L1: a semitone and a tone from the same note: "Qual mudou menos de altura?". */
export const L1: Family = {
  id: 'L1',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const less = evenly(state, 'L1', [true, false]);
    const heard = less ? sameStart(state, 'L1', 1, 2, want) : sameStart(state, 'L1', 2, 1, want);
    return listening(state, less ? 't7LessChange' : 't7MoreChange', heard, SOUND_OPTIONS, want);
  },
};

/** L2 (and L5, L8): "Qual é o tom?" or "Qual é o semitom?" between a tone and a semitone. */
const whichSize = (id: string, pairs: (state: DrawState, rightSize: number, want: number) => Heard[]): Family => ({
  id,
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const tone = evenly(state, id, [true, false]);
    const heard = pairs(state, tone ? 2 : 1, want);
    return listening(state, tone ? 't7WhichTone' : 't7WhichSemitone', heard, SOUND_OPTIONS, want);
  },
});

export const L2 = whichSize('L2', (state, size, want) => sameStart(state, 'L2', size, 3 - size, want));

/**
 * L3 (and L6, L9): a reference, then two pairs; one has its size. `starts` gives the reference's
 * start and the two others'; `ways` their moves' signs.
 */
const sameSize = (id: string, draw: (state: DrawState) => { ref: Heard; right: Heard; other: Heard }): Family => ({
  id,
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const { ref, right, other } = draw(state);
    const heard = want === 0 ? [ref, right, other] : [ref, other, right];
    return listening(state, 't7SameSize', heard, SOUND_OPTIONS, want, true);
  },
});

/** L3: the two others share a start, not the reference's; all going up. */
export const L3 = sameSize('L3', (state) => {
  const size = evenly(state, 'L3', [1, 2]);
  const [r, s] = distinctStarts(state, 2, STARTS_LOW, STARTS_HIGH);
  return { ref: { start: r!, move: size }, right: { start: s!, move: size }, other: { start: s!, move: 3 - size } };
});

/** Starts different from each other (and never the same note twice in the question). */
function distinctStarts(state: DrawState, n: number, low: number, high: number): number[] {
  const starts: number[] = [];
  while (starts.length < n) {
    const s = between(state, low, high);
    if (starts.every((x) => Math.abs(x - s) >= 2)) starts.push(s);
  }
  return starts;
}

// ---- T7.9 N2: going up, from different notes (L4–L6)

/** L4 (and L7): one pair, "Semitom ou tom?". `ways` the directions allowed. */
const toneOrSemitone = (id: string, both: boolean): Family => ({
  id,
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const size = want === 0 ? 1 : 2;
    const down = both && evenly(state, `${id}:way:${size}`, [true, false]);
    const heard = pickNew(
      state,
      Array.from({ length: 8 }, () => pairIn(state, size, down, both)),
      heardKey,
    );
    return listening(state, 't7ToneOrSemitone', [heard], SIZE_OPTIONS, want);
  },
});

/** A pair of a size and way inside the range of its level. */
function pairIn(state: DrawState, size: number, down: boolean, wide: boolean): Heard {
  const move = down ? -size : size;
  if (!wide) return { start: between(state, STARTS_LOW, STARTS_HIGH), move };
  for (;;) {
    const start = between(state, N3_LOW, N3_HIGH);
    if (start + move >= N3_FLOOR && start + move <= N3_CEILING) return { start, move };
  }
}

export const L4 = toneOrSemitone('L4', false);

/** L5: a tone and a semitone going up from different notes. */
export const L5 = whichSize('L5', (state, size, want) => {
  const [a, b] = distinctStarts(state, 2, STARTS_LOW, STARTS_HIGH);
  const right = { start: a!, move: size };
  const other = { start: b!, move: 3 - size };
  return want === 0 ? [right, other] : [other, right];
});

/** L6: a reference and two pairs going up, three different starts; the same size, not the same last note. */
export const L6 = sameSize('L6', (state) => {
  for (;;) {
    const size = evenly(state, 'L6', [1, 2]);
    const [r, s, t] = distinctStarts(state, 3, STARTS_LOW, STARTS_HIGH);
    const ref = { start: r!, move: size };
    const right = { start: s!, move: size };
    const other = { start: t!, move: 3 - size };
    if (endsApart(ref, right, other)) return { ref, right, other };
  }
});

/** No pair ends on the note the reference ends on: the last note never tells the size. */
const endsApart = (ref: Heard, ...others: Heard[]) =>
  others.every((o) => o.start + o.move !== ref.start + ref.move && o.start !== ref.start);

// ---- T7.9 N3: both ways, wider (L7–L9)

export const L7 = toneOrSemitone('L7', true);

/** L8: a tone and a semitone from different notes, each up or down (the way never goes with the size). */
export const L8 = whichSize('L8', (state, size, want) => {
  const [rightDown, otherDown] = evenly(state, 'L8:ways', [
    [false, true],
    [true, false],
    [true, true],
    [false, false],
  ] as const);
  for (;;) {
    const right = pairIn(state, size, rightDown, true);
    const other = pairIn(state, 3 - size, otherDown, true);
    if (Math.abs(right.start - other.start) >= 2) return want === 0 ? [right, other] : [other, right];
  }
});

/** L9: a reference and two pairs, each up or down: the same size whatever the way. */
export const L9 = sameSize('L9', (state) => {
  for (;;) {
    const size = evenly(state, 'L9', [1, 2]);
    const [refDown, rightDown] = evenly(state, 'L9:ways', [
      [false, true],
      [true, false],
      [false, false],
      [true, true],
    ] as const);
    const ref = pairIn(state, size, refDown, true);
    const right = pairIn(state, size, rightDown, true);
    const other = pairIn(state, 3 - size, state.random() < 0.5, true);
    const starts = [ref.start, right.start, other.start];
    if (new Set(starts).size === 3 && endsApart(ref, right, other)) return { ref, right, other };
  }
});

/** The pairs a question plays, as (start, move): for the tests and the feedback. */
export const heardOf = (q: ListenQuestion): Heard[] =>
  q.sounds.map((s) => {
    const [a, b] = s.events;
    return { start: midiOfPitchName(a!.pitch!), move: midiOfPitchName(b!.pitch!) - midiOfPitchName(a!.pitch!) };
  });
