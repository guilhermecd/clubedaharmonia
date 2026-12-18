/**
 * T4 · Clave de fá e linhas suplementares, version 2.0 (sheet
 * `docs/trilha/T4-clave-de-fa-e-linhas-suplementares/revisao-v2.0/FICHA.md`, §4 to §6): the
 * families of questions and the recipe of each level. Built part by part; the active version
 * of T4 stays 1.0 (`staff/t4.ts`) until the owner switches it on.
 *
 * Rules of the sheet kept here:
 * - names: 4 different plausible names, never the same name in two octaves; the name, not the
 *   octave, is graded;
 * - CLV: a staff without clef from the 3rd line to the 4th space, where the name tells one clef
 *   only; one of each clef in a level (O01);
 * - SUP: lines and spaces outside the staff, the number of the place apart from how many ledger
 *   lines are drawn; among 3, 2 lines and 1 space or 1 line and 2 spaces, alternating;
 * - O04/O05: 5 targets above the staff and 5 below (the wrong card of Ache o erro counts);
 * - Ache o erro: 4 different notes and names, exactly one wrong, its right name on no other card;
 * - sequences may repeat a note; ~ with one name right or more (not all);
 * - Pares (O06/O07): 3 cards a side; O06 3 different names on both clefs, part of the boards
 *   with the same place on both clefs; O07 3 of the 5 notes both clefs write (A3–E4), a trio
 *   never twice in a round; 4 boards a level (approved exception);
 * - EQ only the same pitch is right; the other option is a neighbour or the same name in another
 *   octave, inside the reach of its clef; from treble to bass and from bass to treble evenly over
 *   the rounds (owner, 18/12/2026); CMP-H one equal, one lower, one higher, at most 4 places
 *   apart (owner, 18/12/2026);
 * - Ponha na pauta (O08/O09, 10 a level, approved exception): never starting on a right place, 2
 *   to 5 places from the nearest, from above and from below; a name alone takes every place with
 *   that name, a key, a neighbour, a side of the staff or another clef one exact place;
 *   transcription only A3–E4, 2 from treble to bass and 2 from bass to treble;
 * - teclado → pauta: 8 white keys, the stretch chosen first among those with a target of the
 *   level; a map of the keyboard when the stretch has no Dó central;
 * - Leia e toque (O10/O11): the exact key ✓, the same name in another octave ~; O10 on Fá2–Fá3
 *   with the map of the keyboard, O11 on 15 white keys (bass C2–C4 or C3–C5, treble C3–C5 or
 *   C4–C6), the stretch chosen before the notes; comparisons of two different notes; sequences
 *   of 3–4 notes (O10 neighbours or repeated, O11 up to 2 places apart), 1 nominal and 2 on the
 *   keyboard a round, every note of one on the keyboard shown.
 */
import {
  type Clef,
  type Letter,
  type PitchedNote,
  diatonicIndex,
  diatonicShift,
  midiOf,
  noteAtStep,
  parsePitchedNote,
  staffPosition,
  toScientificPitch,
} from '@clube/theory';
import { type DrawState, evenly, half, pickVaried } from '../drawing';
import type {
  FindQuestion,
  KeySequenceQuestion,
  TrailQuestion,
  KeyboardView,
  Movement,
  OutsidePlace,
  PairCard,
  PairsQuestion,
  PlacePrompt,
  PlaceQuestion,
  SameNoteQuestion,
  SequenceQuestion,
  StaffAnswer,
  StaffQuestion,
  StaffTextQuestion,
} from '../keyboard/questions';
import type { ListenOption, ListenQuestion, Sound } from '../listen/questions';
import { type Random, pick, randomInt, shuffle } from '../random';
import { balancedPositions } from '../recipe';
import { type Family, type LevelSpec, withEvidence } from '../v2/rounds';
import { drawNote, notesBetween, staffText } from './t3';
import { CLEF_STEPS, ON_BOTH_CLEFS, sameNotes, signOf, spotName, staffName } from './t4';

type Side = 'above' | 'below';

const inPool = (pool: readonly PitchedNote[], note: PitchedNote) =>
  pool.some((n) => toScientificPitch(n) === toScientificPitch(note));

/** 4 names in scale order with the right one at `want`. */
const namesAround = (right: PitchedNote, want: number): Letter[] =>
  Array.from({ length: 4 }, (_, i) => diatonicShift(right, i - want).note.letter);

// ---- families

/** NOM: "Que nota é esta?", from the pool of the side the level prepared, or the whole pool. */
function nom(clef: Clef, pool: readonly PitchedNote[], sides?: Record<Side, readonly PitchedNote[]>): Family {
  return {
    id: 'NOM',
    game: 'lightning',
    options: 4,
    draw: ({ state, want, extra }) =>
      staffName(state, drawNote(state, sides ? sides[extra as Side] : pool), clef, want),
  };
}

/** REF: two notes, the reference and a neighbour, "Qual delas é o Fá?" (Mi3 and Fá3). */
function ref(clef: Clef, reference: string, pool: readonly PitchedNote[]): Family {
  const note = parsePitchedNote(reference);
  const others = [-1, 1].map((d) => diatonicShift(note, d)).filter((n) => inPool(pool, n));
  return {
    id: 'REF',
    game: 'lightning',
    options: 2,
    draw: ({ state, want }) => {
      const other = pickVaried(state, others, toScientificPitch);
      const notes = want === 0 ? [note, other] : [other, note];
      return staffText(state, 'whichNote', notes, ['note1', 'note2'], want === 0 ? 'note1' : 'note2', {
        letter: note.note.letter,
        ...signOf(clef),
      });
    },
  };
}

/** CLV: a staff without clef, a note with its name, "Qual é a clave?" One of each clef. */
const CLV: Family = {
  id: 'CLV',
  game: 'lightning',
  options: 2,
  positions: (random, n, round) => balancedPositions(random, n, 2, round),
  draw: ({ state, want }) => {
    // the options are always treble, then bass: the clef that is right sets the place
    const clef: Clef = want === 0 ? 'treble' : 'bass';
    const step = pickVaried(state, CLEF_STEPS, (s) => `clef${s}`);
    const { letter } = noteAtStep(step, clef).note;
    return staffText(state, 'whichClef', [noteAtStep(step, 'treble')], ['treble', 'bass'], clef, {
      clef: false,
      letter,
    });
  },
};

