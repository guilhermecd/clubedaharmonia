/**
 * T12.9: the four qualities by ear, the notes above a root heard, and the bass against a root told.
 * An augmented triad alone has no root by its sound: every question about its root or its bass plays
 * and names the root first.
 */
import {
  type Inversion,
  INVERSIONS,
  midiOf,
  noteToText,
  type PitchedNote,
  sameNote,
  type Triad,
  TRIAD_QUALITIES,
  type TriadQuality,
  STACKED_THIRDS,
} from '@clube/theory';
import { type DrawState, evenly, one } from '../drawing';
import { keysView } from '../keyboard/windows';
import { listenQuestion } from '../listen/listen-question';
import type { ListenOption, Sound, TextAnswer } from '../listen/questions';
import { soundOptions } from '../listen/run-question';
import { shuffle } from '../random';
import type { Family } from '../v2/rounds';
import { afterRoot, chordSound, noteSound } from './sounds';
import { family, findKeys, rootOnKeys } from './t12-common';
import { keysAbove, OPERATIONS } from './t12-forms';
import { shapeFor } from './t12-qualities';
import {
  heardOctaves,
  layOut,
  nameOfNote,
  nextTriad,
  ofQuality,
  type Pool,
  sibling,
  siblings,
  type Spacing,
} from './triads';

const texts = (...values: TextAnswer[]): ListenOption[] => values.map((value) => ({ kind: 'text', value }));
const QUALITY_TEXTS = texts('triadMajor', 'triadMinor', 'triadDim', 'triadAug');
const PART_TEXTS = texts('partRoot', 'partThird', 'partFifth');
const STATE_TEXTS = texts('stateRoot', 'stateFirst', 'stateSecond');

const keysOf = (notes: readonly PitchedNote[]) => notes.map(midiOf);

/** Which octaves a level may play a root in: the chord solved on its card is not asked again. */
export type OctaveRule = (triad: Triad, octave: number) => boolean;
const anyOctave: OctaveRule = () => true;

/** A triad from its root, in one of the octaves where these qualities are all in the range heard. */
function heard(state: DrawState, triads: readonly Triad[], rule: OctaveRule = anyOctave): PitchedNote[][] {
  const octaves = heardOctaves(triads.map((t) => (o: number) => layOut(t, 0, o))).filter((o) => rule(triads[0]!, o));
  const octave = one(state, octaves);
  return triads.map((t) => layOut(t, 0, octave));
}

// ---- N1: the quality

/** TR55: the quality of a chord heard. */
export const TR55 = (pool: Pool, rule?: OctaveRule): Family =>
  family(
    'TR55',
    'listen',
    (input) => {
      const { state, want } = input;
      const triad = nextTriad(state, 'TR55', ofQuality(pool, TRIAD_QUALITIES[want]!));
      const [notes] = heard(state, [triad], rule);
      return listenQuestion(
        state,
        'triadQuality',
        [chordSound(keysOf(notes!), shapeFor(input, 'TR55'))],
        QUALITY_TEXTS,
        want,
      );
    },
    4,
    true,
  );

/** TR56: a model, then three qualities on another root: which repeats it. */
export const TR56 = (pool: Pool, rule?: OctaveRule): Family =>
  family(
    'TR56',
    'listen',
    (input) => {
      const { state, want } = input;
      const quality = evenly(state, 'TR56:quality', TRIAD_QUALITIES);
      const right = nextTriad(
        state,
        'TR56',
        ofQuality(pool, quality).filter((t) => siblings(t).length >= 2),
      );
      const tests = shuffle(state.random, siblings(right)).slice(0, 2);
      tests.splice(want, 0, right);
      const model = nextTriad(
        state,
        'TR56:model',
        ofQuality(pool, quality).filter((t) => !sameNote(t.root, right.root)),
      );
      const shape = shapeFor(input, 'TR56');
      const sounds = [...heard(state, [model], rule), ...heard(state, tests, rule)];
      return listenQuestion(
        state,
        'sameQuality',
        sounds.map((s) => chordSound(keysOf(s), shape)),
        soundOptions(3),
        want,
        {
          reference: true,
        },
      );
    },
    3,
  );

/** TR57: the two thirds of an arpeggio, from the lowest note. */
export const TR57 = (pool: Pool, rule?: OctaveRule): Family =>
  family(
    'TR57',
    'listen',
    ({ state, want }) => {
      const triad = nextTriad(state, 'TR57', ofQuality(pool, TRIAD_QUALITIES[want]!));
      const [notes] = heard(state, [triad], rule);
      return listenQuestion(
        state,
        'triadThirds',
        [chordSound(keysOf(notes!), 'arpeggio')],
        TRIAD_QUALITIES.map((q): ListenOption => ({ kind: 'thirds', value: STACKED_THIRDS[q] })),
        want,
      );
    },
    4,
    true,
  );

// ---- N2: from the sound to the keys

/** TR58: the root alone, then the chord: the two keys above the lit root. */
export const TR58 = (pool: Pool): Family =>
  family('TR58', 'find', (input) => {
    const { state } = input;
    const quality = evenly(state, 'TR58:quality', TRIAD_QUALITIES);
    const triad = nextTriad(state, 'TR58', ofQuality(pool, quality));
    const from = rootOnKeys(state, triad.root, 'TR58');
    const keys = keysOf(layOut(triad, 0, from.octave));
    const sound = afterRoot(keys[0]!, chordSound(keys, shapeFor(input, 'TR58')));
    return findKeys(state, { type: 'heardChord', from, sound }, keys.slice(1), [keys[0]! + 12]);
  });

