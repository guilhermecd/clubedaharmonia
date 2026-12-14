/**
 * Stage T3 · Pauta e clave de sol (sheet `docs/trilha/T3-pauta-e-clave-de-sol.md`): how each
 * part and level draws its questions.
 *
 * Rules from the sheet:
 * - lines and spaces are always counted from the bottom;
 * - every note stays from Dó4 (the only extra line) to Sol5;
 * - the same note at most 2 times in a row;
 * - halves are exact in a round: line and space (T3.1), higher and lower (T3.2), Sol or not
 *   (T3.3), and the right answer changes place.
 */
import {
  type PitchedNote,
  diatonicIndex,
  diatonicShift,
  midiOf,
  parsePitchedNote,
  staffPosition,
  toScientificPitch,
} from '@clube/theory';
import type { FindQuestion, StaffAnswer, StaffQuestion, StaffTextAsk, StaffTextQuestion } from '../keyboard/questions';
import { type DrawState, pickVaried } from '../keyboard/t2';
import { staffNameOptions } from '../lightning/treble-reading';
import type { ListenOption, ListenQuestion, SoundEvent } from '../listen/questions';
import { pick, randomInt } from '../random';

/** Draws one question of T3. */
export type StaffDrawer = (state: DrawState) => StaffQuestion | StaffTextQuestion | FindQuestion | ListenQuestion;

const p = parsePitchedNote;

/** Natural notes from one to the other, both included. */
function notesBetween(low: string, high: string): PitchedNote[] {
  const from = p(low);
  return Array.from({ length: diatonicIndex(p(high)) - diatonicIndex(from) + 1 }, (_, i) => diatonicShift(from, i));
}
const INSIDE = notesBetween('E4', 'F5');

/** An even split of the round (5 and 5), never more than 2 equal in a row. */
function half(state: DrawState, key: string): boolean {
  state.halves ??= new Map<string, boolean[]>();
  let plan = state.halves.get(key);
  if (!plan) {
    plan = evenPlan(state);
    state.halves.set(key, plan);
  }
  return plan[state.index % plan.length]!;
}
function evenPlan(state: DrawState): boolean[] {
  for (;;) {
    const plan = Array.from({ length: 10 }, (_, i) => i % 2 === 0);
    for (let i = plan.length - 1; i > 0; i--) {
      const j = randomInt(state.random, i + 1);
      [plan[i], plan[j]] = [plan[j]!, plan[i]!];
    }
    if (!plan.some((v, i) => v === plan[i + 1] && v === plan[i + 2])) return plan;
  }
}

const drawNote = (state: DrawState, pool: readonly PitchedNote[]) => pickVaried(state, pool, toScientificPitch);