/** VIZ: "Qual nota fica logo acima desta?" Both notes inside the pool of the level. */
function viz(clef: Clef, pool: readonly PitchedNote[]): Family {
  return {
    id: 'VIZ',
    game: 'lightning',
    options: 4,
    draw: ({ state, want }): StaffQuestion => {
      const neighbour = evenly<Side>(state, 'viz', ['above', 'below']);
      const move = neighbour === 'above' ? 1 : -1;
      const shown = drawNote(
        state,
        pool.filter((n) => inPool(pool, diatonicShift(n, move))),
      );
      const right = diatonicShift(shown, move);
      return {
        kind: 'staff',
        index: state.index,
        note: shown,
        ...signOf(clef),
        neighbour,
        options: namesAround(right, want),
        correctIndex: want,
      };
    },
  };
}

/** The moves of three notes in the order the options show them. */
export const MOVEMENTS: readonly Movement[] = [
  'upUp',
  'upSame',
  'upDown',
  'sameUp',
  'sameDown',
  'downUp',
  'downSame',
  'downDown',
];
const STEP_OF = { up: 1, same: 0, down: -1, Up: 1, Same: 0, Down: -1 } as const;
const movesOf = (m: Movement): [number, number] => {
  const [, first, second] = /^(up|same|down)(Up|Same|Down)$/.exec(m)!;
  return [STEP_OF[first as 'up'], STEP_OF[second as 'Up']];
};

/**
 * REL: three neighbour or repeated notes, "Como a melodia andou?" The options keep their order
 * (MOVEMENTS): the place of the right one comes from which moves are right and which other three
 * are shown.
 */
function rel(clef: Clef, pool: readonly PitchedNote[]): Family {
  return {
    id: 'REL',
    game: 'lightning',
    options: 4,
    draw: ({ state, want }): StaffTextQuestion => {
      // the right one needs `want` options before it and 3 - want after it
      const fits = MOVEMENTS.filter((_, r) => r >= want && MOVEMENTS.length - 1 - r >= 3 - want);
      const right = pickVaried(state, fits, (m) => `rel:${m}`);
      const [a, b] = movesOf(right);
      const start = drawNote(
        state,
        pool.filter((n) => inPool(pool, diatonicShift(n, a)) && inPool(pool, diatonicShift(n, a + b))),
      );
      const notes = [start, diatonicShift(start, a), diatonicShift(start, a + b)];
      const r = MOVEMENTS.indexOf(right);
      const before = shuffle(state.random, MOVEMENTS.slice(0, r)).slice(0, want);
      const after = shuffle(state.random, MOVEMENTS.slice(r + 1)).slice(0, 3 - want);
      const options = MOVEMENTS.filter((m) => m === right || before.includes(m) || after.includes(m));
      return staffText(state, 'movement', notes, options, right, signOf(clef));
    },
  };
}

/** SEQ-N: 3 or 4 neighbour or repeated notes, their names in order. Cards repeat with the notes. */
function seqNames(clef: Clef, pool: readonly PitchedNote[]): Family {
  return {
    id: 'SEQ-N',
    game: 'sequence',
    draw: ({ state }): SequenceQuestion => {
      const length = evenly(state, 'seqLength', [3, 4]);
      const repeat = evenly(state, 'seqRepeat', [true, false]);
      let notes: PitchedNote[] = [];
      for (let tries = 0; tries < 200; tries++) {
        const start = pick(state.random, pool);
        notes = [start];
        while (notes.length < length) notes.push(diatonicShift(notes.at(-1)!, randomInt(state.random, 3) - 1));
        const repeats = notes.some((n, i) => i > 0 && diatonicIndex(n) === diatonicIndex(notes[i - 1]!));
        const allSame = notes.every((n) => diatonicIndex(n) === diatonicIndex(start));
        if (notes.every((n) => inPool(pool, n)) && repeats === repeat && !allSame) break;
      }
      return namesInOrder(state, clef, notes);
    },
  };
}

/** The names of a melody in order: a card for each note, repeated as it repeats, and one more. */
function namesInOrder(state: DrawState, clef: Clef, notes: readonly PitchedNote[]): SequenceQuestion {
  const answer = notes.map((n) => n.note.letter);
  // a plausible extra card: a neighbour name the melody does not use (any other with leaps)
  const neighbours = notes.flatMap((n) => [diatonicShift(n, -1), diatonicShift(n, 1)]).map((n) => n.note.letter);
  const all: readonly Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const extra =
    shuffle(state.random, neighbours).find((letter) => !answer.includes(letter)) ??
    pick(
      state.random,
      all.filter((letter) => !answer.includes(letter)),
    );
  return {
    kind: 'sequence',
    index: state.index,
    ...signOf(clef),
    notes,
    cards: shuffle(state.random, [...answer, extra]),
    answer,
    partialFromOne: true,
  };
}

/** ERR: Ache o erro; the wrong card comes from the side the level prepared, or the whole pool. */
function err(clef: Clef, pool: readonly PitchedNote[], sides?: Record<Side, readonly PitchedNote[]>): Family {
  return {
    id: 'ERR',
    game: 'spot',
    options: 4,
    draw: ({ state, want, extra }) =>
      spotName(state, drawNote(state, sides ? sides[extra as Side] : pool), pool, clef, want),
  };
}

/** The places outside the staff on one side, from the staff outwards. */
const OUTSIDE: Readonly<Record<Side, readonly OutsidePlace[]>> = {
  below: ['belowSpace1', 'belowLine1', 'belowSpace2', 'belowLine2'],
  above: ['aboveSpace1', 'aboveLine1', 'aboveSpace2', 'aboveLine2'],
};
/** The step of each place (0 = 1st line of the staff). */
const OUTSIDE_STEP: Readonly<Record<Side, readonly number[]>> = { below: [-1, -2, -3, -4], above: [9, 10, 11, 12] };

/**
 * SUP: "Onde está a nota?", among the 4 places of its side. Three in a level take 2 lines and 1
 * space or 1 line and 2 spaces, alternating by round: the place left out turns every round.
 */
