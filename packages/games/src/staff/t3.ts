/**
 * Stage T3 · Pauta e clave de sol (sheet `docs/trilha/T3-pauta-e-clave-de-sol/FICHA.md`): the
 * question types of each part and level.
 *
 * Rules from the sheet:
 * - lines and spaces are always counted from the bottom;
 * - every note stays from Dó4 (the only extra line) to Sol5;
 * - line and space, higher and lower, yes and no come in even halves, and the right answer
 *   changes place.
 */
import {
  type Clef,
  type Letter,
  type PitchedNote,
  type Stem,
  diatonicIndex,
  diatonicShift,
  midiOf,
  parsePitchedNote,
  staffPosition,
  toScientificPitch,
} from '@clube/theory';
import type {
  FindQuestion,
  KeyboardView,
  StaffAnswer,
  StaffQuestion,
  StaffTextAsk,
  StaffTextQuestion,
} from '../keyboard/questions';
import { type DrawState, type QuestionType, half, pickVaried } from '../drawing';
import { staffNameOptions } from '../lightning/treble-reading';
import type { ListenOption, ListenQuestion, SoundEvent } from '../listen/questions';
import { pick, randomInt } from '../random';

/** Draws one question of T3. */
type StaffDrawer = (state: DrawState) => StaffQuestion | StaffTextQuestion | FindQuestion | ListenQuestion;

const p = parsePitchedNote;

/** Natural notes from one to the other, both included. */
export function notesBetween(low: string, high: string): PitchedNote[] {
  const from = p(low);
  return Array.from({ length: diatonicIndex(p(high)) - diatonicIndex(from) + 1 }, (_, i) => diatonicShift(from, i));
}
const INSIDE = notesBetween('E4', 'F5');

export const drawNote = (state: DrawState, pool: readonly PitchedNote[]) => pickVaried(state, pool, toScientificPitch);

/** What else a question with words says: no clef yet, the place or the note asked for. */
export interface Asked {
  clef?: boolean;
  clefSign?: Clef;
  place?: StaffAnswer;
  letter?: Letter;
  stems?: readonly Stem[];
  direction?: Stem['direction'];
  /** T3 v2.0: nothing sounds (a staff without a clef). */
  silent?: boolean;
  /** T3 v2.0 (whichRegister): the lower or the higher of the two. */
  register?: 'lower' | 'higher';
  /** T3 v2.0 (keyOrder): the keyboard of the options. */
  keyboard?: KeyboardView;
}

export function staffText(
  state: DrawState,
  ask: StaffTextAsk,
  notes: readonly PitchedNote[],
  options: readonly StaffAnswer[],
  right: StaffAnswer,
  { clef = true, ...asked }: Asked = {},
): StaffTextQuestion {
  const correctIndex = options.indexOf(right);
  return { kind: 'staffText', index: state.index, ask, clef, notes, ...asked, options, correctIndex };
}

/** "line3", "space2": the place of a note inside the staff, counted from the bottom. */
export function placeAnswer(note: PitchedNote): StaffAnswer {
  const { kind, number } = staffPosition(note);
  return `${kind}${number}` as StaffAnswer;
}

/** 4 neighbours in order, from the bottom up, with the right one at a random place. */
function fourPlaces(state: DrawState, all: readonly StaffAnswer[], right: StaffAnswer): StaffAnswer[] {
  const wanted = all.indexOf(right) - randomInt(state.random, 4);
  const start = Math.min(Math.max(wanted, 0), all.length - 4);
  return all.slice(start, start + 4);
}

// ---- T3.1 Linhas e espaços (no clef)

const ON_LINES = INSIDE.filter((n) => staffPosition(n).kind === 'line');
const IN_SPACES = INSIDE.filter((n) => staffPosition(n).kind === 'space');

const NO_CLEF = { clef: false } as const;