function staffText(
  state: DrawState,
  ask: StaffTextAsk,
  notes: readonly PitchedNote[],
  options: readonly StaffAnswer[],
  right: StaffAnswer,
  clef = true,
): StaffTextQuestion {
  return { kind: 'staffText', index: state.index, ask, clef, notes, options, correctIndex: options.indexOf(right) };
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

const lineOrSpace: StaffDrawer = (state) => {
  const line = half(state, 'line');
  const note = drawNote(state, line ? ON_LINES : IN_SPACES);
  return staffText(state, 'lineOrSpace', [note], ['line', 'space'], line ? 'line' : 'space', false);
};
const whichLine: StaffDrawer = (state) => {
  const note = drawNote(state, ON_LINES);
  const right = placeAnswer(note);
  return staffText(state, 'whichLine', [note], fourPlaces(state, ON_LINES.map(placeAnswer), right), right, false);
};
const whichPlace: StaffDrawer = (state) => {
  const note = drawNote(state, half(state, 'line') ? ON_LINES : IN_SPACES);
  const right = placeAnswer(note);
  return staffText(state, 'whichPlace', [note], fourPlaces(state, INSIDE.map(placeAnswer), right), right, false);
};

// ---- T3.2 Mais agudo na pauta

/** Two notes `min` to `max` places apart; the higher one first or second. */
function twoNotes(min: number, max: number): StaffDrawer {
  const pairs = INSIDE.flatMap((low, i) => INSIDE.slice(i + min, i + max + 1).map((high) => [low, high] as const));
  return (state) => {
    const [low, high] = pickVaried(state, pairs, (pair) => pair.map(toScientificPitch).join('-'));
    const higherFirst = half(state, 'higherFirst');
    const ask = half(state, 'askHigher') ? 'higher' : 'lower';
    const right = higherFirst === (ask === 'higher') ? 'note1' : 'note2';
    return staffText(state, ask, higherFirst ? [high, low] : [low, high], ['note1', 'note2'], right);
  };
}

// ---- T3.3 to T3.5: names on the treble clef

const isG: StaffDrawer = (state) => {
  // in a review, other parts may have just asked the Sol twice
  const again = state.recent.slice(-2).filter((n) => n === 'G4').length === 2;
  const sol = half(state, 'isG') && !again;
  const note = drawNote(state, sol ? [p('G4')] : [p('F4'), p('A4')]);
  return staffText(state, 'isG', [note], ['yes', 'no'], sol ? 'yes' : 'no');
};

/** T3.3 level 2: always the same 4 names, Fá Sol Lá Si. */
const aroundSol: StaffDrawer = (state) => {
  const note = drawNote(state, notesBetween('F4', 'B4'));
  const options = ['F', 'G', 'A', 'B'] as const;
  return { kind: 'staff', index: state.index, note, options, correctIndex: options.indexOf(note.note.letter as 'F') };
};

const staffName = (state: DrawState, note: PitchedNote): StaffQuestion => {
  const { options, correctIndex } = staffNameOptions(state.random, note);
  return { kind: 'staff', index: state.index, note, options: options.map((o) => o.letter), correctIndex };
};

const readNames = (low: string, high: string): StaffDrawer => {
  const pool = notesBetween(low, high);
  return (state) => staffName(state, drawNote(state, pool));
};

/** T3.5: half of the questions on the notes this part brings (Dó central, Ré, the Sol on top). */
const readNewNotes = (fresh: readonly string[], known: readonly PitchedNote[]): StaffDrawer => {
  const freshNotes = fresh.map(p);
  return (state) => staffName(state, drawNote(state, half(state, 'fresh') ? freshNotes : known));
};

// ---- T3.6 Leia e toque

function readAndTouch(low: string, high: string, whiteKeys: number): StaffDrawer {
  const pool = notesBetween(low, high);
  return (state) => {
    const note = drawNote(state, pool);
    return {
      kind: 'find',
      index: state.index,
      keyboard: { first: p('C4'), whiteKeys, labels: false, lit: [] },
      prompt: { type: 'staff', note },
      taps: 1,
      targets: [midiOf(note)],
    };
  };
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

/** 3 or 4 notes by step: one staff goes up, the other goes down, from the same note. */
const staffMelody: StaffDrawer = (state) => {
  const count = 3 + randomInt(state.random, 2);
  // the start leaves room for both directions inside the stage (Dó4 to Sol5)
  const start = drawNote(state, count === 4 ? notesBetween('F4', 'D5') : notesBetween('E4', 'E5'));
  const run = (step: 1 | -1) => Array.from({ length: count }, (_, i) => diatonicShift(start, i * step));
  const up = half(state, 'melodyUp');
  const right = run(up ? 1 : -1);
  const events = right.map((n, i) => pianoNote(n, i * 0.6, 0.57));
  return staffListen(state, 'staffMelody', events, right, run(up ? -1 : 1));
};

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

/** Each part of T3 and its levels (level 1 first). */
export const T3_DRAWERS: Readonly<Record<string, readonly StaffDrawer[]>> = {
  'T3.1': [lineOrSpace, whichLine, whichPlace],
  'T3.2': [twoNotes(4, 8), twoNotes(1, 1)],
  'T3.3': [isG, aroundSol],
  'T3.4': [readNames('E4', 'D5'), readNames('E4', 'F5')],
  'T3.5': [readNewNotes(['C4', 'D4'], notesBetween('E4', 'G4')), readNewNotes(['C4', 'D4', 'G5'], INSIDE)],
  'T3.6': [readAndTouch('E4', 'C5', 8), readAndTouch('E4', 'F5', 12), readAndTouch('C4', 'G5', 12)],
  'T3.7': [staffMelody, staffNote],
};

const REVIEWED = ['T3.3', 'T3.4', 'T3.5', 'T3.6', 'T3.7'];

/** T3.8 Revisão: the first levels of T3.3 to T3.7 mixed, then their last levels. */
export const T3_REVIEW_DRAWERS: readonly (readonly StaffDrawer[])[] = [
  REVIEWED.map((id) => T3_DRAWERS[id]![0]!),
  REVIEWED.map((id) => T3_DRAWERS[id]!.at(-1)!),
];