function sup(clef: Clef): Family {
  return {
    id: 'SUP',
    game: 'lightning',
    options: 4,
    positions: (random: Random, n: number, round: number) => {
      if (n !== 3) return balancedPositions(random, n, 4, round);
      const out = round % 4;
      return shuffle(
        random,
        [0, 1, 2, 3].filter((p) => p !== out),
      );
    },
    draw: ({ state, want, extra }) => {
      const side = extra as Side;
      const note = noteAtStep(OUTSIDE_STEP[side][want]!, clef);
      const options = OUTSIDE[side];
      return staffText(state, 'whichOutside', [note], options, options[want]!, signOf(clef));
    },
  };
}

// ---- T4.5 As duas claves

/** The places from the 2nd ledger line below to the 2nd above (17), and the 9 inside the staff. */
interface Steps {
  readonly minStep: number;
  readonly maxStep: number;
}
const ALL_17: Steps = { minStep: -4, maxStep: 12 };
const INSIDE_9: Steps = { minStep: 0, maxStep: 8 };
const stepsOf = ({ minStep, maxStep }: Steps) => Array.from({ length: maxStep - minStep + 1 }, (_, i) => minStep + i);
const notesOn = (clef: Clef, steps: Steps) => stepsOf(steps).map((step) => noteAtStep(step, clef));
const inSteps = (note: PitchedNote, clef: Clef, { minStep, maxStep }: Steps) => {
  const { step } = staffPosition(note, clef);
  return step >= minStep && step <= maxStep;
};
const otherClef = (clef: Clef): Clef => (clef === 'treble' ? 'bass' : 'treble');
const clefFor = (state: DrawState, family: string) => evenly<Clef>(state, `clef:${family}`, ['treble', 'bass']);

/** NOM on both clefs: the clef turns evenly, the 17 places of each. */
const NOM_BOTH: Family = {
  id: 'NOM',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const clef = clefFor(state, 'NOM');
    return staffName(state, drawNote(state, notesOn(clef, ALL_17)), clef, want);
  },
};

/**
 * PAR-N: 3 notes on the two clefs (both of them on every board) and their 3 names, all
 * different. Half of the boards have the same place on both clefs, the mistake of this level.
 */
const PAR_N: Family = {
  id: 'PAR-N',
  game: 'pairs',
  draw: ({ state }): PairsQuestion => {
    const samePlace = half(state, 'samePlace');
    const clefs: readonly Clef[] = ['treble', 'bass', clefFor(state, 'PAR-N')];
    const step = pick(state.random, stepsOf(ALL_17));
    const cards: PairCard[] = [];
    clefs.forEach((clef, i) => {
      const used = cards.map((card) => card.note.note.letter);
      const pool =
        samePlace && i < 2
          ? [noteAtStep(step, clef)]
          : notesOn(clef, ALL_17).filter((note) => !used.includes(note.note.letter));
      cards.push({ note: pick(state.random, pool), ...signOf(clef) });
    });
    const shown = shuffle(state.random, cards);
    const letters = shown.map((card) => card.note.note.letter);
    const names = shuffle(state.random, letters);
    return { kind: 'pairs', index: state.index, cards: shown, names, matches: letters.map((l) => names.indexOf(l)) };
  },
};

/** PAR-H: 3 of the 5 notes both clefs write, on the treble clef, and the same ones on the bass clef. */
const PAR_H: Family = { id: 'PAR-H', game: 'pairs', draw: ({ state }) => sameNotes(state) };

/**
 * One of two values for each question that uses it, evenly; with an odd number of questions in
 * the round, the value that comes once more turns by round (EQ: 3 a level, 2 from treble then 2
 * from bass).
 */
function evenlyByRound<T>(state: DrawState, key: string, values: readonly [T, T], round: number): T {
  const left = (state.halves.get(key) as T[] | undefined) ?? [];
  if (left.length === 0) left.push(...shuffle(state.random, [...values, values[round % 2]!]));
  state.halves.set(key, left);
  return left.pop()!;
}

/**
 * EQ: "Qual pauta mostra a mesma nota?" A note of A3–E4 on one clef, from treble to bass and from
 * bass to treble evenly over the rounds; the other staff has a neighbour or the same name in
 * another octave, as evenly, inside the 17 places of its clef.
 */
const EQ: Family = {
  id: 'EQ',
  game: 'lightning',
  options: 2,
  draw: ({ state, want, round }): SameNoteQuestion => {
    const clef = evenlyByRound<Clef>(state, 'eqClef', ['treble', 'bass'], round);
    const note = drawNote(state, ON_BOTH_CLEFS);
    const moves = evenly(state, 'eqWrong', ['octave', 'neighbour']) === 'octave' ? [-7, 7] : [-1, 1];
    const wrongs = moves.map((m) => diatonicShift(note, m)).filter((n) => inSteps(n, otherClef(clef), ALL_17));
    const wrong = pick(state.random, wrongs);
    return {
      kind: 'sameNote',
      index: state.index,
      ...signOf(clef),
      note,
      options: want === 0 ? [note, wrong] : [wrong, note],
      correctIndex: want,
    };
  },
};

const COMPARED: readonly StaffAnswer[] = ['same', 'lower', 'higher'];
/** How far apart the two notes of CMP-H are, in places (a choice of the code, see diferencas-T4-v2). */
const COMPARE_MAX_DISTANCE = 4;

/**
 * CMP-H: Nota 1 on one clef, Nota 2 on the other, "igual, mais grave ou mais aguda?" Each note
 * in the 17 places of its clef; the equal one in A3–E4. The three answers once each in 3.
 */
const CMP_H: Family = {
  id: 'CMP-H',
  game: 'lightning',
  options: 3,
  draw: ({ state, want }): StaffTextQuestion => {
    const right = COMPARED[want]!;
    const first = clefFor(state, 'CMP-H');
    let notes: PitchedNote[];
    if (right === 'same') {
      const note = drawNote(state, ON_BOTH_CLEFS);
      notes = [note, note];
    } else {
      const pairs = notesOn(first, ALL_17).flatMap((a) =>
        notesOn(otherClef(first), ALL_17)
          .filter((b) => {
            const d = diatonicIndex(b) - diatonicIndex(a);
            return (right === 'higher' ? d > 0 : d < 0) && Math.abs(d) <= COMPARE_MAX_DISTANCE;
          })
          .map((b) => [a, b]),
      );
      notes = pick(state.random, pairs);
    }
    return staffText(state, 'compareClefs', notes, COMPARED, right, signOf(first));
  },
};

