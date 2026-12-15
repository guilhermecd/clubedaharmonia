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
  midiOf,
  noteAtStep,
  parsePitchedNote,
  samePlaceInOtherClef,
  staffPosition,
} from '@clube/theory';
import {
  type DrawState,
  type QuestionType,
  MAX_LONG,
  MAX_LONG_MAIN,
  MAX_WHICH_CLEF,
  evenly,
  half,
  pickNew,
  pickVaried,
} from '../drawing';
import type {
  PairCard,
  PairsQuestion,
  PlacePrompt,
  PlaceQuestion,
  SameNoteQuestion,
  SpotCard,
  SpotQuestion,
  StaffAnswer,
  StaffQuestion,
  StaffTextQuestion,
} from '../keyboard/questions';
import { pick, randomInt, shuffle } from '../random';
import { STEM_TYPES } from './stems';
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

// ---- T4.5 As duas claves

/** The steps inside the staff, and where the Dó central is on each clef. */
const INSIDE_STEPS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const MIDDLE_C_STEP: Readonly<Record<Clef, number>> = { treble: -2, bass: 10 };

const readBothClefs = (clef: Clef) => [...INSIDE_STEPS, MIDDLE_C_STEP[clef]].map((step) => noteAtStep(step, clef));

const clefOf = (state: DrawState): Clef => (half(state, 'clef') ? 'bass' : 'treble');

/**
 * Pares, level 1: 3 notes on the two clefs and their 3 names. Half of the boards have the
 * same place on both clefs, the mistake this part is about.
 */
function notesAndNames(state: DrawState): PairsQuestion {
  const samePlace = half(state, 'samePlace');
  const clefs: readonly Clef[] = ['treble', 'bass', clefOf(state)];
  const step = pick(state.random, INSIDE_STEPS);
  const cards: PairCard[] = [];
  clefs.forEach((clef, i) => {
    const used = cards.map((card) => card.note.note.letter);
    const pool =
      samePlace && i < 2
        ? [noteAtStep(step, clef)]
        : readBothClefs(clef).filter((note) => !used.includes(note.note.letter));
    cards.push({ note: pick(state.random, pool), ...signOf(clef) });
  });
  const shown = shuffle(state.random, cards);
  const letters = shown.map((card) => card.note.note.letter);
  const names = shuffle(state.random, letters);
  return {
    kind: 'pairs',
    index: state.index,
    cards: shown,
    names,
    matches: letters.map((letter) => names.indexOf(letter)),
  };
}

const T45: readonly QuestionType[] = [
  { limit: { key: 'pairs', max: MAX_LONG_MAIN }, draw: notesAndNames },
  WHICH_CLEF,
  {
    draw: (state) => {
      const clef = clefOf(state);
      return staffName(state, drawNote(state, readBothClefs(clef)), clef);
    },
  },
];

/** The notes both clefs write with at most 2 ledger lines. */
const ON_BOTH_CLEFS = notesBetween('A3', 'E4');

/** Every group of 3 of them: 10 boards that never repeat in a round. */
const TRIOS = ON_BOTH_CLEFS.flatMap((a, i) =>
  ON_BOTH_CLEFS.slice(i + 1).flatMap((b, j) => ON_BOTH_CLEFS.slice(i + j + 2).map((c) => [a, b, c])),
);