const lineOrSpace: StaffDrawer = (state) => {
  const line = half(state, 'line');
  const note = drawNote(state, line ? ON_LINES : IN_SPACES);
  return staffText(state, 'lineOrSpace', [note], ['line', 'space'], line ? 'line' : 'space', NO_CLEF);
};
/** One note and 4 places to choose from. */
const wherePlace =
  (ask: 'whichLine' | 'whichSpace' | 'whichPlace', pool: readonly PitchedNote[]): StaffDrawer =>
  (state) => {
    const among = ask === 'whichPlace' ? (half(state, 'line') ? ON_LINES : IN_SPACES) : pool;
    const note = drawNote(state, among);
    const right = placeAnswer(note);
    return staffText(state, ask, [note], fourPlaces(state, pool.map(placeAnswer), right), right, NO_CLEF);
  };

/** The notes of a pool at most `places` away from a note, without the note itself. */
const near = (note: PitchedNote, pool: readonly PitchedNote[], places: number) =>
  pool.filter((n) => n.note.letter !== note.note.letter && Math.abs(diatonicIndex(n) - diatonicIndex(note)) <= places);

/** Two notes side by side, the right one first or second. */
function pairQuestion(
  state: DrawState,
  ask: 'noteAt' | 'whichNote',
  right: PitchedNote,
  other: PitchedNote,
  asked: Asked,
): StaffTextQuestion {
  const first = half(state, 'rightFirst');
  const notes = first ? [right, other] : [other, right];
  return staffText(state, ask, notes, ['note1', 'note2'], first ? 'note1' : 'note2', asked);
}

/** Two notes, 1 to 3 places apart: "Qual está na 2ª linha?" */
const noteAt =
  (pool: readonly PitchedNote[]): StaffDrawer =>
  (state) => {
    const note = drawNote(state, pool);
    const other = pick(state.random, near(note, INSIDE, 3));
    return pairQuestion(state, 'noteAt', note, other, { ...NO_CLEF, place: placeAnswer(note) });
  };

// ---- T3.2 Mais agudo na pauta

/** Two notes `min` to `max` places apart; the higher one first or second. */
function twoNotes(min: number, max: number): readonly QuestionType[] {
  const pairs = INSIDE.flatMap((low, i) => INSIDE.slice(i + min, i + max + 1).map((high) => [low, high] as const));
  const asking =
    (ask: 'lower' | 'higher' | 'compare'): StaffDrawer =>
    (state) => {
      const [low, high] = pickVaried(state, pairs, (pair) => pair.map(toScientificPitch).join('-'));
      const higherFirst = half(state, 'higherFirst');
      const notes = higherFirst ? [high, low] : [low, high];
      if (ask === 'compare') {
        return staffText(state, ask, notes, ['lower', 'higher'], higherFirst ? 'lower' : 'higher');
      }
      const right = higherFirst === (ask === 'higher') ? 'note1' : 'note2';
      return staffText(state, ask, notes, ['note1', 'note2'], right);
    };
  return [{ draw: asking('lower') }, { draw: asking('higher') }, { draw: asking('compare') }];
}

// ---- T3.3 to T3.5: names on the treble clef

const staffName: StaffNamer = (state, note) => {
  const { options, correctIndex } = staffNameOptions(state.random, note);
  return { kind: 'staff', index: state.index, note, options: options.map((o) => o.letter), correctIndex };
};
type StaffNamer = (state: DrawState, note: PitchedNote) => StaffQuestion;

/**
 * "Que nota é esta?", "Qual delas é o Ré?" (two notes) and "Esta nota é o Mi?". `asked` draws
 * the note asked for; the other notes come from `pool`.
 */
