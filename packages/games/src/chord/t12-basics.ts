/**
 * T12.1 (what a chord, a triad and its parts are) and T12.2 (letters and the sign of the root).
 */
import {
  type Letter,
  LETTERS,
  midiOf,
  type Note,
  pitchedNote,
  type PitchedNote,
  parseNote,
  TRIAD_PARTS,
  type TriadPart,
} from '@clube/theory';
import { type DrawState, evenly, leastUsed, one, pickNew } from '../drawing';
import type { KeyPairsQuestion } from '../keysig/questions';
import { listenQuestion } from '../listen/listen-question';
import type { ListenOption } from '../listen/questions';
import { nameOf } from '../pitch/names';
import type { NoteName } from '../pitch/questions';
import { shuffle } from '../random';
import { scaleSequence } from '../scale/scale-sequence';
import type { ScaleItem } from '../scale/questions';
import type { Family } from '../v2/rounds';
import type { ChordVisual, ChordWord } from './questions';
import { chordSound } from './sounds';
import { choice, family, lightning, names, PART_WORDS, word } from './t12-common';
import {
  clefFor,
  firstOf,
  layOut,
  listed,
  nameOfNote,
  namesOrStaff,
  nearNames,
  nextTriad,
  onStaff,
  type Pool,
} from './triads';

/** The triads written without a sign, of the qualities given. */
const naturalOnly = (pool: Pool): Pool =>
  pool.filter((t) => [t.root, ...listed(t).map((p) => p.note)].every((n) => n.accidental === 0));

// ---- T12.1

/** Which two notes of a triad are heard as an interval: the root and the third, or the root and the fifth. */
const TWO = [1, 2] as const;
/** Places of three notes that do not stack in thirds, by steps from the lowest. */
const NOT_STACKED = [
  [0, 1, 4],
  [0, 3, 4],
] as const;

/** TR01: two or three notes, together or one by one: the drawing of what is heard. */
export const TR01 = (pool: Pool): Family =>
  family(
    'TR01',
    'listen',
    ({ state, want }) => {
      const shape = evenly(state, 'TR01:shape', ['two', 'block', 'arpeggio'] as const);
      const triad = nextTriad(state, 'TR01', naturalOnly(pool));
      const octave = one(state, [3, 4]);
      const notes = layOut(triad, 0, octave).map(midiOf);
      const upper = evenly(state, 'TR01:upper', TWO);
      // the drawing of three notes that is not the answer may be of notes that are not thirds apart
      const other = one(state, [[0, 2, 4], ...NOT_STACKED]);
      const drawing = (value: readonly number[], together: boolean): ListenOption => ({
        kind: 'attacks',
        value,
        together,
      });
      const drawings = {
        two: drawing([0, upper * 2], true),
        block: drawing(shape === 'block' ? [0, 2, 4] : other, true),
        arpeggio: drawing(shape === 'arpeggio' ? [0, 2, 4] : other, false),
      };
      const heard = shape === 'two' ? [notes[0]!, notes[upper]!] : notes;
      const wrong = (['two', 'block', 'arpeggio'] as const).filter((s) => s !== shape).map((s) => drawings[s]);
      const options = shuffle(state.random, wrong);
      options.splice(want, 0, drawings[shape]);
      return listenQuestion(
        state,
        'soundsAndTime',
        [chordSound(heard, shape === 'arpeggio' ? 'arpeggio' : 'block')],
        options,
        want,
      );
    },
    3,
  );

/** Two notes above the lowest one, in steps, that no order puts in thirds. */
const NO_THIRDS = [
  [1, 4],
  [3, 4],
  [2, 3],
  [1, 3],
] as const;

/** TR02: the one group of three names that stacks in thirds, two others on the same lowest note. */
export const TR02 = (pool: Pool): Family =>
  family(
    'TR02',
    'lightning',
    (input) => {
      const { state } = input;
      const right = listed(nextTriad(state, 'TR02', naturalOnly(pool)));
      const low = LETTERS.indexOf(right[0]!.note.letter) + right[0]!.octave * 7;
      const natural = (at: number) => pitchedNote(LETTERS[at % 7]!, Math.floor(at / 7));
      const wrong = firstOf(state, 2, NO_THIRDS).map(([a, b]) => [right[0]!, natural(low + a), natural(low + b)]);
      return choice(input, 'stacksInThirds', names(right), wrong.map(names));
    },
    3,
  );

const ATTACK_WORDS = ['twoTogether', 'twoInARow', 'threeTogether', 'threeInARow'] as const;