// ---- T4.6 Escreva a nota

/** From the start to the nearest right place: never there, 2 to 5 places, from above and below. */
const NEAREST_START = 2;
const FARTHEST_START = 5;

function placeOn(
  state: DrawState,
  clef: Clef,
  range: Steps,
  prompt: PlacePrompt,
  targets: readonly number[],
): PlaceQuestion {
  const nearest = (step: number) =>
    targets.reduce((best, t) => (Math.abs(t - step) < Math.abs(best - step) ? t : best), targets[0]!);
  const starts = stepsOf(range).filter((step) => {
    const taps = Math.abs(nearest(step) - step);
    return taps >= NEAREST_START && taps <= FARTHEST_START;
  });
  const from = evenly(state, 'startSide', ['above', 'below']);
  const sided = starts.filter((step) => (from === 'above' ? step > nearest(step) : step < nearest(step)));
  const start = pick(state.random, sided.length > 0 ? sided : starts);
  return { kind: 'place', index: state.index, ...signOf(clef), prompt, start, ...range, targets };
}

/** PN: "Ponha um Mi": every place with that name inside the staff is right. */
const PN: Family = {
  id: 'PN',
  game: 'place',
  draw: ({ state }) => {
    const clef = clefFor(state, 'PN');
    const { letter } = drawNote(state, notesOn(clef, { minStep: 0, maxStep: 6 })).note;
    const targets = stepsOf(INSIDE_9).filter((step) => noteAtStep(step, clef).note.letter === letter);
    return placeOn(state, clef, INSIDE_9, { type: 'note', letter }, targets);
  },
};

/** The stretches of 8 white keys of teclado → pauta, by their first key. */
const KEY_STRETCHES: Readonly<Record<Clef, readonly string[]>> = {
  bass: ['C2', 'C3', 'C4'],
  treble: ['C3', 'C4', 'C5'],
};
const KEY_COUNT = 8;
const MIDDLE_C = 60;

/**
 * KP: "Ponha a nota desta tecla", the exact place. The stretch first, among those with a target in
 * the places of the level; then the key. A map of the keyboard when the Dó central is not on it.
 */
function kp(range: Steps): Family {
  return {
    id: 'KP',
    game: 'place',
    draw: ({ state }) => {
      const clef = clefFor(state, 'KP');
      const keysFrom = (first: PitchedNote) => Array.from({ length: KEY_COUNT }, (_, i) => diatonicShift(first, i));
      const stretches = KEY_STRETCHES[clef]
        .map(parsePitchedNote)
        .filter((first) => keysFrom(first).some((key) => inSteps(key, clef, range)));
      const first = pickVaried(state, stretches, (f) => `stretch:${clef}${toScientificPitch(f)}`);
      const keys = keysFrom(first);
      const note = drawNote(
        state,
        keys.filter((key) => inSteps(key, clef, range)),
      );
      const minimap = !keys.some((key) => midiOf(key) === MIDDLE_C);
      const keyboard = {
        first,
        whiteKeys: KEY_COUNT,
        labels: false,
        lit: [midiOf(note)],
        ...(minimap ? { minimap } : {}),
      };
      return placeOn(state, clef, range, { type: 'key', keyboard }, [staffPosition(note, clef).step]);
    },
  };
}

/** PV: "Ponha a nota logo acima (abaixo) desta", both inside the staff. */
const PV: Family = {
  id: 'PV',
  game: 'place',
  draw: ({ state }) => {
    const clef = clefFor(state, 'PV');
    const up = half(state, 'stepUp');
    const note = drawNote(state, notesOn(clef, up ? { minStep: 1, maxStep: 8 } : { minStep: 0, maxStep: 7 }));
    const reference = diatonicShift(note, up ? -1 : 1);
    const prompt: PlacePrompt = { type: 'step', direction: up ? 'up' : 'down', reference };
    return placeOn(state, clef, INSIDE_9, prompt, [staffPosition(note, clef).step]);
  },
};

/** PNR: "Ponha o Lá em cima da pauta": the name and the side tell one exact place. */
const PNR: Family = {
  id: 'PNR',
  game: 'place',
  draw: ({ state }) => {
    const clef = clefFor(state, 'PNR');
    const side = evenly<Side>(state, 'side', ['above', 'below']);
    const note = drawNote(
      state,
      OUTSIDE_STEP[side].map((step) => noteAtStep(step, clef)),
    );
    const prompt: PlacePrompt = { type: 'note', letter: note.note.letter, side };
    return placeOn(state, clef, ALL_17, prompt, [staffPosition(note, clef).step]);
  },
};

/** TRA: "Escreva esta mesma nota na outra clave", A3–E4; 2 to each clef in 4. */
const TRA: Family = {
  id: 'TRA',
  game: 'place',
  draw: ({ state }) => {
    const clef = clefFor(state, 'TRA');
    const reference = drawNote(state, ON_BOTH_CLEFS);
    const { step } = staffPosition(reference, clef);
    return placeOn(state, clef, ALL_17, { type: 'otherClef', reference }, [step]);
  },
};

// ---- T4.7 Leia e toque

/** A stretch of the keyboard, by its first white key. */
interface Stretch {
  readonly first: PitchedNote;
  readonly whiteKeys: number;
}
const keysOf = ({ first, whiteKeys }: Stretch) => Array.from({ length: whiteKeys }, (_, i) => diatonicShift(first, i));
const viewOf = (stretch: Stretch): KeyboardView => ({
  first: stretch.first,
  whiteKeys: stretch.whiteKeys,
  labels: false,
  lit: [],
  ...(keysOf(stretch).some((key) => midiOf(key) === MIDDLE_C) ? {} : { minimap: true }),
});

/** What a level of T4.7 reads and where it plays: the clefs, their notes and stretches, the moves of its melodies. */
interface ReadAndTouch {
  readonly clefs: readonly Clef[];
  readonly pool: Readonly<Partial<Record<Clef, readonly PitchedNote[]>>>;
  readonly stretches: Readonly<Partial<Record<Clef, readonly Stretch[]>>>;
  /** Places from one note of a melody to the next. */
  readonly moves: readonly number[];
}

