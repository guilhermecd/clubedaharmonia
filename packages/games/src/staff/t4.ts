/**
 * Stage T4 · Clave de fá e linhas suplementares (sheet
 * `docs/trilha/T4-clave-de-fa-e-linhas-suplementares.md`): the question types of each part
 * and level. Parts are added as their games are built.
 *
 * Rules from the sheet:
 * - lines and spaces are counted from the bottom, ledger lines from the staff (2 at most);
 * - in the bass clef, the name the same place has in the treble clef is among the options
 *   whenever it can be: it is the most common mistake;
 * - notes above and below the staff come in even halves (T4.3, T4.4).
 */
import {
  type Clef,
  type Letter,
  type PitchedNote,
  diatonicIndex,
  diatonicShift,
  ledgerLineOf,
  noteAtStep,
  parsePitchedNote,
  samePlaceInOtherClef,
} from '@clube/theory';
import { type DrawState, type QuestionType, MAX_LONG, MAX_WHICH_CLEF, half, pickVaried } from '../drawing';
import type { SpotCard, SpotQuestion, StaffAnswer, StaffQuestion, StaffTextQuestion } from '../keyboard/questions';
import { pick, randomInt, shuffle } from '../random';
import { type Asked, drawNote, isNote, notesBetween, staffText, whichNote } from './t3';

type T4Drawer = (state: DrawState) => StaffTextQuestion;

/** The clef as a question carries it: without it, treble. */
const signOf = (clef: Clef): Pick<Asked, 'clefSign'> => (clef === 'bass' ? { clefSign: clef } : {});

/**
 * Places under the right name where the treble clef name is, in the bass clef: D3 sits where
 * the treble clef has B4, two names below.
 */
const TREBLE_NAME_BELOW = 2;

/**
 * "Que nota é esta?": 4 neighbour names in scale order. In the bass clef, 3 of 4 questions
 * have the treble clef name among them; in all of them, the right answer would always be the
 * 3rd or the 4th button.
 */
function staffName(state: DrawState, note: PitchedNote, clef: Clef): StaffQuestion {
  const trebleName = clef === 'bass' && randomInt(state.random, 4) > 0;
  const correctIndex = trebleName
    ? TREBLE_NAME_BELOW + randomInt(state.random, 2)
    : randomInt(state.random, clef === 'bass' ? 2 : 4);
  const options = Array.from({ length: 4 }, (_, i) => diatonicShift(note, i - correctIndex).note.letter);
  return { kind: 'staff', index: state.index, note, ...signOf(clef), options, correctIndex };
}

/**
 * Ache o erro, "Qual está com o nome errado?": the wrong name is a neighbour's or the one the
 * place has in the other clef. The 4 notes and the 4 names written are different, and the right
 * name of the wrong card is on no other: nobody finds it by comparing names.
 */
function spotName(state: DrawState, wrongNote: PitchedNote, pool: readonly PitchedNote[], clef: Clef): SpotQuestion {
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
  const correctIndex = randomInt(state.random, 4);
  const options = [...right];
  options.splice(correctIndex, 0, { note: wrongNote, letter: wrongName });
  return { kind: 'spot', index: state.index, ...signOf(clef), options, correctIndex };
}

const SPOT_LIMIT = { key: 'spot', max: MAX_LONG };

// ---- T4.1 A clave de fá

const AROUND_FA = notesBetween('D3', 'G3');
const FA = parsePitchedNote('F3');

/** Steps from the 3rd line to the 4th space, where the clef can be told by the name. */
const CLEF_STEPS = [4, 5, 6, 7];

/** A staff without its clef and a note with its name: "Qual é a clave?" */
const whichClef: T4Drawer = (state) => {
  const clef: Clef = half(state, 'clef') ? 'bass' : 'treble';
  const step = pickVaried(state, CLEF_STEPS, (s) => `clef${s}`);
  const { letter } = noteAtStep(step, clef).note;
  const asked: Asked = { clef: false, letter };
  return staffText(state, 'whichClef', [noteAtStep(step, 'treble')], ['treble', 'bass'], clef, asked);
};

/** The note of a "Qual é a clave?" as its clef reads it, to play and to name after the answer. */
export function noteInClef(q: Pick<StaffTextQuestion, 'notes'>, clef: Clef): PitchedNote {
  const step = diatonicIndex(q.notes[0]!) - diatonicIndex(noteAtStep(0, 'treble'));
  return noteAtStep(step, clef);
}

const WHICH_CLEF: QuestionType = { draw: whichClef, limit: { key: 'whichClef', max: MAX_WHICH_CLEF } };

const T41: readonly QuestionType[] = [
  { draw: (state) => staffName(state, drawNote(state, AROUND_FA), 'bass') },
  { draw: (state) => whichNote(state, FA, AROUND_FA, signOf('bass')) },
  WHICH_CLEF,
  { yesNo: true, draw: (state) => isNote(state, FA, AROUND_FA, signOf('bass')) },
];

// ---- T4.2 As notas na clave de fá

/** "Que nota é esta?", "Qual delas é o Ré?" and Ache o erro. */
function readNames(pool: readonly PitchedNote[], clef: Clef): readonly QuestionType[] {
  return [
    { draw: (state) => staffName(state, drawNote(state, pool), clef) },
    { draw: (state) => whichNote(state, drawNote(state, pool), pool, signOf(clef)) },
    { limit: SPOT_LIMIT, draw: (state) => spotName(state, drawNote(state, pool), pool, clef) },
  ];
}

// ---- T4.3 and T4.4 Linhas suplementares

const LEDGER_PLACES: readonly StaffAnswer[] = ['above1', 'above2', 'below1', 'below2'];

/** The notes outside the staff, half of the questions above it and half below. */
function outside(clef: Clef, below: readonly PitchedNote[], above: readonly PitchedNote[]): readonly QuestionType[] {
  const onLedger = (note: PitchedNote) => ledgerLineOf(note, clef) !== undefined;
  const draw = (state: DrawState, keep: (note: PitchedNote) => boolean = () => true) =>
    drawNote(state, (half(state, 'above') ? above : below).filter(keep));
  return [
    { draw: (state) => staffName(state, draw(state), clef) },
    { draw: (state) => whichNote(state, draw(state), [...below, ...above], signOf(clef)) },
    {
      draw: (state) => {
        const note = draw(state, onLedger);
        const { side, number } = ledgerLineOf(note, clef)!;
        const right = `${side}${number}` as StaffAnswer;
        return staffText(state, 'whichLedger', [note], LEDGER_PLACES, right, signOf(clef));
      },
    },
    { limit: SPOT_LIMIT, draw: (state) => spotName(state, draw(state), [...below, ...above], clef) },
  ];
}

/** The question types of each part of T4 that is built (level 1 first). */
export const T4_TYPES: Readonly<Record<string, readonly (readonly QuestionType[])[]>> = {
  'T4.1': [T41],
  'T4.2': [readNames(notesBetween('C3', 'A3'), 'bass'), readNames(notesBetween('G2', 'A3'), 'bass')],
  'T4.3': [outside('treble', notesBetween('A3', 'D4'), notesBetween('G5', 'C6'))],
  'T4.4': [outside('bass', notesBetween('C2', 'F2'), notesBetween('B3', 'E4'))],
};