function readNames(
  pool: readonly PitchedNote[],
  asked: (state: DrawState) => PitchedNote = (state) => drawNote(state, pool),
): readonly QuestionType[] {
  return [
    { draw: (state) => staffName(state, asked(state)) },
    { draw: (state) => whichNote(state, asked(state), pool) },
    { yesNo: true, draw: (state) => isNote(state, asked(state), pool) },
  ];
}
/** "Qual delas é o Ré?": the note and another of the pool, at most 3 places away. */
export function whichNote(
  state: DrawState,
  note: PitchedNote,
  pool: readonly PitchedNote[],
  clef: Pick<Asked, 'clefSign'> = {},
) {
  const other = pick(state.random, near(note, pool, 3));
  return pairQuestion(state, 'whichNote', note, other, { letter: note.note.letter, ...clef });
}
/** "Esta nota é o Mi?": the note asked for, or a neighbour of it. */
export function isNote(
  state: DrawState,
  asked: PitchedNote,
  pool: readonly PitchedNote[],
  clef: Pick<Asked, 'clefSign'> = {},
) {
  const isIt = half(state, 'isNote');
  // else a neighbour of the note asked for
  const shown = isIt ? asked : pick(state.random, near(asked, pool, 1));
  return staffText(state, 'isNote', [shown], ['yes', 'no'], isIt ? 'yes' : 'no', {
    letter: asked.note.letter,
    ...clef,
  });
}

/** T3.3: the 4 names are always Fá Sol Lá Si, and the other questions are about the Sol. */
const AROUND_SOL = notesBetween('F4', 'B4');
const T33: readonly QuestionType[] = [
  {
    draw: (state) => {
      const note = drawNote(state, AROUND_SOL);
      const options = AROUND_SOL.map((n) => n.note.letter);
      return { kind: 'staff', index: state.index, note, options, correctIndex: options.indexOf(note.note.letter) };
    },
  },
  { draw: (state) => whichNote(state, p('G4'), AROUND_SOL) },
  { yesNo: true, draw: (state) => isNote(state, p('G4'), AROUND_SOL) },
];

/** T3.5: half of the notes asked for are the ones this part brings (Dó central, Ré, the Sol on top). */
const freshHalf = (fresh: readonly string[], known: readonly PitchedNote[]) => {
  const freshNotes = fresh.map(p);
  return (state: DrawState) => drawNote(state, half(state, 'fresh') ? freshNotes : known);
};

// ---- T3.6 Leia e toque

/** Two notes of the pool, at least a third apart, and the one to tap: the higher (up) or the lower. */
export function drawPair(state: DrawState, pool: readonly PitchedNote[], direction: 'up' | 'down') {
  const right = drawNote(state, direction === 'up' ? pool.slice(2) : pool.slice(0, -2));
  const others = pool.filter((n) => {
    const above = diatonicIndex(right) - diatonicIndex(n);
    return (direction === 'up' ? above : -above) >= 2;
  });
  const other = pick(state.random, others);
  return { right, notes: half(state, 'rightFirst') ? [right, other] : [other, right] };
}

function readAndTouch(low: string, high: string, whiteKeys: number): readonly QuestionType[] {
  const pool = notesBetween(low, high);
  const keyboard = { first: p('C4'), whiteKeys, labels: false, lit: [] };
  const one: StaffDrawer = (state) => {
    const note = drawNote(state, pool);
    const prompt = { type: 'staff', note } as const;
    return { kind: 'find', index: state.index, keyboard, prompt, taps: 1, targets: [midiOf(note)] };
  };
  /** "Toque a mais grave" / "a mais aguda". */
  const pair =
    (direction: 'up' | 'down'): StaffDrawer =>
    (state) => {
      const { right, notes } = drawPair(state, pool, direction);
      const prompt = { type: 'staffPair', notes, direction } as const;
      return { kind: 'find', index: state.index, keyboard, prompt, taps: 1, targets: [midiOf(right)] };
    };
  return [{ draw: one }, { draw: pair('down') }, { draw: pair('up') }];
}

// ---- T3.7 Ouça na pauta

const pianoNote = (note: PitchedNote, at: number, duration: number): SoundEvent => ({
  at,
  duration,
  gain: 0.8,
  pitch: toScientificPitch(note),
  instrument: 'piano',
});