const stretch = (first: string, whiteKeys: number): Stretch => ({ first: parsePitchedNote(first), whiteKeys });
const O10_TOUCH: ReadAndTouch = {
  clefs: ['bass'],
  pool: { bass: notesBetween('G2', 'F3') },
  stretches: { bass: [stretch('F2', 8)] },
  moves: [-1, 0, 1],
};
const O11_TOUCH: ReadAndTouch = {
  clefs: ['treble', 'bass'],
  pool: { bass: notesBetween('C2', 'E4'), treble: notesBetween('A3', 'C6') },
  stretches: { bass: [stretch('C2', 15), stretch('C3', 15)], treble: [stretch('C3', 15), stretch('C4', 15)] },
  moves: [-2, -1, 0, 1, 2],
};

/** The clef, then the stretch (among those with notes of the level), then its notes of the level. */
function placeToTouch(state: DrawState, level: ReadAndTouch, family: string, enough = 1) {
  const clef = level.clefs.length === 1 ? level.clefs[0]! : clefFor(state, family);
  const pool = level.pool[clef]!;
  const onIt = (s: Stretch) => keysOf(s).filter((key) => inPool(pool, key));
  const stretches = level.stretches[clef]!.filter((s) => onIt(s).length >= enough);
  const chosen = pickVaried(state, stretches, (s) => `stretch:${clef}${toScientificPitch(s.first)}`);
  return { clef, stretch: chosen, notes: onIt(chosen) };
}

/**
 * Two distinct notes of the pool and the one to tap: the higher (up) or the lower. Any distance,
 * neighbours too (decision of 18/12: "alturas distintas", close comparisons not left out).
 */
function distinctPair(state: DrawState, pool: readonly PitchedNote[], direction: 'up' | 'down') {
  const [low, high] = shuffle(state.random, [
    ...pool.flatMap((a, i) => pool.slice(i + 1).map((b) => [a, b] as const)),
  ])[0]!;
  const right = direction === 'up' ? high : low;
  const other = direction === 'up' ? low : high;
  return { right, notes: half(state, 'rightFirst') ? [right, other] : [other, right] };
}

/** LOC: a note on the staff, its exact key. */
function loc(level: ReadAndTouch): Family {
  return {
    id: 'LOC',
    game: 'find',
    draw: ({ state }): FindQuestion => {
      const { clef, stretch: s, notes } = placeToTouch(state, level, 'LOC');
      const note = drawNote(state, notes);
      return {
        kind: 'find',
        index: state.index,
        keyboard: viewOf(s),
        prompt: { type: 'staff', note, ...signOf(clef) },
        taps: 1,
        targets: [midiOf(note)],
        octaveIsPartial: true,
      };
    },
  };
}

/** CMP-I: two different notes on the staff, "toque a mais grave" or "a mais aguda", evenly. */
function cmpI(level: ReadAndTouch): Family {
  return {
    id: 'CMP-I',
    game: 'find',
    draw: ({ state }): FindQuestion => {
      const { clef, stretch: s, notes } = placeToTouch(state, level, 'CMP-I', 2);
      const direction = evenly(state, 'cmpI', ['down', 'up'] as const);
      const { notes: pair, right } = distinctPair(state, notes, direction);
      return {
        kind: 'find',
        index: state.index,
        keyboard: viewOf(s),
        prompt: { type: 'staffPair', notes: pair, direction, ...signOf(clef) },
        taps: 1,
        targets: [midiOf(right)],
        octaveIsPartial: true,
      };
    },
  };
}

/** 3 or 4 notes of the pool, each one `moves` places from the one before; never one note only. */
function melody(state: DrawState, pool: readonly PitchedNote[], moves: readonly number[]): PitchedNote[] {
  const length = evenly(state, 'seqLength', [3, 4]);
  for (let tries = 0; tries < 300; tries++) {
    const notes = [pick(state.random, pool)];
    while (notes.length < length) notes.push(diatonicShift(notes.at(-1)!, pick(state.random, moves)));
    const oneNote = notes.every((n) => diatonicIndex(n) === diatonicIndex(notes[0]!));
    if (!oneNote && notes.every((n) => inPool(pool, n))) return notes;
  }
  throw new Error('no melody in the pool');
}

/**
 * SEQ: 1 nominal (the names, as SEQ-N) and 2 on the keyboard (the keys in order, the exact
 * pitch) a round; the notes of one on the keyboard shown.
 */
/** SEQ of a round: 1 by name and 2 on the keys; in the O14 review, on the keys only. */
const SEQ_KINDS = ['nominal', 'keys', 'keys'] as const;

function seq(level: ReadAndTouch, kinds: readonly ('nominal' | 'keys')[] = SEQ_KINDS): Family {
  return {
    id: 'SEQ',
    game: 'sequence',
    draw: ({ state }): SequenceQuestion | KeySequenceQuestion => {
      const { clef, stretch: s, notes: onKeys } = placeToTouch(state, level, 'SEQ', 3);
      const notes = melody(state, onKeys, level.moves);
      if (evenly(state, 'seqKind', kinds) === 'nominal') {
        return namesInOrder(state, clef, notes);
      }
      return {
        kind: 'keySequence',
        index: state.index,
        ...signOf(clef),
        notes,
        keyboard: viewOf(s),
        targets: notes.map(midiOf),
      };
    },
  };
}

/** 5 targets above the staff and 5 below, over the 10 questions. */
const fiveAndFive = (random: Random) =>
  shuffle(random, [...Array<Side>(5).fill('above'), ...Array<Side>(5).fill('below')]);

// ---- T4.8 Ouça nas duas claves (O12)

/**
 * Melodies on one clef: the staff and the ledger lines toward the Dó central. The bass stops at
 * Sol2 until the low sounds are checked on phones (`audibilityValidationPending`).
 */
export const AUDIO_POOL: Readonly<Record<Clef, readonly PitchedNote[]>> = {
  treble: notesBetween('C4', 'G5'),
  bass: notesBetween('G2', 'C4'),
};
/** Steps between the notes of a melody: neighbours or the same note. */
const AUDIO_STEPS = [-1, 0, 1] as const;