/** Pares, level 2: a note on the treble clef and the same one on the bass clef. */
function sameNotes(state: DrawState): PairsQuestion {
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

/** "Qual pauta mostra a mesma nota?": the wrong one has the same name an octave lower, or is a neighbour. */
function sameNote(state: DrawState): SameNoteQuestion {
  const note = drawNote(state, ON_BOTH_CLEFS);
  const step = half(state, 'octave') ? -7 : pick(state.random, [-1, 1]);
  const correctIndex = half(state, 'sameNote') ? 0 : 1;
  const wrong = diatonicShift(note, step);
  return {
    kind: 'sameNote',
    index: state.index,
    note,
    options: correctIndex === 0 ? [note, wrong] : [wrong, note],
    correctIndex,
  };
}

const COMPARED: readonly StaffAnswer[] = ['same', 'lower', 'higher'];

/** "A Nota 2 é igual, mais grave ou mais aguda que a Nota 1?": one on each clef, the 3 answers evenly. */
const compareClefs: T4Drawer = (state) => {
  const right = evenly(state, 'compareClefs', COMPARED);
  const low = randomInt(state.random, ON_BOTH_CLEFS.length - 1);
  const high = low + 1 + randomInt(state.random, ON_BOTH_CLEFS.length - 1 - low);
  const same = pick(state.random, ON_BOTH_CLEFS);
  const [a, b] = [ON_BOTH_CLEFS[low]!, ON_BOTH_CLEFS[high]!];
  const notes = right === 'same' ? [same, same] : right === 'higher' ? [a, b] : [b, a];
  return staffText(state, 'compareClefs', notes, COMPARED, right, signOf(clefOf(state)));
};

const T45_SAME: readonly QuestionType[] = [
  { limit: { key: 'pairs', max: MAX_LONG_MAIN }, draw: sameNotes },
  { draw: sameNote },
  { draw: compareClefs },
];

// ---- T4.6 Escreva a nota

/** Places from the 2nd ledger line below to the 2nd above. */
const WITH_LEDGERS = { minStep: -4, maxStep: 12 };
const INSIDE_STAFF = { minStep: 0, maxStep: 8 };
type Range = typeof WITH_LEDGERS;

const stepsOf = ({ minStep, maxStep }: Range) => Array.from({ length: maxStep - minStep + 1 }, (_, i) => minStep + i);

/** Taps from the start to the nearest right place: never there already, never too many. */
const NEAREST_START = 2;
const FARTHEST_START = 5;

function place(
  state: DrawState,
  clef: Clef,
  range: Range,
  prompt: PlacePrompt,
  targets: readonly number[],
): PlaceQuestion {
  const starts = stepsOf(range).filter((step) => {
    const taps = Math.min(...targets.map((target) => Math.abs(target - step)));
    return taps >= NEAREST_START && taps <= FARTHEST_START;
  });
  const start = pick(state.random, starts);
  return { kind: 'place', index: state.index, ...signOf(clef), prompt, start, ...range, targets };
}

/** The 8 white keys of "Ponha a nota desta tecla" for each clef: the Dó central is on both. */
const KEYS_FROM: Readonly<Record<Clef, PitchedNote>> = {
  treble: parsePitchedNote('B3'),
  bass: parsePitchedNote('E3'),
};
const KEY_COUNT = 8;

/** "Ponha a nota desta tecla". */
const fromKey =
  (range: Range): QuestionType['draw'] =>
  (state) => {
    const clef = clefOf(state);
    const first = KEYS_FROM[clef];
    const keys = Array.from({ length: KEY_COUNT }, (_, i) => diatonicShift(first, i));
    const stepOf = (note: PitchedNote) => staffPosition(note, clef).step;
    const note = drawNote(
      state,
      keys.filter((key) => stepOf(key) >= range.minStep && stepOf(key) <= range.maxStep),
    );
    const keyboard = { first, whiteKeys: KEY_COUNT, labels: false, lit: [midiOf(note)] };
    return place(state, clef, range, { type: 'key', keyboard }, [stepOf(note)]);
  };

const INSIDE_PLACES: readonly QuestionType[] = [
  {
    // "Ponha o Lá": when the staff has two, both are right
    draw: (state) => {
      const clef = clefOf(state);
      const { letter } = drawNote(
        state,
        INSIDE_STEPS.slice(0, 7).map((step) => noteAtStep(step, clef)),
      ).note;
      const targets = INSIDE_STEPS.filter((step) => noteAtStep(step, clef).note.letter === letter);
      return place(state, clef, INSIDE_STAFF, { type: 'note', letter }, targets);
    },
  },
  { draw: fromKey(INSIDE_STAFF) },
  {
    draw: (state) => {
      const clef = clefOf(state);
      const up = half(state, 'stepUp');
      const note = drawNote(
        state,
        INSIDE_STEPS.slice(up ? 1 : 0, up ? undefined : -1).map((step) => noteAtStep(step, clef)),
      );
      const reference = diatonicShift(note, up ? -1 : 1);
      const prompt: PlacePrompt = { type: 'step', direction: up ? 'up' : 'down', reference };
      return place(state, clef, INSIDE_STAFF, prompt, [staffPosition(note, clef).step]);
    },
  },
];

const OUTSIDE_PLACES: readonly QuestionType[] = [
  {
    draw: (state) => {
      const clef = clefOf(state);
      const side = half(state, 'side') ? 'above' : 'below';
      const steps = side === 'above' ? [9, 10, 11, 12] : [-4, -3, -2, -1];
      const note = drawNote(
        state,
        steps.map((step) => noteAtStep(step, clef)),
      );
      const prompt: PlacePrompt = { type: 'note', letter: note.note.letter, side };
      return place(state, clef, WITH_LEDGERS, prompt, [staffPosition(note, clef).step]);
    },
  },
  { draw: fromKey(WITH_LEDGERS) },
  {
    draw: (state) => {
      const clef = clefOf(state);
      const reference = drawNote(state, ON_BOTH_CLEFS);
      const { step } = staffPosition(reference, clef);
      return place(state, clef, WITH_LEDGERS, { type: 'otherClef', reference }, [step]);
    },
  },
];

/** The question types of each part of T4 that is built (level 1 first). */
export const T4_TYPES: Readonly<Record<string, readonly (readonly QuestionType[])[]>> = {
  'T4.1': [T41],
  'T4.2': [readNames(notesBetween('C3', 'A3'), 'bass'), readNames(notesBetween('G2', 'A3'), 'bass')],
  'T4.3': [outside('treble', notesBetween('A3', 'D4'), notesBetween('G5', 'C6'))],
  'T4.4': [outside('bass', notesBetween('C2', 'F2'), notesBetween('B3', 'E4'))],
  'T4.5': [T45, T45_SAME],
  'T4.6': [INSIDE_PLACES, OUTSIDE_PLACES],
  'T4.8': [STEM_TYPES],
};
