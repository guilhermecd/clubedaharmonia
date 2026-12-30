/**
 * T12.8: the root and the bass apart, the three states of a triad and the symbols with a bass. The
 * lowest note is only the bass: the root is read from the spelling.
 */
import {
  type Inversion,
  INVERSIONS,
  LETTERS,
  midiOf,
  sameNote,
  type Triad,
  TRIAD_PARTS,
  TRIAD_QUALITIES,
  triadNotes,
} from '@clube/theory';
import { type DrawState, evenly, one } from '../drawing';
import { keysOfView, keysView } from '../keyboard/windows';
import { nameOf } from '../pitch/names';
import type { NoteName } from '../pitch/questions';
import { shuffle } from '../random';
import { scaleSequence } from '../scale/scale-sequence';
import type { ScaleItem } from '../scale/questions';
import type { Family } from '../v2/rounds';
import type { ChordOption } from './questions';
import { choice, family, lightning, names, partOf, word } from './t12-common';
import {
  alteredBy,
  canonical,
  distinct,
  firstOf,
  layOut,
  listed,
  nameOfNote,
  namesOrStaff,
  nextTriad,
  ofQuality,
  type Pool,
  siblings,
  type Spacing,
  symbolOption,
} from './triads';

/** The next triad of a family, the four qualities in turn. */
const anyQuality = (state: DrawState, id: string, pool: Pool): Triad =>
  nextTriad(state, id, ofQuality(pool, evenly(state, `${id}:quality`, TRIAD_QUALITIES)));
const spacingFor = (state: DrawState, id: string): Spacing =>
  evenly(state, `${id}:spacing`, ['closed', 'open'] as const);
const inversionFor = (state: DrawState, id: string, among: readonly Inversion[] = INVERSIONS): Inversion =>
  evenly(state, `${id}:inversion`, among);

const nameOption = (name: NoteName): ChordOption => ({ kind: 'name', name });

/** TR46: the root of a triad in any state and spacing: its three notes, and a letter beside it. */
export const TR46 = (pool: Pool): Family =>
  family(
    'TR46',
    'lightning',
    (input) => {
      const { state } = input;
      const triad = anyQuality(state, 'TR46', pool);
      // the state where the lowest note is the root comes less: here it would answer by itself
      const inversion = inversionFor(state, 'TR46', [1, 2, 1, 2, 0]);
      const [, third, fifth] = triadNotes(triad);
      const outside = LETTERS.filter((letter) => triadNotes(triad).every((n) => n.letter !== letter));
      const wrong = [nameOfNote(third), nameOfNote(fifth), { letter: one(state, outside), sign: 'none' } as const];
      return choice(input, 'rootOfNotes', nameOption(nameOfNote(triad.root)), wrong.map(nameOption), {
        visual: namesOrStaff(state, 'TR46', triad, inversion, spacingFor(state, 'TR46')),
      });
    },
    4,
  );

/** TR47: the lowest note of a triad written, whatever it is in the chord. */
export const TR47 = (pool: Pool): Family =>
  family(
    'TR47',
    'lightning',
    (input) => {
      const { state } = input;
      const triad = anyQuality(state, 'TR47', pool);
      const inversion = inversionFor(state, 'TR47');
      const visual = namesOrStaff(state, 'TR47', triad, inversion, spacingFor(state, 'TR47'));
      const [bass, ...upper] = visual.notes.map(nameOf);
      return choice(input, 'bassOfNotes', nameOption(bass!), upper.map(nameOption), { visual });
    },
    3,
  );

/** TR48: the group with the same root and the same bass: only the notes above change place. */
export const TR48 = (pool: Pool): Family =>
  family(
    'TR48',
    'lightning',
    (input) => {
      const { state } = input;
      const triad = anyQuality(state, 'TR48', pool);
      const inversion = inversionFor(state, 'TR48');
      const shown = spacingFor(state, 'TR48');
      const other: Spacing = shown === 'closed' ? 'open' : 'closed';
      const bass = partOf(triad, TRIAD_PARTS[inversion]!);
      // another quality on the same bass, when there is one, and the same notes on another bass
      const changed = siblings(triad)
        .filter((s) => sameNote(partOf(s, TRIAD_PARTS[inversion]!), bass))
        .map((s) => listed(s, inversion, one(state, ['closed', 'open'])));
      const moved = INVERSIONS.filter((i) => i !== inversion).map((i) =>
        listed(triad, i, one(state, ['closed', 'open'])),
      );
      const wrong = [...firstOf(state, 1, changed, moved)];
      wrong.push(
        firstOf(
          state,
          1,
          moved.filter((m) => !wrong.includes(m)),
        )[0]!,
      );
      return choice(input, 'sameState', names(listed(triad, inversion, other)), wrong.map(names), {
        visual: { type: 'names', notes: listed(triad, inversion, shown) },
      });
    },
    3,
  );

const STATE_WORDS = (['rootPosition', 'firstInversion', 'secondInversion'] as const).map(word);