/** The notes on the piano, one by one, same length and force (no accent tells the answer). */
const melodySound = (notes: readonly PitchedNote[]): Sound => ({
  events: notes.map((n, i) => ({
    at: i * 0.6,
    duration: 0.57,
    gain: 0.8,
    pitch: toScientificPitch(n),
    instrument: 'piano' as const,
  })),
});

/**
 * Where two melodies of the same start part: on the 2nd note; on the 3rd (the two first notes
 * the same); or on the 3rd, meeting again on the last (4 notes).
 */
type Split = 'second' | 'third' | 'thirdSameEnd';

/** Continues `notes` to `length` inside the pool, by neighbours or repetitions. */
function continueWalk(state: DrawState, pool: readonly PitchedNote[], notes: PitchedNote[], length: number) {
  while (notes.length < length) {
    const next = pool.filter((n) =>
      AUDIO_STEPS.some((step) => diatonicIndex(n) - diatonicIndex(notes.at(-1)!) === step),
    );
    notes.push(pick(state.random, next));
  }
  return notes;
}
const oneNoteOnly = (notes: readonly PitchedNote[]) => notes.every((n) => midiOf(n) === midiOf(notes[0]!));

/**
 * Two melodies of 3–4 notes with the same first note and length, different in their heights
 * (never only in the clef), parting where `split` says.
 */
function twoMelodies(state: DrawState, pool: readonly PitchedNote[], split: Split) {
  const length = split === 'thirdSameEnd' ? 4 : evenly(state, 'audioLength', [3, 4]);
  const common = split === 'second' ? 1 : 2;
  for (let tries = 0; tries < 500; tries++) {
    const right = continueWalk(state, pool, [pick(state.random, pool)], length);
    const other = continueWalk(state, pool, right.slice(0, common), length);
    const parts = midiOf(other[common]!) !== midiOf(right[common]!);
    const ends = midiOf(other.at(-1)!) === midiOf(right.at(-1)!);
    if (!parts || oneNoteOnly(right) || oneNoteOnly(other)) continue;
    if ((split === 'thirdSameEnd') !== ends) continue;
    return { right, other };
  }
  throw new Error('no two melodies in the pool');
}

const staffOption = (value: readonly PitchedNote[], clef: Clef): ListenOption => ({
  kind: 'staff',
  value,
  clefSign: clef,
});

/** The 4 AP of a round: one on each clef, two with the staves on different clefs. */
type ApKind = 'treble' | 'bass' | 'mixedTreble' | 'mixedBass';

/**
 * AP: "Qual pauta mostra esta melodia?" The melody sounds; two staves, same first note and
 * length. One AP on the treble clef, one on the bass clef, two with a staff on each clef (only
 * Lá3–Mi4), the right one on the treble once and on the bass once. Two part on the 3rd note,
 * one of them meeting again on the last; the others on the 2nd. The staves never sound before
 * the answer.
 */
const AP: Family = {
  id: 'AP',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  // reading the staves (C08) and the movement heard (C02). Never C07: the two melodies start on
  // the same height and part by their movement, so no item needs the register told apart; two
  // clefs alone are not enough (decision of 18/12)
  evidence: () => ['C08', 'C02'],
  draw: ({ state, want }): ListenQuestion => {
    const kind = evenly<ApKind>(state, 'apKind', ['treble', 'bass', 'mixedTreble', 'mixedBass']);
    const split = evenly<Split>(state, 'apSplit', ['thirdSameEnd', 'third', 'second', 'second']);
    const mixed = kind === 'mixedTreble' || kind === 'mixedBass';
    const rightClef: Clef = kind === 'treble' || kind === 'mixedTreble' ? 'treble' : 'bass';
    const otherClef: Clef = mixed ? (rightClef === 'treble' ? 'bass' : 'treble') : rightClef;
    const { right, other } = twoMelodies(state, mixed ? ON_BOTH_CLEFS : AUDIO_POOL[rightClef], split);
    const staves = [staffOption(other, otherClef)];
    staves.splice(want, 0, staffOption(right, rightClef));
    return {
      kind: 'listen',
      index: state.index,
      prompt: 'clefMelody',
      sounds: [melodySound(right)],
      options: staves,
      correctIndex: want,
    };
  },
};

/**
 * PA: "Qual som é a melodia desta pauta?" A staff (never played before the answer) and two
 * sounds of the same first note and length; 2 on one clef and 1 on the other, the extra one
 * alternating by round. The sounds play as often as wanted.
 */
const PA: Family = {
  id: 'PA',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  evidence: () => ['C08', 'C02'],
  draw: ({ state, want, round }): ListenQuestion => {
    const clef = evenlyByRound<Clef>(state, 'paClef', ['treble', 'bass'], round);
    const split = evenly<Split>(state, 'paSplit', ['second', 'third', 'thirdSameEnd']);
    const { right, other } = twoMelodies(state, AUDIO_POOL[clef], split);
    const sounds = [melodySound(other)];
    sounds.splice(want, 0, melodySound(right));
    return {
      kind: 'listen',
      index: state.index,
      prompt: 'soundOfStaff',
      sounds,
      options: (['sound1', 'sound2'] as const).map((value) => ({ kind: 'text', value })),
      correctIndex: want,
      written: right,
      clefSign: clef,
    };
  },
};

/** AR's answers, low to high ("uma ordem só por tela"). */
const AR_ANSWERS = ['secondLower', 'equal', 'secondHigher'] as const;

/**
 * AR: the written note sounds, then another one, hidden: lower, the same or higher? A neighbour
 * or the same note; one of each in a round. The clefs 2–1, the extra one alternating by round.
 * The written note sounds, so reading is not needed: C01, not C08.
 */
const AR: Family = {
  id: 'AR',
  game: 'listen',
  options: 3,
  modality: 'auditory',
  evidence: () => ['C01'],
  draw: ({ state, want, round }): ListenQuestion => {
    const clef = evenlyByRound<Clef>(state, 'arClef', ['treble', 'bass'], round);
    const step = want - 1;
    const pool = AUDIO_POOL[clef];
    const reference = drawNote(
      state,
      pool.filter((n) => inPool(pool, diatonicShift(n, step))),
    );
    const second = diatonicShift(reference, step);
    return {
      kind: 'listen',
      index: state.index,
      prompt: 'secondToWritten',
      sounds: [
        {
          events: [
            { at: 0, duration: 1, gain: 0.8, pitch: toScientificPitch(reference), instrument: 'piano' },
            { at: 1.5, duration: 1.2, gain: 0.8, pitch: toScientificPitch(second), instrument: 'piano' },
          ],
        },
      ],
      options: AR_ANSWERS.map((value) => ({ kind: 'text', value })),
      correctIndex: want,
      written: [reference, second],
      clefSign: clef,
      shown: 1,
    };
  },
};