function staffListen(
  state: DrawState,
  prompt: 'staffMelody' | 'staffNote',
  events: readonly SoundEvent[],
  right: readonly PitchedNote[],
  other: readonly PitchedNote[],
): ListenQuestion {
  const first = half(state, 'rightFirst');
  return {
    kind: 'listen',
    index: state.index,
    prompt,
    sounds: [{ events }],
    options: (first ? [right, other] : [other, right]).map((value): ListenOption => ({ kind: 'staff', value })),
    correctIndex: first ? 0 : 1,
  };
}

type Way = 'up' | 'down' | 'upDown';
const WAYS: readonly Way[] = ['up', 'down', 'upDown'];

/** Notes by step from a start: up, down, or up and back on the last one. */
function walk(start: PitchedNote, way: Way, count: number): PitchedNote[] {
  const notes = [start];
  for (let i = 1; i < count; i++) {
    const up = way === 'up' || (way === 'upDown' && i < count - 1);
    notes.push(diatonicShift(notes.at(-1)!, up ? 1 : -1));
  }
  return notes;
}

/** 3 or 4 notes by step, on two staves that start on the same note and go different ways. */
const staffMelody =
  (way: Way): StaffDrawer =>
  (state) => {
    const count = 3 + randomInt(state.random, 2);
    // the start leaves room for both staves inside the stage (Dó4 to Sol5)
    const start = drawNote(state, count === 4 ? notesBetween('F4', 'D5') : notesBetween('E4', 'E5'));
    const right = walk(start, way, count);
    // the two staves part on the second note: "sobe" and "sobe e desce" would only part on the last
    const other = way === 'down' ? pick(state.random, ['up', 'upDown'] as const) : 'down';
    const events = right.map((n, i) => pianoNote(n, i * 0.6, 0.57));
    return staffListen(state, 'staffMelody', events, right, walk(start, other, count));
  };
const anyMelody: StaffDrawer = (state) => staffMelody(pick(state.random, WAYS))(state);

/** Places between the two staves of T3.7 level 2: a fifth. */
const FIFTH = 4;

/**
 * Dó central first, as a reference, then the note: which staff shows it? The other staff never
 * has the same note an octave away: both would be "o Sol".
 */
const staffNote: StaffDrawer = (state) => {
  const pool = notesBetween('D4', 'G5');
  const note = drawNote(state, pool);
  const far = pool.filter(
    (n) => Math.abs(diatonicIndex(n) - diatonicIndex(note)) >= FIFTH && n.note.letter !== note.note.letter,
  );
  const events = [pianoNote(p('C4'), 0, 1), pianoNote(note, 1.5, 1.2)];
  return staffListen(state, 'staffNote', events, [note], [pick(state.random, far)]);
};

/** The question types of each part of T3 (level 1 first). */
export const T3_TYPES: Readonly<Record<string, readonly (readonly QuestionType[])[]>> = {
  'T3.1': [
    [{ draw: lineOrSpace }, { draw: wherePlace('whichLine', ON_LINES) }, { draw: noteAt(ON_LINES) }],
    [
      { draw: wherePlace('whichPlace', INSIDE) },
      { draw: wherePlace('whichSpace', IN_SPACES) },
      { draw: noteAt(IN_SPACES) },
    ],
  ],
  'T3.2': [twoNotes(4, 8), twoNotes(1, 1)],
  'T3.3': [T33],
  'T3.4': [readNames(notesBetween('E4', 'D5')), readNames(INSIDE)],
  'T3.5': [
    readNames(notesBetween('C4', 'G4'), freshHalf(['C4', 'D4'], notesBetween('E4', 'G4'))),
    readNames(notesBetween('C4', 'G5'), freshHalf(['C4', 'D4', 'G5'], INSIDE)),
  ],
  'T3.6': [readAndTouch('E4', 'C5', 8), readAndTouch('E4', 'F5', 12), readAndTouch('C4', 'G5', 12)],
  'T3.7': [WAYS.map((way) => ({ draw: staffMelody(way) })), [{ draw: anyMelody }, { draw: staffNote }]],
};
