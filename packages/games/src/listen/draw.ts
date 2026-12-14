/**
 * How each part and level of Ouça e responda draws a question: stage T1 (sheet
 * `docs/trilha/T1-o-som.md`) and T2.7 (sheet `docs/trilha/T2-notas-no-teclado.md`).
 *
 * Rules from the sheets:
 * - one property changes per question; the others stay (same instrument, length and force);
 * - notes only from Sol3 to Dó6 (a phone speaker loses lower notes);
 * - Som 1 and Som 2 swap places at random, and the same right answer never comes more than
 *   3 times in a row.
 */
import { type Letter, diatonicShift, midiOf, pitchedNote } from '@clube/theory';
import { type Random, pick, randomInt } from '../random';
import type { DrawState } from '../keyboard/t2';
import {
  type Instrument,
  type ListenOption,
  type ListenPrompt,
  type ListenQuestion,
  type Noise,
  type Sound,
  type TextAnswer,
  optionKey,
} from './questions';

/** Draws one listen question of a part at a level. */
export type ListenDrawer = (state: DrawState) => ListenQuestion;

/** Lowest and highest notes (MIDI): Sol3 and Dó6. */
export const LOWEST = 55;
export const HIGHEST = 84;

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** Name for the sampler, only to play it (never shown). */
export const pitchName = (midi: number) => `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;

const WHITE = new Set([0, 2, 4, 5, 7, 9, 11]);
const whitesBetween = (low: number, high: number) =>
  Array.from({ length: high - low + 1 }, (_, i) => low + i).filter((m) => WHITE.has(m % 12));

/** A note of the given length and force on an instrument. */
const note = (midi: number, at = 0, duration = 1, gain = 0.8, instrument: Instrument = 'piano') => ({
  at,
  duration,
  gain,
  pitch: pitchName(midi),
  instrument,
});
const single = (midi: number, duration = 1, gain = 0.8, instrument: Instrument = 'piano'): Sound => ({
  events: [note(midi, 0, duration, gain, instrument)],
});

const text = (value: TextAnswer): ListenOption => ({ kind: 'text', value });
const SOUND_ANSWERS: readonly TextAnswer[] = ['sound1', 'sound2', 'sound3'];

function shuffle<T>(random: Random, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(random, i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Builds a question. Options keep their order unless `shuffled`. */
function question(
  state: DrawState,
  prompt: ListenPrompt,
  sounds: readonly Sound[],
  options: readonly ListenOption[],
  right: ListenOption,
  extra: Partial<Pick<ListenQuestion, 'startLetter' | 'melodyKeys'>> = {},
): ListenQuestion {
  return {
    kind: 'listen',
    index: state.index,
    prompt,
    sounds,
    options,
    correctIndex: options.findIndex((o) => optionKey(o) === optionKey(right)),
    ...extra,
  };
}

/**
 * Draws again (up to 20 times) while the right answer would come a 4th time in a row, then
 * keeps it in `state.recent`.
 */
function varied(draw: ListenDrawer): ListenDrawer {
  return (state) => {
    const last = state.recent.slice(-3);
    let q = draw(state);
    for (let tries = 0; tries < 20; tries++) {
      const key = optionKey(q.options[q.correctIndex]!);
      if (!(last.length === 3 && last.every((k) => k === key))) break;
      q = draw(state);
    }
    state.recent.push(optionKey(q.options[q.correctIndex]!));
    return q;
  };
}

/** Two notes `gap` semitones apart (low, high), inside Sol3–Dó6. */
function pair(random: Random, minGap: number, maxGap: number): [number, number] {
  const gap = minGap + randomInt(random, maxGap - minGap + 1);
  const low = LOWEST + randomInt(random, HIGHEST - gap - LOWEST + 1);
  return [low, low + gap];
}

// ---- T1.1 Som ou barulho

const NOISES_1: readonly Noise[] = ['claps', 'guiro', 'shaker', 'ocean', 'ratchet'];
const DRUMS: readonly Noise[] = ['snare', 'bassdrum'];

function singable(level: 1 | 2): ListenDrawer {
  return varied((state) => {
    const musical = state.random() < 0.5;
    let sound: Sound;
    if (level === 1) {
      sound = musical
        ? single(pick(state.random, whitesBetween(60, 72)), 1.2)
        : { events: [{ at: 0, duration: 1.4, gain: 0.8, noise: pick(state.random, NOISES_1) }] };
    } else {
      // percussion with a pitch (xylophone) or without (drum)
      sound = musical
        ? single(pick(state.random, whitesBetween(72, 84)), 1.2, 0.8, 'xylophone')
        : { events: [{ at: 0, duration: 1.2, gain: 0.8, noise: pick(state.random, DRUMS) }] };
    }
    const options = [text('yes'), text('no')];
    return question(state, 'singable', [sound], options, text(musical ? 'yes' : 'no'));
  });
}

// ---- T1.2 Grave e agudo

/** Gaps in semitons of levels 1 to 4 (T1.2 and T1.3 use the same). */
const GAPS: readonly [number, number][] = [
  [12, 14],
  [7, 9],
  [3, 4],
  [2, 2],
];

function higherOrLower(level: number): ListenDrawer {
  return varied((state) => {
    const [minGap, maxGap] = GAPS[level - 1]!;
    const [low, high] = pair(state.random, minGap, maxGap);
    const order = state.random() < 0.5 ? [low, high] : [high, low];
    const prompt: ListenPrompt = state.random() < 0.5 ? 'higher' : 'lower';
    const wanted = prompt === 'higher' ? high : low;
    const options = [text('sound1'), text('sound2')];
    return question(
      state,
      prompt,
      order.map((m) => single(m)),
      options,
      options[order.indexOf(wanted)]!,
    );
  });
}

/** Three notes at least 3 semitones apart: "Qual é o mais agudo?" */
const highest: ListenDrawer = varied((state) => {
  const notes: number[] = [];
  while (notes.length < 3) {
    const m = LOWEST + randomInt(state.random, HIGHEST - LOWEST + 1);
    if (notes.every((n) => Math.abs(n - m) >= 3)) notes.push(m);
  }
  const top = Math.max(...notes);
  const options = SOUND_ANSWERS.map(text);
  return question(
    state,
    'highest',
    notes.map((m) => single(m)),
    options,
    options[notes.indexOf(top)]!,
  );
});

/** Grave = Sol3–Si3; médio = Dó4–Si4; agudo = Dó5–Dó6. */
export const REGIONS: Readonly<Record<'low' | 'middle' | 'high', readonly [number, number]>> = {
  low: [55, 59],
  middle: [60, 71],
  high: [72, 84],
};
const region: ListenDrawer = varied((state) => {
  const name = pick(state.random, ['low', 'middle', 'high'] as const);
  const [low, high] = REGIONS[name];
  const midi = low + randomInt(state.random, high - low + 1);
  return question(state, 'region', [single(midi)], [text('low'), text('middle'), text('high')], text(name));
});

// ---- T1.3 Subiu ou desceu

/** Notes played one after the other in one sound. */
const melody = (notes: readonly number[], length = 0.6, instrument: Instrument = 'piano'): Sound => ({
  events: notes.map((m, i) => note(m, i * length, length * 0.95, 0.8, instrument)),
});

function upOrDown(gapLevel: 1 | 3, withSame: boolean): ListenDrawer {
  return varied((state) => {
    const options = withSame ? [text('up'), text('down'), text('same')] : [text('up'), text('down')];
    // "ficou igual" in a third of the questions
    const same = withSame && state.random() < 1 / 3;
    const [minGap, maxGap] = GAPS[gapLevel - 1]!;
    const [low, high] = pair(state.random, minGap, maxGap);
    if (same) {
      const m = low + randomInt(state.random, high - low + 1);
      return question(state, 'direction', [melody([m, m], 0.8)], options, text('same'));
    }
    const up = state.random() < 0.5;
    return question(
      state,
      'direction',
      [melody(up ? [low, high] : [high, low], 0.8)],
      options,
      text(up ? 'up' : 'down'),
    );
  });
}

/** Shapes of the line drawings, as note heights from 0. */
const SHAPES: Readonly<Record<3 | 4, Readonly<Record<'up' | 'down' | 'upDown', readonly number[]>>>> = {
  3: { up: [0, 1, 2], down: [2, 1, 0], upDown: [0, 2, 1] },
  4: { up: [0, 1, 2, 3], down: [3, 2, 1, 0], upDown: [0, 2, 3, 1] },
};
const contour: ListenDrawer = varied((state) => {
  const count = state.random() < 0.5 ? 3 : 4;
  const shapes = SHAPES[count];
  const names = Object.keys(shapes) as ('up' | 'down' | 'upDown')[];
  const name = pick(state.random, names);
  const heights = shapes[name];
  // heights 3 to 5 semitons apart, inside the range
  const step = 3 + randomInt(state.random, 3);
  const span = step * (count - 1);
  const base = LOWEST + randomInt(state.random, HIGHEST - span - LOWEST + 1);
  const notes = heights.map((h) => base + h * step);
  const optionCount = state.random() < 0.5 ? 2 : 3;
  const others = shuffle(
    state.random,
    names.filter((n) => n !== name),
  ).slice(0, optionCount - 1);
  const options = shuffle(state.random, [name, ...others]).map((n): ListenOption => ({
    kind: 'contour',
    value: shapes[n],
  }));
  return question(state, 'contour', [melody(notes, 0.6)], options, { kind: 'contour', value: heights });
});

// ---- T1.4 Curto e longo

const LENGTHS: readonly [number, number][] = [
  [0.5, 2],
  [0.6, 1.8],
  [0.75, 1.5],
];
function longer(level: number): ListenDrawer {
  return varied((state) => {
    const midi = pick(state.random, whitesBetween(60, 72));
    if (level === 4) {
      const lengths = shuffle(state.random, [0.5, 1, 2]);
      const options = SOUND_ANSWERS.map(text);
      return question(
        state,
        'longest',
        lengths.map((d) => single(midi, d)),
        options,
        options[lengths.indexOf(2)]!,
      );
    }
    const [short, long] = LENGTHS[level - 1]!;
    const order = state.random() < 0.5 ? [short, long] : [long, short];
    const options = [text('sound1'), text('sound2')];
    return question(
      state,
      'longer',
      order.map((d) => single(midi, d)),
      options,
      options[order.indexOf(long)]!,
    );
  });
}

// ---- T1.5 Forte e fraco

/** Forces of levels 1 and 2: very soft/very loud, then soft/loud (volume only). */
const FORCES: readonly [number, number][] = [
  [0.12, 1],
  [0.3, 0.75],
];
function louder(level: 1 | 2): ListenDrawer {
  return varied((state) => {
    const midi = pick(state.random, whitesBetween(60, 72));
    const [soft, loud] = FORCES[level - 1]!;
    const order = state.random() < 0.5 ? [soft, loud] : [loud, soft];
    const options = [text('sound1'), text('sound2')];
    return question(
      state,
      'louder',
      order.map((g) => single(midi, 1.2, g)),
      options,
      options[order.indexOf(loud)]!,
    );
  });
}

/** A piano note repeated 6 times in 2 s, getting louder or softer (a piano note cannot swell). */
const dynamicsChange: ListenDrawer = varied((state) => {
  const midi = pick(state.random, whitesBetween(60, 72));
  const up = state.random() < 0.5;
  const events = Array.from({ length: 6 }, (_, i) => {
    const t = i / 5;
    return note(midi, i * (2 / 6), 0.3, 0.12 + 0.88 * (up ? t : 1 - t));
  });
  return question(
    state,
    'dynamicsChange',
    [{ events }],
    [text('louder'), text('softer')],
    text(up ? 'louder' : 'softer'),
  );
});

// ---- T1.6 Que instrumento é?

/** Short melodies of 3 to 5 notes, from Mi4 to Si4. The voice sings them an octave lower. */
const TUNES: readonly (readonly number[])[] = [
  [64, 67, 69],
  [67, 69, 71, 69],
  [69, 67, 65, 64],
  [64, 65, 67, 69, 67],
  [71, 69, 67],
  [67, 64, 67, 69],
];
const INSTRUMENT_POOLS: readonly (readonly Instrument[])[] = [
  ['piano', 'flute'],
  ['piano', 'flute', 'guitar'],
  ['piano', 'flute', 'guitar', 'violin'],
  ['piano', 'flute', 'guitar', 'violin', 'voice'],
];
/** A tune on an instrument; the (male) voice sings it an octave lower, inside its range. */
export const tuneOn = (tune: readonly number[], instrument: Instrument): Sound =>
  melody(
    tune.map((m) => (instrument === 'voice' ? m - 12 : m)),
    0.55,
    instrument,
  );

function whichInstrument(level: number): ListenDrawer {
  return varied((state) => {
    const pool = INSTRUMENT_POOLS[level - 1]!;
    const instrument = pick(state.random, pool);
    const others = shuffle(
      state.random,
      pool.filter((i) => i !== instrument),
    ).slice(0, 3);
    const options = shuffle(state.random, [instrument, ...others]).map((value): ListenOption => ({
      kind: 'instrument',
      value,
    }));
    return question(state, 'instrument', [tuneOn(pick(state.random, TUNES), instrument)], options, {
      kind: 'instrument',
      value: instrument,
    });
  });
}

// ---- T1.7 O que mudou?

const CHANGES: readonly TextAnswer[] = ['pitch', 'duration', 'dynamics', 'timbre'];
function whatChanged(level: 1 | 2): ListenDrawer {
  return varied((state) => {
    const change = pick(state.random, CHANGES);
    const midi = pick(state.random, whitesBetween(64, 71));
    let a: Sound = single(midi);
    let b: Sound = single(midi);
    if (change === 'pitch') {
      const [minGap, maxGap] = GAPS[level === 1 ? 0 : 1]!;
      const gap = minGap + randomInt(state.random, maxGap - minGap + 1);
      const other = midi - gap >= LOWEST ? midi - gap : midi + gap;
      b = single(other);
    } else if (change === 'duration') {
      const [short, long] = LENGTHS[level - 1]!;
      a = single(midi, short);
      b = single(midi, long);
    } else if (change === 'dynamics') {
      const [soft, loud] = FORCES[level - 1]!;
      a = single(midi, 1, soft);
      b = single(midi, 1, loud);
    } else {
      const pool: readonly Instrument[] = level === 1 ? ['flute'] : ['flute', 'guitar', 'violin'];
      b = single(midi, 1, 0.8, pick(state.random, pool));
    }
    const sounds = state.random() < 0.5 ? [a, b] : [b, a];
    return question(state, 'whatChanged', sounds, CHANGES.map(text), text(change));
  });
}

// ---- T2.7 A melodia subiu ou desceu?

type Direction = 'up' | 'down' | 'upDown' | 'downUp';
/** Steps of a melody of `count` notes going this way (one white key at a time). */
function steps(direction: Direction, count: number, turn: number): number[] {
  return Array.from({ length: count - 1 }, (_, i) => {
    if (direction === 'up') return 1;
    if (direction === 'down') return -1;
    const first = direction === 'upDown' ? 1 : -1;
    return i < turn ? first : -first;
  });
}
/** White-key melody from a start: letters and keys. Stays from Dó4 to Dó5 (one keyboard). */
function whiteMelody(start: { letter: Letter; octave: number }, moves: readonly number[]) {
  let at = pitchedNote(start.letter, start.octave);
  const notes = [at];
  for (const move of moves) {
    at = diatonicShift(at, move);
    notes.push(at);
  }
  return notes;
}
function inOneOctave(keys: readonly number[]) {
  return keys.every((k) => k >= 60 && k <= 72);
}

/** Draws a melody of 3 to 5 notes in a direction, inside Dó4–Dó5. */
function drawMelody(state: DrawState, direction: Direction) {
  for (;;) {
    const count = 3 + randomInt(state.random, 3);
    const turn = 1 + randomInt(state.random, count - 2);
    const moves = steps(direction, count, turn);
    const start = pick(state.random, whitesBetween(60, 72));
    const notes = whiteMelody({ letter: pitchedNoteLetter(start), octave: Math.floor(start / 12) - 1 }, moves);
    const keys = notes.map(midiOf);
    if (inOneOctave(keys)) return { notes, keys, moves, turn, count };
  }
}
const LETTER_OF: Readonly<Record<number, Letter>> = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' };
const pitchedNoteLetter = (midi: number) => LETTER_OF[midi % 12]!;

function melodyDirection(level: 1 | 2): ListenDrawer {
  return varied((state) => {
    const directions: Direction[] = level === 1 ? ['up', 'down'] : ['up', 'down', 'upDown', 'downUp'];
    const direction = pick(state.random, directions);
    const m = drawMelody(state, direction);
    return question(state, 'melodyDirection', [melody(m.keys, 0.5)], directions.map(text), text(direction), {
      melodyKeys: m.keys,
    });
  });
}

/** Level 3: "Começa no Dó. Qual foi a melodia?" Options differ in direction, never only in pitch. */
const whichMelody: ListenDrawer = varied((state) => {
  for (;;) {
    const direction = pick(state.random, ['up', 'down', 'upDown', 'downUp'] as const);
    const m = drawMelody(state, direction);
    const start = m.notes[0]!;
    // the same start and length, other directions that stay on the keyboard
    const others = (['up', 'down', 'upDown', 'downUp'] as const)
      .filter((d) => d !== direction)
      .map((d) => whiteMelody({ letter: start.note.letter, octave: start.octave }, steps(d, m.count, m.turn)))
      .filter((notes) => inOneOctave(notes.map(midiOf)));
    if (others.length === 0) continue;
    const count = Math.min(others.length, state.random() < 0.5 ? 1 : 2);
    const chosen = shuffle(state.random, others).slice(0, count);
    const asOption = (notes: readonly { note: { letter: Letter } }[]): ListenOption => ({
      kind: 'names',
      value: notes.map((n) => n.note.letter),
    });
    const options = shuffle(state.random, [m.notes, ...chosen]).map(asOption);
    return question(state, 'whichMelody', [melody(m.keys, 0.5)], options, asOption(m.notes), {
      startLetter: start.note.letter,
      melodyKeys: m.keys,
    });
  }
});

/** Each part and level of Ouça e responda. */
export const LISTEN_DRAWERS: Readonly<Record<string, readonly ListenDrawer[]>> = {
  'T1.1': [singable(1), singable(2)],
  'T1.2': [1, 2, 3, 4].map(higherOrLower).concat([highest, region]),
  'T1.3': [upOrDown(1, false), upOrDown(3, false), upOrDown(3, true), contour],
  'T1.4': [1, 2, 3, 4].map(longer),
  'T1.5': [louder(1), louder(2), dynamicsChange],
  'T1.6': [1, 2, 3, 4].map(whichInstrument),
  'T1.7': [whatChanged(1), whatChanged(2)],
  'T2.7': [melodyDirection(1), melodyDirection(2), whichMelody],
};

/** Notes of `pitchName` back to MIDI, for tests. */
export function midiOfPitchName(name: string): number {
  const match = /^([A-G]#?)(-?\d)$/.exec(name)!;
  return (Number(match[2]) + 1) * 12 + NAMES.indexOf(match[1]!);
}