// ---- levels

/**
 * SEQ: by name, C06; on the keys, the exact keys (C07) and the movement seen on the staff (C02,
 * a visual evidence, never an auditory one).
 */
const seqEvidence = (q: TrailQuestion): readonly string[] => (q.kind === 'keySequence' ? ['C07', 'C02'] : ['C06']);

const AROUND_FA = notesBetween('D3', 'G3');
const T42_N1 = notesBetween('C3', 'A3');
const T42_N2 = notesBetween('G2', 'A3');
const T43 = { below: notesBetween('A3', 'D4'), above: notesBetween('G5', 'C6') };
const T44 = { below: notesBetween('C2', 'F2'), above: notesBetween('B3', 'E4') };

function outsideLevel(objective: string, clef: Clef, sides: Record<Side, readonly PitchedNote[]>): LevelSpec {
  const pool = [...sides.below, ...sides.above];
  return {
    objective,
    objectiveCompetencies: ['C08', 'C06'],
    // SUP evidences C08 only (decision of 18/12)
    evidencedByAll: ['C08'],
    recipe: [
      { family: withEvidence(nom(clef, pool, sides), ['C06']), id: 'NOM', count: 4 },
      { family: sup(clef), id: 'SUP', count: 3 },
      { family: withEvidence(err(clef, pool, sides), ['C06']), id: 'ERR', count: 3 },
    ],
    prepare: (random) => fiveAndFive(random),
  };
}

/** The levels of T4 in version 2.0 built so far, part by part. */
// ---- T4.9 Revisão (O13, O14)

/** The competencies of each objective of T4, as the sheet lists them (a test checks the levels). */
export const T4_OBJECTIVE_COMPETENCIES: Readonly<Record<string, readonly string[]>> = {
  'T4-O01': ['C08', 'C06'],
  'T4-O02': ['C08', 'C06'],
  'T4-O03': ['C08', 'C02', 'C06'],
  'T4-O04': ['C08', 'C06'],
  'T4-O05': ['C08', 'C06'],
  'T4-O06': ['C08', 'C06'],
  'T4-O07': ['C07', 'C08'],
  'T4-O08': ['C09', 'C08', 'C07'],
  'T4-O09': ['C09', 'C08', 'C07'],
  'T4-O10': ['C08', 'C07', 'C06', 'C02'],
  'T4-O11': ['C08', 'C07', 'C06', 'C02'],
  'T4-O12': ['C01', 'C02', 'C08', 'C07'],
};

/**
 * A review question keeps what its family evidences in its own part (the table of 18/12), its
 * modality, its objective of origin and the review's objective. The sides of the ledger-line
 * families (O04/O05) are drawn for each question, above or below.
 */
const reviewSides = (random: Random, slots: readonly { readonly id: string }[]) =>
  slots.map(() => pick(random, ['above', 'below'] as const));

const C08_C06 = ['C08', 'C06'];

function reviewLevel(objective: string, recipe: LevelSpec['recipe']): LevelSpec {
  return {
    objective,
    // "revisão dos objetivos de origem": each question keeps the list of its origin
    objectiveCompetencies: [],
    originCompetencies: T4_OBJECTIVE_COMPETENCIES,
    evidencedByAll: [],
    recipe,
    prepare: reviewSides,
  };
}

/** O13: R13 coverage 1–2–1–1–1–1–1–2 over T4.1–T4.8; SEQ-N by name; no stems. */
const O13 = reviewLevel('T4-O13', [
  { family: withEvidence(CLV, ['C08']), id: 'CLV', count: 1, origin: 'T4-O01' },
  { family: withEvidence(nom('bass', T42_N1), C08_C06), id: 'NOM', count: 1, origin: 'T4-O02' },
  { family: withEvidence(seqNames('bass', T42_N2), C08_C06), id: 'SEQ-N', count: 1, origin: 'T4-O03' },
  { family: withEvidence(sup('treble'), ['C08']), id: 'SUP', count: 1, origin: 'T4-O04' },
  {
    family: withEvidence(nom('bass', [...T44.below, ...T44.above], T44), C08_C06),
    id: 'NOM',
    count: 1,
    origin: 'T4-O05',
  },
  { family: withEvidence(EQ, ['C07', 'C08']), id: 'EQ', count: 1, origin: 'T4-O07' },
  { family: withEvidence(kp(INSIDE_9), ['C09', 'C07']), id: 'KP', count: 1, origin: 'T4-O08' },
  { family: withEvidence(loc(O10_TOUCH), ['C08', 'C07']), id: 'LOC', count: 1, origin: 'T4-O10' },
  { family: AP, id: 'AP', count: 1, origin: 'T4-O12' },
  { family: PA, id: 'PA', count: 1, origin: 'T4-O12' },
]);

/** O14: R14 coverage 1–1–1–1–2–1–1–2 over T4.1–T4.8; SEQ on the keys; EQ and TRA keep the height. */
const O14 = reviewLevel('T4-O14', [
  { family: withEvidence(ref('bass', 'F3', AROUND_FA), C08_C06), id: 'REF', count: 1, origin: 'T4-O01' },
  { family: withEvidence(err('bass', T42_N2), C08_C06), id: 'ERR', count: 1, origin: 'T4-O03' },
  {
    family: withEvidence(nom('treble', [...T43.below, ...T43.above], T43), C08_C06),
    id: 'NOM',
    count: 1,
    origin: 'T4-O04',
  },
  { family: withEvidence(sup('bass'), ['C08']), id: 'SUP', count: 1, origin: 'T4-O05' },
  { family: withEvidence(PAR_N, C08_C06), id: 'PAR-N', count: 1, origin: 'T4-O06' },
  { family: withEvidence(EQ, ['C07', 'C08']), id: 'EQ', count: 1, origin: 'T4-O07' },
  { family: withEvidence(TRA, ['C09', 'C08', 'C07']), id: 'TRA', count: 1, origin: 'T4-O09' },
  { family: withEvidence(seq(O11_TOUCH, ['keys']), ['C08', 'C07', 'C02']), id: 'SEQ', count: 1, origin: 'T4-O11' },
  { family: AP, id: 'AP', count: 1, origin: 'T4-O12' },
  { family: AR, id: 'AR', count: 1, origin: 'T4-O12' },
]);

