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
 * - sequences may repeat a note; ~ with one name right or more (not all).
 */
import {
  type Clef,
  type Letter,
  type PitchedNote,
  diatonicIndex,
  diatonicShift,
  noteAtStep,
  parsePitchedNote,
  toScientificPitch,
} from '@clube/theory';
import { evenly, pickVaried } from '../drawing';
import type { Movement, OutsidePlace, SequenceQuestion, StaffQuestion, StaffTextQuestion } from '../keyboard/questions';
import { type Random, pick, randomInt, shuffle } from '../random';
import { balancedPositions } from '../recipe';
import type { Family, LevelSpec } from '../v2/rounds';
import { drawNote, notesBetween, staffText } from './t3';
import { CLEF_STEPS, signOf, spotName, staffName } from './t4';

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
      const answer = notes.map((n) => n.note.letter);
      // a plausible extra card: a neighbour name the melody does not use
      const extra = shuffle(
        state.random,
        notes.flatMap((n) => [diatonicShift(n, -1), diatonicShift(n, 1)]).map((n) => n.note.letter),
      ).find((letter) => !answer.includes(letter))!;
      return {
        kind: 'sequence',
        index: state.index,
        ...signOf(clef),
        notes,
        cards: shuffle(state.random, [...answer, extra]),
        answer,
        partialFromOne: true,
      };
    },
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

/** 5 targets above the staff and 5 below, over the 10 questions. */
const fiveAndFive = (random: Random) =>
  shuffle(random, [...Array<Side>(5).fill('above'), ...Array<Side>(5).fill('below')]);

// ---- levels

const AROUND_FA = notesBetween('D3', 'G3');
const T42_N1 = notesBetween('C3', 'A3');
const T42_N2 = notesBetween('G2', 'A3');
const T43 = { below: notesBetween('A3', 'D4'), above: notesBetween('G5', 'C6') };
const T44 = { below: notesBetween('C2', 'F2'), above: notesBetween('B3', 'E4') };

function outsideLevel(objective: string, clef: Clef, sides: Record<Side, readonly PitchedNote[]>): LevelSpec {
  const pool = [...sides.below, ...sides.above];
  return {
    objective,
    competencies: ['C08', 'C06'],
    recipe: [
      { family: nom(clef, pool, sides), id: 'NOM', count: 4 },
      { family: sup(clef), id: 'SUP', count: 3 },
      { family: err(clef, pool, sides), id: 'ERR', count: 3 },
    ],
    prepare: (random) => fiveAndFive(random),
  };
}

/** The levels of T4 in version 2.0 built so far, part by part. */
export const T4_V2: Readonly<Record<string, readonly LevelSpec[]>> = {
  'T4.1': [
    {
      objective: 'T4-O01',
      competencies: ['C08', 'C06'],
      recipe: [
        { family: nom('bass', AROUND_FA), id: 'NOM', count: 4 },
        { family: ref('bass', 'F3', AROUND_FA), id: 'REF', count: 2 },
        { family: CLV, id: 'CLV', count: 2 },
        { family: viz('bass', AROUND_FA), id: 'VIZ', count: 2 },
      ],
    },
  ],
  'T4.2': [
    {
      objective: 'T4-O02',
      competencies: ['C08', 'C06'],
      recipe: [
        { family: nom('bass', T42_N1), id: 'NOM', count: 4 },
        { family: viz('bass', T42_N1), id: 'VIZ', count: 3 },
        { family: err('bass', T42_N1), id: 'ERR', count: 3 },
      ],
    },
    {
      objective: 'T4-O03',
      // "C08; C02/C06 conforme item": per item it comes with the evidence data of the questions
      competencies: ['C08', 'C02', 'C06'],
      recipe: [
        { family: nom('bass', T42_N2), id: 'NOM', count: 4 },
        { family: rel('bass', T42_N2), id: 'REL', count: 2 },
        { family: seqNames('bass', T42_N2), id: 'SEQ-N', count: 2 },
        { family: err('bass', T42_N2), id: 'ERR', count: 2 },
      ],
    },
  ],
  'T4.3': [outsideLevel('T4-O04', 'treble', T43)],
  'T4.4': [outsideLevel('T4-O05', 'bass', T44)],
};

export { OUTSIDE, OUTSIDE_STEP };
