/**
 * Helpers of the staff questions shared by T3 and T4 (`t3-v2.ts`, `t4-v2.ts`): notes of a range,
 * the questions with words, names on a clef and the cards of Ache o erro and Pares.
 *
 * Rules from the sheets: lines and spaces are counted from the bottom, ledger lines from the
 * staff (2 at most).
 */
import {
  type Clef,
  type Letter,
  type PitchedNote,
  type Stem,
  diatonicIndex,
  diatonicShift,
  noteAtStep,
  parsePitchedNote,
  samePlaceInOtherClef,
  staffPosition,
  toScientificPitch,
} from '@clube/theory';
import { type DrawState, pickNew, pickVaried } from '../drawing';
import type {
  KeyboardView,
  PairsQuestion,
  SpotCard,
  SpotQuestion,
  StaffAnswer,
  StaffQuestion,
  StaffTextAsk,
  StaffTextQuestion,
} from '../keyboard/questions';
import { pick, randomInt, shuffle } from '../random';

const p = parsePitchedNote;

/** Natural notes from one to the other, both included. */
export function notesBetween(low: string, high: string): PitchedNote[] {
  const from = p(low);
  return Array.from({ length: diatonicIndex(p(high)) - diatonicIndex(from) + 1 }, (_, i) => diatonicShift(from, i));
}

/** A note of the pool, varied along the round. */
export const drawNote = (state: DrawState, pool: readonly PitchedNote[]) => pickVaried(state, pool, toScientificPitch);

/** What else a question with words says: no clef yet, the place or the note asked for. */
export interface Asked {
  clef?: boolean;
  clefSign?: Clef;
  place?: StaffAnswer;
  letter?: Letter;
  stems?: readonly Stem[];
  direction?: Stem['direction'];
  /** T3: nothing sounds (a staff without a clef). */
  silent?: boolean;
  /** T3 (whichRegister): the lower or the higher of the two. */
  register?: 'lower' | 'higher';
  /** T3 (keyOrder): the keyboard of the options. */
  keyboard?: KeyboardView;
}

/** A staff question answered with words, the right one among the options. */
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

/** The clef sign of a question: none for the treble clef, as in every question before T4. */
export const signOf = (clef: Clef): Pick<Asked, 'clefSign'> => (clef === 'bass' ? { clefSign: clef } : {});

/** "Que nota é esta?": 4 neighbour names in scale order, the right one at `want`. */
export function staffName(state: DrawState, note: PitchedNote, clef: Clef, want: number): StaffQuestion {
  const options = Array.from({ length: 4 }, (_, i) => diatonicShift(note, i - want).note.letter);
  return { kind: 'staff', index: state.index, note, ...signOf(clef), options, correctIndex: want };
}

/**
 * Ache o erro, "Qual está com o nome errado?": the wrong name is a neighbour's or the one the
 * place has in the other clef. The 4 notes and the 4 names written are different, and the right
 * name of the wrong card is on no other: nobody finds it by comparing names.
 */
export function spotName(
  state: DrawState,
  wrongNote: PitchedNote,
  pool: readonly PitchedNote[],
  clef: Clef,
  want?: number,
): SpotQuestion {
  const wrongName = pick<Letter>(state.random, [
    diatonicShift(wrongNote, -1).note.letter,
    diatonicShift(wrongNote, 1).note.letter,
    samePlaceInOtherClef(wrongNote, clef).note.letter,
  ]);
  const used = new Set<Letter>([wrongNote.note.letter, wrongName]);
  const right: SpotCard[] = [];
  for (const note of shuffle(state.random, pool)) {
    if (right.length === 3) break;
    if (used.has(note.note.letter)) continue;
    used.add(note.note.letter);
    right.push({ note, letter: note.note.letter });
  }
  const correctIndex = want ?? randomInt(state.random, 4);
  const options = [...right];
  options.splice(correctIndex, 0, { note: wrongNote, letter: wrongName });
  return { kind: 'spot', index: state.index, ...signOf(clef), options, correctIndex };
}

/** Steps from the 3rd line to the 4th space, where the clef can be told by the name. */
export const CLEF_STEPS = [4, 5, 6, 7];

/** The note of a "Qual é a clave?" as its clef reads it, to play and to name after the answer. */
export function noteInClef(q: Pick<StaffTextQuestion, 'notes'>, clef: Clef): PitchedNote {
  const step = diatonicIndex(q.notes[0]!) - diatonicIndex(noteAtStep(0, 'treble'));
  return noteAtStep(step, clef);
}

/** The notes both clefs write with at most 2 ledger lines. */
export const ON_BOTH_CLEFS = notesBetween('A3', 'E4');

/** Every group of 3 of them: 10 boards that never repeat in a round. */
const TRIOS = ON_BOTH_CLEFS.flatMap((a, i) =>
  ON_BOTH_CLEFS.slice(i + 1).flatMap((b, j) => ON_BOTH_CLEFS.slice(i + j + 2).map((c) => [a, b, c])),
);

/** Pares, the same note on both clefs: a note on the treble clef and the same one on the bass clef. */
export function sameNotes(state: DrawState): PairsQuestion {
  const trio = pickNew(state, TRIOS, (notes) => `trio:${notes.map((n) => n.note.letter).join('')}`);
  const left = shuffle(state.random, trio);
  const right = shuffle(state.random, trio);
  return {
    kind: 'pairs',
    index: state.index,
    cards: left.map((note) => ({ note })),
    names: [],
    partners: right.map((note) => ({ note, clefSign: 'bass' })),
    matches: left.map((note) => right.indexOf(note)),
  };
}