export const T4_V2: Readonly<Record<string, readonly LevelSpec[]>> = {
  'T4.1': [
    {
      objective: 'T4-O01',
      objectiveCompetencies: ['C08', 'C06'],
      // CLV evidences C08 only (decision of 18/12)
      evidencedByAll: ['C08'],
      recipe: [
        { family: withEvidence(nom('bass', AROUND_FA), ['C06']), id: 'NOM', count: 4 },
        { family: withEvidence(ref('bass', 'F3', AROUND_FA), ['C06']), id: 'REF', count: 2 },
        { family: CLV, id: 'CLV', count: 2 },
        { family: withEvidence(viz('bass', AROUND_FA), ['C06']), id: 'VIZ', count: 2 },
      ],
    },
  ],
  'T4.2': [
    {
      objective: 'T4-O02',
      objectiveCompetencies: ['C08', 'C06'],
      evidencedByAll: ['C08', 'C06'],
      recipe: [
        { family: nom('bass', T42_N1), id: 'NOM', count: 4 },
        { family: viz('bass', T42_N1), id: 'VIZ', count: 3 },
        { family: err('bass', T42_N1), id: 'ERR', count: 3 },
      ],
    },
    {
      objective: 'T4-O03',
      // "C08; C02/C06 conforme item": C02/C06 per family, by the table approved on 18/12
      objectiveCompetencies: ['C08', 'C02', 'C06'],
      evidencedByAll: ['C08'],
      recipe: [
        { family: withEvidence(nom('bass', T42_N2), ['C06']), id: 'NOM', count: 4 },
        { family: withEvidence(rel('bass', T42_N2), ['C02']), id: 'REL', count: 2 },
        { family: withEvidence(seqNames('bass', T42_N2), ['C06']), id: 'SEQ-N', count: 2 },
        { family: withEvidence(err('bass', T42_N2), ['C06']), id: 'ERR', count: 2 },
      ],
    },
  ],
  'T4.3': [outsideLevel('T4-O04', 'treble', T43)],
  'T4.4': [outsideLevel('T4-O05', 'bass', T44)],
  'T4.5': [
    {
      objective: 'T4-O06',
      objectiveCompetencies: ['C08', 'C06'],
      evidencedByAll: ['C08'],
      recipe: [
        { family: withEvidence(PAR_N, ['C06']), id: 'PAR-N', count: 4 },
        { family: withEvidence(NOM_BOTH, ['C06']), id: 'NOM', count: 4 },
        { family: CLV, id: 'CLV', count: 2 },
      ],
    },
    {
      objective: 'T4-O07',
      objectiveCompetencies: ['C07', 'C08'],
      evidencedByAll: ['C07', 'C08'],
      recipe: [
        { family: PAR_H, id: 'PAR-H', count: 4 },
        { family: EQ, id: 'EQ', count: 3 },
        { family: CMP_H, id: 'CMP-H', count: 3 },
      ],
    },
  ],
  'T4.6': [
    {
      objective: 'T4-O08',
      // "C09; C08/C07 conforme item": C08/C07 per family, by the table approved on 18/12
      objectiveCompetencies: ['C09', 'C08', 'C07'],
      evidencedByAll: ['C09'],
      recipe: [
        { family: PN, id: 'PN', count: 4 },
        { family: withEvidence(kp(INSIDE_9), ['C07']), id: 'KP', count: 3 },
        // the place relative to a note: no height read (decision of 18/12)
        { family: PV, id: 'PV', count: 3 },
      ],
    },
    {
      objective: 'T4-O09',
      objectiveCompetencies: ['C09', 'C08', 'C07'],
      evidencedByAll: ['C09'],
      recipe: [
        { family: withEvidence(PNR, ['C07']), id: 'PNR', count: 3 },
        { family: withEvidence(kp(ALL_17), ['C07']), id: 'KP', count: 3 },
        // C08 here differs from the matrix (C08 not in O08/O09): kept, to be harmonized in the docs
        { family: withEvidence(TRA, ['C08', 'C07']), id: 'TRA', count: 4 },
      ],
    },
  ],
  'T4.7': [
    {
      objective: 'T4-O10',
      // "C08; C07/C06/C02 conforme item": C07/C06/C02 per family, by the table approved on 18/12
      objectiveCompetencies: ['C08', 'C07', 'C06', 'C02'],
      evidencedByAll: ['C08'],
      recipe: [
        { family: withEvidence(loc(O10_TOUCH), ['C07']), id: 'LOC', count: 5 },
        { family: withEvidence(cmpI(O10_TOUCH), ['C07']), id: 'CMP-I', count: 2 },
        { family: withEvidence(seq(O10_TOUCH), seqEvidence), id: 'SEQ', count: 3 },
      ],
    },
    {
      objective: 'T4-O11',
      objectiveCompetencies: ['C08', 'C07', 'C06', 'C02'],
      evidencedByAll: ['C08'],
      recipe: [
        { family: withEvidence(loc(O11_TOUCH), ['C07']), id: 'LOC', count: 4 },
        { family: withEvidence(cmpI(O11_TOUCH), ['C07']), id: 'CMP-I', count: 3 },
        { family: withEvidence(seq(O11_TOUCH), seqEvidence), id: 'SEQ', count: 3 },
      ],
    },
  ],
  'T4.8': [
    {
      objective: 'T4-O12',
      // "C01/C02/C08/C07 conforme item": each family by what it asks (AP, PA, AR)
      objectiveCompetencies: ['C01', 'C02', 'C08', 'C07'],
      evidencedByAll: [],
      recipe: [
        { family: AP, id: 'AP', count: 4 },
        { family: PA, id: 'PA', count: 3 },
        { family: AR, id: 'AR', count: 3 },
      ],
    },
  ],
  'T4.9': [O13, O14],
};

export { OUTSIDE, OUTSIDE_STEP };