/** TR49: the state of a triad written, closed. */
export const TR49 = (pool: Pool): Family =>
  family(
    'TR49',
    'lightning',
    (input) => {
      const { state, want } = input;
      const triad = anyQuality(state, 'TR49', pool);
      return lightning(input, 'state', STATE_WORDS, want, {
        visual: namesOrStaff(state, 'TR49', triad, want as Inversion),
      });
    },
    3,
    true,
  );

/** TR50: the three names of a symbol, each once, in the state asked for. */
export const TR50 = (pool: Pool): Family =>
  family('TR50', 'sequence', ({ state }) => {
    const triad = anyQuality(state, 'TR50', pool);
    const inversion = inversionFor(state, 'TR50', [1, 2]);
    const bank = shuffle(
      state.random,
      listed(triad).map((note): ScaleItem => ({ kind: 'name', note: { ...note, octave: 4 } })),
    );
    const rights = listed(triad, inversion).map(({ note }) =>
      bank.find((item) => item.kind === 'name' && sameNote(item.note.note, note))!,
    );
    return scaleSequence(
      state,
      {
        ask: 'orderInversion',
        direction: 'up',
        chord: canonical(triad),
        inversion,
        slots: [null, null, null],
        bank,
        reusable: false,
        partialFromOne: true,
      },
      rights,
    );
  });

/** TR51: the note in the bass of a symbol in the state asked for. */
export const TR51 = (pool: Pool): Family =>
  family(
    'TR51',
    'lightning',
    (input) => {
      const { state } = input;
      const triad = anyQuality(state, 'TR51', pool);
      const inversion = inversionFor(state, 'TR51', [1, 2, 0]);
      const right = partOf(triad, TRIAD_PARTS[inversion]!);
      const wrong = triadNotes(triad).filter((n) => !sameNote(n, right));
      return choice(
        input,
        'bassOfInversion',
        nameOption(nameOfNote(right)),
        wrong.map((n) => nameOption(nameOfNote(n))),
        { visual: { type: 'symbol', symbol: canonical(triad) }, inversion },
      );
    },
    3,
  );

/**
 * TR52: the symbol of a triad with its third or its fifth in the bass. Wrong: the bass taken for the
 * root, the other inversion, another quality.
 */
export const TR52 = (pool: Pool): Family =>
  family(
    'TR52',
    'lightning',
    (input) => {
      const { state } = input;
      const triad = anyQuality(state, 'TR52', pool);
      const inversion = inversionFor(state, 'TR52', [1, 2]);
      const bass = nameOfNote(partOf(triad, TRIAD_PARTS[inversion]!));
      const swapped: ChordOption = {
        kind: 'symbol',
        symbol: { root: bass, mark: one(state, ['major', 'minor'] as const), bass: nameOfNote(triad.root) },
      };
      // the bass stays the one written, so only the quality is wrong
      const quality: ChordOption = {
        kind: 'symbol',
        symbol: { ...canonical(one(state, siblings(triad))), bass },
      };
      return choice(
        input,
        'symbolOfNotes',
        symbolOption(triad, inversion),
        [swapped, symbolOption(triad, inversion === 1 ? 2 : 1), quality],
        { visual: namesOrStaff(state, 'TR52', triad, inversion) },
      );
    },
    4,
  );

/** TR53: the names of a symbol with a bass, closed or open. */
export const TR53 = (pool: Pool): Family =>
  family(
    'TR53',
    'lightning',
    (input) => {
      const { state } = input;
      const triad = anyQuality(state, 'TR53', pool);
      const inversion = inversionFor(state, 'TR53', [1, 2]);
      const spacing = spacingFor(state, 'TR53');
      const right = listed(triad, inversion, spacing);
      const others = INVERSIONS.filter((i) => i !== inversion).map((i) =>
        listed(triad, i, one(state, ['closed', 'open'])),
      );
      const altered = distinct(
        right,
        [1, 2].flatMap((at) => alteredBy(right, at)),
      );
      return choice(input, 'notesOfSymbol', names(right), [...others, one(state, altered)].map(names), {
        visual: { type: 'symbol', symbol: canonical(triad, inversion) },
      });
    },
    4,
  );

/** TR54: the two other notes of a symbol over its bass, each in any octave on the screen. */
export const TR54 = (pool: Pool): Family =>
  family('TR54', 'find', ({ state }) => {
    const triad = anyQuality(state, 'TR54', pool);
    const inversion = inversionFor(state, 'TR54', [1, 2]);
    const bass = partOf(triad, TRIAD_PARTS[inversion]!);
    const octave = one(
      state,
      [2, 3, 4].filter((o) => {
        const key = midiOf({ note: bass, octave: o });
        return key >= 48 && key <= 62;
      }),
    );
    const [low, ...upper] = layOut(triad, inversion, octave);
    const from = midiOf(low!);
    // nearly two octaves, so the notes above fit in more than one place
    const keyboard = keysView(state, [from, from + 16], [from]);
    const classes = new Set(upper.map((n) => midiOf(n) % 12));
    return {
      kind: 'find',
      index: state.index,
      keyboard,
      prompt: { type: 'chord', symbol: canonical(triad, inversion), from: low!, anyOctave: true },
      taps: 1,
      targets: keysOfView(keyboard).filter((key) => key > from && classes.has(key % 12)),
      multiSelect: true,
      confirm: true,
    };
  });