/** TR03: points in time to describe: how many notes, and if they start together. */
export const TR03: Family = family(
  'TR03',
  'lightning',
  (input) => {
    const { state } = input;
    const said: ChordWord = evenly(state, 'TR03:said', ATTACK_WORDS);
    const together = said === 'twoTogether' || said === 'threeTogether';
    const count = said === 'twoTogether' || said === 'twoInARow' ? 2 : 3;
    // the heights change, never the description: from the lowest when together, in any order in a row
    const heights = pickNew(
      state,
      HEIGHTS.filter((h) => h.length === count && (!together || isRising(h))),
      (h) => `TR03:${h.join()}`,
    );
    const wrong = firstOf(
      state,
      2,
      ATTACK_WORDS.filter((w) => w !== said),
    );
    return choice(input, 'presentation', word(said), wrong.map(word), {
      visual: { type: 'attacks', heights, together },
    });
  },
  3,
);

const isRising = (h: readonly number[]) => h.every((v, i) => i === 0 || v > h[i - 1]!);
/** Heights of two and three points, from 0 to 4 steps, all different. */
const HEIGHTS: readonly (readonly number[])[] = [
  ...[1, 2, 3, 4].flatMap((n) => [
    [0, n],
    [n, 0],
  ]),
  ...[
    [0, 2, 4],
    [0, 1, 4],
    [0, 3, 4],
    [0, 1, 2],
    [0, 1, 3],
  ].flatMap((h) => [h, [...h].reverse(), [h[1]!, h[2]!, h[0]!]]),
];

const naturalTriads = (pool: Pool): Pool => naturalOnly(pool).filter((t) => t.quality !== 'dim');

/** TR04: the note outlined is the root, the third or the fifth. */
export const TR04 = (pool: Pool): Family =>
  family(
    'TR04',
    'lightning',
    (input) => {
      const { state, want } = input;
      const shown = namesOrStaff(state, 'TR04', nextTriad(state, 'TR04', naturalTriads(pool)));
      return lightning(input, 'markedPart', PART_WORDS, want, { visual: { ...shown, marked: want } });
    },
    3,
    true,
  );

/** The seven names without a sign, as cards. */
const LETTER_BANK: readonly ScaleItem[] = LETTERS.map((letter) => ({ kind: 'name', note: pitchedNote(letter, 4) }));
const letterItem = (n: Note) => LETTER_BANK[LETTERS.indexOf(n.letter)]!;

/** TR05: the third and the fifth above a root, by the names without signs (the quality is not asked). */
export const TR05 = (pool: Pool): Family =>
  family('TR05', 'sequence', ({ state }) => {
    const [root, third, fifth] = listed(nextTriad(state, 'TR05', naturalOnly(pool)));
    return scaleSequence(
      state,
      {
        ask: 'triadLetters',
        direction: 'up',
        slots: [{ kind: 'name', note: root! }, null, null],
        bank: LETTER_BANK,
        reusable: true,
      },
      [letterItem(third!.note), letterItem(fifth!.note)],
    );
  });

/** TR06: the third or the fifth of a triad shown. */
export const TR06 = (pool: Pool): Family =>
  family(
    'TR06',
    'lightning',
    (input) => {
      const { state } = input;
      const part: TriadPart = evenly(state, 'TR06:part', ['third', 'fifth'] as const);
      const shown = namesOrStaff(state, 'TR06', nextTriad(state, 'TR06', naturalTriads(pool)));
      const right = shown.notes[TRIAD_PARTS.indexOf(part)]!;
      const other = shown.notes[part === 'third' ? 2 : 1]!;
      const at = LETTERS.indexOf(right.note.letter);
      const beside = [LETTERS[(at + 1) % 7]!, LETTERS[(at + 6) % 7]!];
      const wrong = [nameOf(other), ...beside.map((letter): NoteName => ({ letter, sign: 'none' }))];
      return choice(
        input,
        'noteOfPart',
        { kind: 'name', name: nameOf(right) },
        wrong.map((name) => ({ kind: 'name', name })),
        { visual: shown, part },
      );
    },
    4,
  );

// ---- T12.2

const natural = (letter: Letter): NoteName => ({ letter, sign: 'none' });

/** Three pairs of a name and its letter, both sides shuffled. */
export function noteLetters(state: DrawState, chosen: readonly NoteName[]): KeyPairsQuestion {
  const left = shuffle(state.random, chosen);
  const right = shuffle(state.random, chosen);
  return {
    kind: 'keyPairs',
    index: state.index,
    ask: 'noteLetters',
    left: left.map((name) => ({ kind: 'name', name })),
    right: right.map((name) => ({ kind: 'letter', name })),
    matches: left.map((name) => right.indexOf(name)),
  };
}

