/**
 * The question types of each part and level of Ouça e responda: stage T1 (sheet
 * `docs/trilha/T1-o-som/FICHA.md`) and T2.7 (sheet `docs/trilha/T2-notas-no-teclado/FICHA.md`).
 *
 * Rules from the sheets:
 * - one property changes per question; the others stay (same instrument, length and force);
 * - notes only from Sol3 to Dó6 (a phone speaker loses lower notes);
 * - Som 1 and Som 2 swap places at random.
 */
import { type Letter, diatonicShift, midiOf, pitchedNote } from '@clube/theory';
import { type DrawState, type QuestionType, half } from '../drawing';
import { type Random, pick, randomInt, shuffle } from '../random';
import {
  type ArrowWay,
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
type ListenDrawer = (state: DrawState) => ListenQuestion;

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

/** Builds a question. Options keep their order unless `shuffled`. */
function question(
  state: DrawState,
  prompt: ListenPrompt,
  sounds: readonly Sound[],
  options: readonly ListenOption[],
  right: ListenOption,
  extra: Partial<Pick<ListenQuestion, 'startLetter' | 'melodyKeys' | 'instrument'>> = {},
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

const arrow = (value: ArrowWay): ListenOption => ({ kind: 'arrow', value });

/** "Som 1", "Som 2" (and "Som 3") as answers; the right one is at `right`. */
function whichSound(
  state: DrawState,
  prompt: ListenPrompt,
  sounds: readonly Sound[],
  right: number,
  instrument?: Instrument,
): ListenQuestion {
  const options = SOUND_ANSWERS.slice(0, sounds.length).map(text);
  return question(state, prompt, sounds, options, options[right]!, instrument ? { instrument } : {});
}
/** Two sounds in either order, the one asked for first in half of them. */
function oneOfTwo(state: DrawState, prompt: ListenPrompt, wanted: Sound, other: Sound, instrument?: Instrument) {
  const first = half(state, 'wantedFirst');
  return whichSound(state, prompt, first ? [wanted, other] : [other, wanted], first ? 0 : 1, instrument);
}
/** Two sounds and words about the second one; `less` and `more` say which word fits each order. */
function aboutSecond(
  state: DrawState,
  prompt: ListenPrompt,
  less: { sound: Sound; word: TextAnswer },
  more: { sound: Sound; word: TextAnswer },
  order: readonly TextAnswer[] = [less.word, more.word],
) {
  const secondIsMore = half(state, 'secondIsMore');
  const sounds = secondIsMore ? [less.sound, more.sound] : [more.sound, less.sound];
  return question(state, prompt, sounds, order.map(text), text(secondIsMore ? more.word : less.word));
}
const types = (...draws: ListenDrawer[]): readonly QuestionType[] => draws.map((draw) => ({ draw }));
/** A white key of the middle octave. */
const middleNote = (state: DrawState) => pick(state.random, whitesBetween(60, 72));

/** Two notes `gap` semitones apart (low, high), inside Sol3–Dó6. */
function pair(random: Random, minGap: number, maxGap: number): [number, number] {
  const gap = minGap + randomInt(random, maxGap - minGap + 1);
  const low = LOWEST + randomInt(random, HIGHEST - gap - LOWEST + 1);
  return [low, low + gap];
}

// ---- T1.1 Som ou barulho

const ALL_NOISES: readonly Noise[] = ['claps', 'guiro', 'shaker', 'ocean', 'ratchet', 'snare', 'bassdrum'];

/** A note of the piano, or of the xylophone (percussion with a pitch). */
const musicalSound = (state: DrawState): Sound =>
  state.random() < 0.5
    ? single(middleNote(state), 1.2)
    : single(pick(state.random, whitesBetween(72, 84)), 1.2, 0.8, 'xylophone');
const noiseSound = (state: DrawState): Sound => ({
  events: [{ at: 0, duration: 1.4, gain: 0.8, noise: pick(state.random, ALL_NOISES) }],
});

const T11: readonly QuestionType[] = [
  {
    yesNo: true,
    draw: (state) => {
      const musical = half(state, 'musical');
      const sound = musical ? musicalSound(state) : noiseSound(state);
      return question(state, 'singable', [sound], [text('yes'), text('no')], text(musical ? 'yes' : 'no'));
    },
  },
  ...types(
    (state) => oneOfTwo(state, 'whichNoise', noiseSound(state), musicalSound(state)),
    (state) => oneOfTwo(state, 'whichMusical', musicalSound(state), noiseSound(state)),
    (state) => {
      const noise = noiseSound(state);
      const sounds = shuffle(state.random, [noise, musicalSound(state), musicalSound(state)]);
      return whichSound(state, 'onlyNoise', sounds, sounds.indexOf(noise));
    },
  ),
];

// ---- T1.2 Grave e agudo

/** Gaps in semitons of levels 1 to 4 (T1.2 and T1.3 use the same). */
const GAPS: readonly [number, number][] = [
  [12, 14],
  [7, 9],
  [3, 4],
  [2, 2],
];

function lowOrHigh(level: number): readonly QuestionType[] {
  const [minGap, maxGap] = GAPS[level - 1]!;
  const two = (state: DrawState) => {
    const [low, high] = pair(state.random, minGap, maxGap);
    return { low: single(low), high: single(high) };
  };
  return types(
    (state) => {
      const { low, high } = two(state);
      return oneOfTwo(state, 'lower', low, high);
    },
    (state) => {
      const { low, high } = two(state);
      return oneOfTwo(state, 'higher', high, low);
    },
    (state) => {
      const { low, high } = two(state);
      const less = { sound: low, word: 'secondLower' } as const;
      return aboutSecond(state, 'secondPitch', less, { sound: high, word: 'secondHigher' });
    },
  );
}

/** Three notes at least 3 semitones apart: the lowest (0), the one in the middle or the highest (2). */
const ofThree =
  (prompt: 'lowest' | 'middleOne' | 'highest', place: 0 | 1 | 2): ListenDrawer =>
  (state) => {
    const notes: number[] = [];
    while (notes.length < 3) {
      const m = LOWEST + randomInt(state.random, HIGHEST - LOWEST + 1);
      if (notes.every((n) => Math.abs(n - m) >= 3)) notes.push(m);
    }
    const wanted = [...notes].sort((a, b) => a - b)[place]!;
    return whichSound(
      state,
      prompt,
      notes.map((m) => single(m)),
      notes.indexOf(wanted),
    );
  };

/** Grave = Sol3–Si3; médio = Dó4–Si4; agudo = Dó5–Dó6. */
export const REGIONS: Readonly<Record<'low' | 'middle' | 'high', readonly [number, number]>> = {
  low: [55, 59],
  middle: [60, 71],
  high: [72, 84],
};
const REGION_NAMES = ['low', 'middle', 'high'] as const;
const inRegion = (state: DrawState, name: (typeof REGION_NAMES)[number]) => {
  const [low, high] = REGIONS[name];
  return single(low + randomInt(state.random, high - low + 1));
};
const region: ListenDrawer = (state) => {
  const name = pick(state.random, REGION_NAMES);
  return question(state, 'region', [inRegion(state, name)], REGION_NAMES.map(text), text(name));
};
const whichMiddle: ListenDrawer = (state) => {
  const names = shuffle(state.random, REGION_NAMES);
  const sounds = names.map((name) => inRegion(state, name));
  return whichSound(state, 'whichMiddle', sounds, names.indexOf('middle'));
};

// ---- T1.3 Subiu ou desceu

/** Notes played one after the other in one sound. */
const melody = (notes: readonly number[], length = 0.6, instrument: Instrument = 'piano'): Sound => ({
  events: notes.map((m, i) => note(m, i * length, length * 0.95, 0.8, instrument)),
});

/**
 * Two notes one after the other, answered with words, with arrows, or with a line that goes up
 * and one that goes down. With `withSame`, a third of the words and arrows is "ficou igual".
 */
function upOrDown(gapLevel: 1 | 3, withSame: boolean): readonly QuestionType[] {
  const [minGap, maxGap] = GAPS[gapLevel - 1]!;
  const twoNotes = (state: DrawState, way: 'up' | 'down' | 'same') => {
    const [low, high] = pair(state.random, minGap, maxGap);
    return melody(way === 'same' ? [high, high] : way === 'up' ? [low, high] : [high, low], 0.8);
  };
  const upOrDownWay = (state: DrawState) => (half(state, 'up') ? 'up' : 'down');
  const ways = withSame ? (['up', 'down', 'same'] as const) : (['up', 'down'] as const);
  const answeredWith =
    (option: (way: 'up' | 'down' | 'same') => ListenOption): ListenDrawer =>
    (state) => {
      const way = withSame && state.random() < 1 / 3 ? 'same' : upOrDownWay(state);
      return question(state, 'direction', [twoNotes(state, way)], ways.map(option), option(way));
    };
  const line = (way: 'up' | 'down'): ListenOption => ({ kind: 'contour', value: way === 'up' ? [0, 1] : [1, 0] });
  const drawing: ListenDrawer = (state) => {
    const way = upOrDownWay(state);
    const lines = half(state, 'lineUpFirst') ? [line('up'), line('down')] : [line('down'), line('up')];
    return question(state, 'contour', [twoNotes(state, way)], lines, line(way));
  };
  return types(answeredWith(text), answeredWith(arrow), drawing);
}

/** Shapes of the line drawings, as note heights from 0. */
const SHAPES: Readonly<Record<3 | 4, Readonly<Record<'up' | 'down' | 'upDown', readonly number[]>>>> = {
  3: { up: [0, 1, 2], down: [2, 1, 0], upDown: [0, 2, 1] },
  4: { up: [0, 1, 2, 3], down: [3, 2, 1, 0], upDown: [0, 2, 3, 1] },
};
/** A path of 3 or 4 notes, 3 to 5 semitones apart. */
function drawPath(state: DrawState) {
  const count = state.random() < 0.5 ? 3 : 4;
  const shapes = SHAPES[count];
  const names = Object.keys(shapes) as ('up' | 'down' | 'upDown')[];
  const name = pick(state.random, names);
  const step = 3 + randomInt(state.random, 3);
  const span = step * (count - 1);
  const base = LOWEST + randomInt(state.random, HIGHEST - span - LOWEST + 1);
  const sound = melody(
    shapes[name].map((h) => base + h * step),
    0.6,
  );
  return { shapes, names, name, sound };
}
const contour: ListenDrawer = (state) => {
  const { shapes, names, name, sound } = drawPath(state);
  const optionCount = state.random() < 0.5 ? 2 : 3;
  const others = shuffle(
    state.random,
    names.filter((n) => n !== name),
  ).slice(0, optionCount - 1);
  const drawing = (n: typeof name): ListenOption => ({ kind: 'contour', value: shapes[n] });
  const options = shuffle(state.random, [name, ...others]).map(drawing);
  return question(state, 'contour', [sound], options, drawing(name));
};
const path: ListenDrawer = (state) => {
  const { names, name, sound } = drawPath(state);
  return question(state, 'path', [sound], names.map(text), text(name));
};

// ---- T1.4 Curto e longo

const LENGTHS: readonly [number, number][] = [
  [0.5, 2],
  [0.6, 1.8],
  [0.75, 1.5],
];
function shortOrLong(level: 1 | 2 | 3): readonly QuestionType[] {
  const two = (state: DrawState) => {
    const midi = middleNote(state);
    const [short, long] = LENGTHS[level - 1]!;
    return { short: single(midi, short), long: single(midi, long) };
  };
  return types(
    (state) => {
      const { short, long } = two(state);
      return oneOfTwo(state, 'shorter', short, long);
    },
    (state) => {
      const { short, long } = two(state);
      return oneOfTwo(state, 'longer', long, short);
    },
    (state) => {
      const { short, long } = two(state);
      const less = { sound: short, word: 'lastsLess' } as const;
      return aboutSecond(state, 'secondLength', less, { sound: long, word: 'lastsMore' });
    },
  );
}
/** Three lengths: "Qual é o mais curto?" (0.5 s) or "o mais longo?" (2 s). */
const ofThreeLengths =
  (prompt: 'shortest' | 'longest'): ListenDrawer =>
  (state) => {
    const midi = middleNote(state);
    const lengths = shuffle(state.random, [0.5, 1, 2]);
    return whichSound(
      state,
      prompt,
      lengths.map((d) => single(midi, d)),
      lengths.indexOf(prompt === 'shortest' ? 0.5 : 2),
    );
  };

// ---- T1.5 Forte e fraco

/** Forces of levels 1 and 2: very soft/very loud, then soft/loud (volume only). */
const FORCES: readonly [number, number][] = [
  [0.12, 1],
  [0.3, 0.75],
];
function loudOrSoft(level: 1 | 2): readonly QuestionType[] {
  const two = (state: DrawState) => {
    const midi = middleNote(state);
    const [soft, loud] = FORCES[level - 1]!;
    return { soft: single(midi, 1.2, soft), loud: single(midi, 1.2, loud) };
  };
  return types(
    (state) => {
      const { soft, loud } = two(state);
      return oneOfTwo(state, 'louder', loud, soft);
    },
    (state) => {
      const { soft, loud } = two(state);
      return oneOfTwo(state, 'softer', soft, loud);
    },
    (state) => {
      const { soft, loud } = two(state);
      const less = { sound: soft, word: 'softer' } as const;
      return aboutSecond(state, 'secondForce', less, { sound: loud, word: 'louder' }, ['louder', 'softer']);
    },
  );
}

/** A piano note repeated 6 times in 2 s, getting louder or softer (a piano note cannot swell). */
const swell = (midi: number, up: boolean): Sound => ({
  events: Array.from({ length: 6 }, (_, i) => {
    const t = i / 5;
    return note(midi, i * (2 / 6), 0.3, 0.12 + 0.88 * (up ? t : 1 - t));
  }),
});
const dynamicsChange: ListenDrawer = (state) => {
  const up = half(state, 'swellUp');
  const options = [text('louder'), text('softer')];
  return question(state, 'dynamicsChange', [swell(middleNote(state), up)], options, text(up ? 'louder' : 'softer'));
};
const whichSwell =
  (prompt: 'whichGrew' | 'whichFaded'): ListenDrawer =>
  (state) => {
    const midi = middleNote(state);
    const up = prompt === 'whichGrew';
    return oneOfTwo(state, prompt, swell(midi, up), swell(midi, !up));
  };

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

function instruments(level: number): readonly QuestionType[] {
  const pool = INSTRUMENT_POOLS[level - 1]!;
  const others = (state: DrawState, instrument: Instrument) =>
    shuffle(
      state.random,
      pool.filter((i) => i !== instrument),
    );
  const figure = (value: Instrument): ListenOption => ({ kind: 'instrument', value });
  return [
    {
      draw: (state) => {
        const instrument = pick(state.random, pool);
        const shown = [instrument, ...others(state, instrument).slice(0, 3)];
        const sound = tuneOn(pick(state.random, TUNES), instrument);
        const options = shuffle(state.random, shown).map(figure);
        return question(state, 'instrument', [sound], options, figure(instrument));
      },
    },
    {
      // the same tune on two instruments
      draw: (state) => {
        const instrument = pick(state.random, pool);
        const tune = pick(state.random, TUNES);
        const other = tuneOn(tune, others(state, instrument)[0]!);
        return oneOfTwo(state, 'whichInstrument', tuneOn(tune, instrument), other, instrument);
      },
    },
    {
      yesNo: true,
      draw: (state) => {
        const same = half(state, 'sameInstrument');
        const first = pick(state.random, pool);
        const second = same ? first : others(state, first)[0]!;
        // two tunes, so that "the same" is about the instrument
        const [a, b] = shuffle(state.random, TUNES);
        const sounds = [tuneOn(a!, first), tuneOn(b!, second)];
        const options = [text('isSame'), text('isOther')];
        return question(state, 'sameInstrument', sounds, options, text(same ? 'isSame' : 'isOther'));
      },
    },
  ];
}

// ---- T1.7 O que mudou?

const CHANGES: readonly TextAnswer[] = ['pitch', 'duration', 'dynamics', 'timbre'];
const whatChanged =
  (level: 1 | 2) =>
  (change: TextAnswer): ListenDrawer =>
  (state) => {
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
  };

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

/** "A melodia subiu ou desceu?", answered with words and with arrows. */
function melodyDirection(level: 1 | 2): readonly QuestionType[] {
  const directions: Direction[] = level === 1 ? ['up', 'down'] : ['up', 'down', 'upDown', 'downUp'];
  const answeredWith =
    (option: (direction: Direction) => ListenOption): ListenDrawer =>
    (state) => {
      const direction = pick(state.random, directions);
      const m = drawMelody(state, direction);
      const sounds = [melody(m.keys, 0.5)];
      const extra = { melodyKeys: m.keys };
      return question(state, 'melodyDirection', sounds, directions.map(option), option(direction), extra);
    };
  return types(answeredWith(text), answeredWith(arrow));
}

const ALL_DIRECTIONS: readonly Direction[] = ['up', 'down', 'upDown', 'downUp'];
/** Level 3: "Começa no Dó. Qual foi a melodia?" Options differ in direction, never only in pitch. */
const whichMelody =
  (direction: Direction): ListenDrawer =>
  (state) => {
    for (;;) {
      const m = drawMelody(state, direction);
      const start = m.notes[0]!;
      // the same start and length, other directions that stay on the keyboard
      const others = ALL_DIRECTIONS.filter((d) => d !== direction)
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
  };

/** The question types of each part of Ouça e responda (level 1 first). */
export const LISTEN_TYPES: Readonly<Record<string, readonly (readonly QuestionType[])[]>> = {
  'T1.1': [T11],
  'T1.2': [
    ...[1, 2, 3, 4].map(lowOrHigh),
    types(ofThree('lowest', 0), ofThree('middleOne', 1), ofThree('highest', 2)),
    types(region, whichMiddle),
  ],
  'T1.3': [upOrDown(1, false), upOrDown(3, false), upOrDown(3, true), types(contour, path)],
  'T1.4': [
    shortOrLong(1),
    shortOrLong(2),
    shortOrLong(3),
    types(ofThreeLengths('shortest'), ofThreeLengths('longest')),
  ],
  'T1.5': [loudOrSoft(1), loudOrSoft(2), types(dynamicsChange, whichSwell('whichGrew'), whichSwell('whichFaded'))],
  'T1.6': [1, 2, 3, 4].map(instruments),
  'T1.7': [types(...CHANGES.map(whatChanged(1))), types(...CHANGES.map(whatChanged(2)))],
  'T2.7': [melodyDirection(1), melodyDirection(2), types(...ALL_DIRECTIONS.map(whichMelody))],
};

/** Notes of `pitchName` back to MIDI, for tests. */
export function midiOfPitchName(name: string): number {
  const match = /^([A-G]#?)(-?\d)$/.exec(name)!;
  return (Number(match[2]) + 1) * 12 + NAMES.indexOf(match[1]!);
}