/** TR59: four keyboards with the same root: the one with the keys heard. */
export const TR59 = (pool: Pool): Family =>
  family(
    'TR59',
    'listen',
    (input) => {
      const { state, want } = input;
      const quality = evenly(state, 'TR59:quality', TRIAD_QUALITIES);
      // a white root, which the dot of reference can mark on the four keyboards
      const triad = nextTriad(
        state,
        'TR59',
        ofQuality(pool, quality).filter((t) => t.root.accidental === 0),
      );
      const root = midiOf(rootOnKeys(state, triad.root, 'TR59'));
      const view = keysView(state, [root, root + 8]);
      const wrong = shuffle(
        state.random,
        TRIAD_QUALITIES.filter((q) => q !== quality),
      );
      const shown: TriadQuality[] = [...wrong.slice(0, want), quality, ...wrong.slice(want)];
      const options = shown.map((q): ListenOption => ({
        kind: 'keys',
        value: {
          first: view.first,
          whiteKeys: view.whiteKeys,
          labels: false,
          lit: keysAbove(root, q).slice(),
          reference: root,
        },
      }));
      return listenQuestion(
        state,
        'triadKeys',
        [chordSound(keysAbove(root, quality), shapeFor(input, 'TR59'))],
        options,
        want,
      );
    },
    4,
  );

const MOVE_TEXTS = texts('thirdDown', 'thirdUp', 'fifthDown', 'fifthUp');

/** TR60: a major or a minor chord, then the same with one note a semitone away: which, and where to. */
export const TR60 = (pool: Pool): Family =>
  family(
    'TR60',
    'listen',
    (input) => {
      const { state, want } = input;
      const [quality, target] = [OPERATIONS[want]!.from[0]!, OPERATIONS[want]!.to[0]!];
      const from = nextTriad(
        state,
        'TR60',
        ofQuality(pool, quality).filter((t) => sibling(t, target)),
      );
      const shape = shapeFor(input, 'TR60');
      const sounds = heard(state, [from, sibling(from, target)!]).map((n) => chordSound(keysOf(n), shape));
      return listenQuestion(state, 'whatMoved', sounds, MOVE_TEXTS, want);
    },
    4,
    true,
  );

// ---- N3: the bass against a root told

/** The root alone, in an octave of its own: it never tells which note is in the bass. */
const rootSound = (state: DrawState, triad: Triad, id: string): Sound =>
  noteSound(midiOf(rootOnKeys(state, triad.root, id)));

/** A triad in a state, in an octave where it is in the range heard. */
function inState(state: DrawState, triad: Triad, inversion: Inversion, spacing: Spacing = 'closed'): number[] {
  const lay = (octave: number) => layOut(triad, inversion, octave, spacing);
  return keysOf(lay(evenly(state, `octave:${noteToText(triad.root)}:${inversion}:${spacing}`, heardOctaves([lay]))));
}

const anyQuality = (state: DrawState, id: string, pool: Pool): Triad =>
  nextTriad(state, id, ofQuality(pool, evenly(state, `${id}:quality`, TRIAD_QUALITIES)));
const told = ({ root, quality }: Triad) => ({ root: nameOfNote(root), quality });

/** TR61: the root told and heard, then the chord: the root, the third or the fifth in its bass. */
export const TR61 = (pool: Pool): Family =>
  family(
    'TR61',
    'listen',
    (input) => {
      const { state, want } = input;
      const triad = anyQuality(state, 'TR61', pool);
      const chord = chordSound(inState(state, triad, want as Inversion), shapeFor(input, 'TR61'));
      return listenQuestion(state, 'bassPart', [rootSound(state, triad, 'TR61'), chord], PART_TEXTS, want, {
        reference: true,
        chord: told(triad),
      });
    },
    3,
    true,
  );

/** TR62: the root told and heard, then the three states: which is the one asked for. */
export const TR62 = (pool: Pool): Family =>
  family(
    'TR62',
    'listen',
    (input) => {
      const { state, want } = input;
      const triad = anyQuality(state, 'TR62', pool);
      const inversion = evenly(state, 'TR62:inversion', INVERSIONS);
      const order = shuffle(
        state.random,
        INVERSIONS.filter((i) => i !== inversion),
      );
      order.splice(want, 0, inversion);
      const shape = shapeFor(input, 'TR62');
      const sounds = order.map((i) => chordSound(inState(state, triad, i), shape));
      return listenQuestion(
        state,
        'whichInversion',
        [rootSound(state, triad, 'TR62'), ...sounds],
        soundOptions(3),
        want,
        {
          reference: true,
          chord: { ...told(triad), inversion },
        },
      );
    },
    3,
  );

/** TR63: the root told and heard, then the chord closed or open: its state. */
export const TR63 = (pool: Pool): Family =>
  family(
    'TR63',
    'listen',
    (input) => {
      const { state, want } = input;
      const triad = anyQuality(state, 'TR63', pool);
      const spacing = evenly(state, 'TR63:spacing', ['closed', 'open'] as const);
      const chord = chordSound(inState(state, triad, want as Inversion, spacing), shapeFor(input, 'TR63'));
      return listenQuestion(state, 'triadState', [rootSound(state, triad, 'TR63'), chord], STATE_TEXTS, want, {
        reference: true,
        chord: told(triad),
      });
    },
    3,
    true,
  );