/** `count` values, each used least so far by the family, none twice in the question. */
function several<T extends string>(state: DrawState, id: string, values: readonly T[], count: number): T[] {
  const chosen: T[] = [];
  while (chosen.length < count)
    chosen.push(
      leastUsed(
        state,
        id,
        'note',
        values.filter((v) => !chosen.includes(v)),
      ),
    );
  return chosen;
}

/** TR07: three names and three letters. */
export const TR07: Family = family('TR07', 'pairs', ({ state }) =>
  noteLetters(state, several(state, 'TR07', LETTERS, 3).map(natural)),
);

/** TR08: the letter of a name. */
export const TR08: Family = family(
  'TR08',
  'lightning',
  (input) => {
    const { state } = input;
    const letter = leastUsed(state, 'TR08', 'note', LETTERS);
    const wrong = firstOf(
      state,
      3,
      LETTERS.filter((l) => l !== letter),
    );
    return choice(
      input,
      'letterOfNote',
      { kind: 'letter', name: natural(letter) },
      wrong.map((l) => ({ kind: 'letter', name: natural(l) })),
      { visual: { type: 'note', name: natural(letter) } },
    );
  },
  4,
);

/** TR09: the name of a letter. */
export const TR09: Family = family(
  'TR09',
  'lightning',
  (input) => {
    const { state } = input;
    const letter = leastUsed(state, 'TR09', 'note', LETTERS);
    const wrong = firstOf(
      state,
      3,
      LETTERS.filter((l) => l !== letter),
    );
    return choice(
      input,
      'noteOfLetter',
      { kind: 'name', name: natural(letter) },
      wrong.map((l) => ({ kind: 'name', name: natural(l) })),
      { visual: { type: 'letter', name: natural(letter) } },
    );
  },
  4,
);

/** The altered names read as letters: the ones of a black key but the two solved on the card (B♭, F♯). */
const ALTERED = ['C#', 'D#', 'G#', 'A#', 'Db', 'Eb', 'Gb', 'Ab'] as const;
/** The review starts from another card: all ten. */
const ALL_ALTERED = [...ALTERED, 'F#', 'Bb'] as const;

const alteredOf = (review: boolean): readonly string[] => (review ? ALL_ALTERED : ALTERED);

/** TR10: the name of a letter with its sign; one in four without a sign. */
export const TR10 = (review = false): Family =>
  family(
    'TR10',
    'lightning',
    (input) => {
      const { state } = input;
      const altered = evenly(state, 'TR10:altered', [true, true, true, false]);
      const note = parseNote(leastUsed(state, 'TR10', 'note', altered ? alteredOf(review) : LETTERS));
      const right: PitchedNote = { note, octave: 4 };
      return choice(
        input,
        'noteOfLetter',
        { kind: 'name', name: nameOf(right) },
        nearNames(state, right, 3).map((name) => ({ kind: 'name', name })),
        { visual: { type: 'letter', name: nameOf(right) } },
      );
    },
    4,
  );

/** TR11: the letter and the sign of a note written on the staff. */
export const TR11: Family = family(
  'TR11',
  'lightning',
  (input) => {
    const { state } = input;
    const note = parseNote(leastUsed(state, 'TR11', 'note', ALTERED));
    const clef = clefFor(state, 'TR11');
    const written = [2, 3, 4, 5].map((octave) => ({ note, octave })).filter((n) => onStaff(n, clef));
    const right = one(state, written);
    const visual: ChordVisual = { type: 'staff', clef, notes: [right] };
    return choice(
      input,
      'letterOfNote',
      { kind: 'letter', name: nameOf(right) },
      nearNames(state, right, 3).map((name) => ({ kind: 'letter', name })),
      { visual },
    );
  },
  4,
);

/** Names of the same key. */
const sameKey = (a: string, b: string) =>
  midiOf({ note: parseNote(a), octave: 4 }) === midiOf({ note: parseNote(b), octave: 4 });

/** TR12: three altered names and their letters: three letters, no two of the same key. */
export const TR12: Family = family('TR12', 'pairs', ({ state }) => {
  const chosen: string[] = [];
  while (chosen.length < 3) {
    const left = ALTERED.filter((n) => chosen.every((c) => c[0] !== n[0] && !sameKey(c, n)));
    chosen.push(leastUsed(state, 'TR12', 'note', left));
  }
  return noteLetters(
    state,
    chosen.map((n) => nameOfNote(parseNote(n))),
  );
});
