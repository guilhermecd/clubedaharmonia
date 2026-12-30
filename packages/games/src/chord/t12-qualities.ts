/**
 * T12.3 to T12.6: the four qualities one at a time: read by their distances, spelled, written as a
 * symbol, built on the keyboard and heard against the quality learned before. Each family is the same
 * exercise with another quality, so it is written once and given its quality.
 */
import {
  type ChordMark,
  type IntervalClass,
  intervalOf,
  midiOf,
  type Note,
  parseNote,
  sameNote,
  type Triad,
  TRIAD_CATALOG,
  type TriadQuality,
  triadNotes,
} from '@clube/theory';
import { evenly, leastUsed, one } from '../drawing';
import { listenQuestion, twoSounds } from '../listen/listen-question';
import type { ListenPrompt } from '../listen/questions';
import { isWhiteAltered } from '../pitch/names';
import { bankItem, scaleSequence, SPELLING_BANK } from '../scale/scale-sequence';
import type { Family, FamilyDraw } from '../v2/rounds';
import type { ChordOption, NamedTriad, SymbolContext } from './questions';
import { type ChordShape, chordSound } from './sounds';
import { choice, family, findKeys, names, rootOnKeys } from './t12-common';
import {
  alteredBy,
  canonical,
  distinct,
  firstOf,
  heardOctaves,
  layOut,
  listed,
  nameOfNote,
  namesOrStaff,
  nearNames,
  nextTriad,
  ofQuality,
  type Pool,
  respelledAt,
  sibling,
  siblings,
  symbolOf,
  symbolOption,
  triadKey,
  triadOn,
} from './triads';

// ---- read by the distances

const interval = (triad: Triad, at: 1 | 2): IntervalClass => {
  const notes = listed(triad);
  return intervalOf(notes[0]!, notes[at]!)!;
};
/** "3ª maior e 5ª justa" of each quality, the same on every root. */
export const intervalsOption = (quality: TriadQuality): ChordOption => {
  const triad = triadOn(parseNote('C'), quality);
  return { kind: 'intervals', third: interval(triad, 1), fifth: interval(triad, 2) };
};

/**
 * TR13, TR21, TR26, TR32: the distances from the root to the other two notes of a triad written, among
 * the four pairs there are. `turns`: the qualities of the family's questions in a round, so the
 * level's own comes at least twice and the one it is compared with at least once.
 */
export const intervalsOf =
  (id: string, turns: readonly TriadQuality[]) =>
  (pool: Pool): Family =>
    family(
      id,
      'lightning',
      (input) => {
        const { state } = input;
        const quality = evenly(state, `${id}:quality`, turns);
        const triad = nextTriad(state, id, ofQuality(pool, quality));
        const others = (['major', 'minor', 'dim', 'aug'] as const).filter((q) => q !== quality);
        return choice(input, 'intervals', intervalsOption(quality), others.map(intervalsOption), {
          visual: namesOrStaff(state, id, triad),
        });
      },
      4,
    );

// ---- spelled

/**
 * TR14, TR27, TR33: the names of a triad asked by its name. The wrong lists: the third or the fifth
 * written with another letter (the same key), and the third or the fifth of another quality.
 */
export const notesOfTriad =
  (id: string, quality: TriadQuality, roots: (root: Note) => boolean = () => true) =>
  (pool: Pool): Family =>
    family(
      id,
      'lightning',
      (input) => {
        const { state } = input;
        const triad = nextTriad(
          state,
          id,
          ofQuality(pool, quality).filter((t) => roots(t.root)),
        );
        const right = listed(triad);
        // the note the quality is told by comes first: the fifth of diminished and augmented
        const told = quality === 'dim' || quality === 'aug' ? [2, 1] : [1, 2];
        const respelled = distinct(
          right,
          told.flatMap((at) => respelledAt(right, at)),
        ).slice(0, 1);
        const altered = distinct(
          right,
          told.flatMap((at) => alteredBy(right, at)),
        );
        const near = altered.filter((notes) => siblings(triad).some((s) => sameNames(notes, triadNotes(s))));
        const rest = altered.filter((notes) => !near.includes(notes));
        const wrong = firstOf(state, 3, respelled, near, rest);
        return choice(input, 'notesOfTriad', names(right), wrong.map(names), { triad: named(triad) });
      },
      4,
    );

const sameNames = (notes: readonly { readonly note: Note }[], other: readonly Note[]) =>
  notes.every((n, i) => sameNote(n.note, other[i]!));
export const named = ({ root, quality }: Triad): NamedTriad => ({ root: nameOfNote(root), quality });

/** TR20: the third that turns a major triad into a minor one: a semitone lower, the same letter. */
export const TR20 = (pool: Pool): Family =>
  family(
    'TR20',
    'lightning',
    (input) => {
      const { state } = input;
      const triad = nextTriad(state, 'TR20', ofQuality(pool, 'major'));
      const shown = listed(triad);
      const right = listed(sibling(triad, 'minor')!)[1]!;
      const wrong = nearNames(state, right, 3, shown);
      return choice(
        input,
        'newThird',
        { kind: 'name', name: nameOfNote(right.note) },
        wrong.map((name) => ({ kind: 'name', name })),
        { visual: { type: 'names', notes: shown, marked: 1 } },
      );
    },
    4,
  );

/** TR22, TR28, TR34: the third and the fifth of a symbol, spelled letter and sign. */
export const spellTriad =
  (id: string, quality: TriadQuality) =>
  (pool: Pool): Family =>
    family(id, 'sequence', ({ state }) => {
      const triad = nextTriad(state, id, ofQuality(pool, quality));
      const [root, third, fifth] = listed(triad);
      return scaleSequence(
        state,
        {
          ask: 'spellTriad',
          direction: 'up',
          chord: canonical(triad),
          slots: [{ kind: 'name', note: root! }, null, null],
          bank: SPELLING_BANK,
          reusable: true,
          spelling: true,
        },
        [bankItem(third!), bankItem(fifth!)],
      );
    });

// ---- symbols

const isUsual = (triad: Triad): boolean =>
  !isWhiteAltered({ note: triad.root, octave: 4 }) && triadNotes(triad).every((n) => Math.abs(n.accidental) <= 1);

/** The triads whose symbol is mistaken for this one: other qualities on the root, and the same quality on its other notes. */
const mistaken = (triad: Triad, sameRoot: readonly TriadQuality[]): readonly (readonly Triad[])[] => {
  const [, third, fifth] = triadNotes(triad);
  return [
    siblings(triad).filter((s) => sameRoot.includes(s.quality)),
    // only the ones a symbol is usually written for: no Mi♯, no double sign
    [third, fifth].map((note) => triadOn(note, triad.quality)).filter(isUsual),
  ];
};

/**
 * TR17, TR23, TR29, TR35: the symbol of a triad written. `sameRoot`: the qualities already learned, wrong here
 * on the same root (before the minor triads, only other roots).
 */
export const symbolOfNotes =
  (id: string, quality: TriadQuality, sameRoot: readonly TriadQuality[]) =>
  (pool: Pool): Family =>
    family(
      id,
      'lightning',
      (input) => {
        const { state } = input;
        const triad = nextTriad(state, id, ofQuality(pool, quality));
        const [onRoot, onOthers] = mistaken(triad, sameRoot);
        const more = ofQuality(TRIAD_CATALOG, quality).filter(
          (t) => ![triad, ...onOthers!].some((o) => sameNote(o.root, t.root)),
        );
        const wrong = [...onRoot!, ...firstOf(state, 3 - onRoot!.length, onOthers!, more)];
        return choice(
          input,
          'symbolOfNotes',
          symbolOption(triad),
          wrong.map((t) => symbolOption(t)),
          {
            visual: namesOrStaff(state, id, triad),
          },
        );
      },
      4,
    );

/** TR18: the names of a major symbol; the wrong lists miss the sign of the root, or change the third or the fifth. */
export const TR18 = (pool: Pool): Family =>
  family(
    'TR18',
    'lightning',
    (input) => {
      const { state } = input;
      const triad = nextTriad(state, 'TR18', ofQuality(pool, 'major'));
      const right = listed(triad);
      const others = siblings(triad)
        .filter((s) => s.quality !== 'dim')
        .map((s) => listed(s));
      const otherRoot = alteredBy(right, 0).filter(([root]) => root!.note.accidental !== right[0]!.note.accidental);
      const raised = distinct(right, [...others, ...[1, 2].flatMap((at) => respelledAt(right, at))]);
      const wrong = firstOf(state, 3, firstOf(state, 1, otherRoot), raised, alteredBy(right, 2));
      return choice(input, 'notesOfSymbol', names(right), distinct(right, wrong).map(names), {
        visual: { type: 'symbol', symbol: canonical(triad) },
      });
    },
    4,
  );

// ---- built on the keyboard

/** "Monte Dm": the other two keys of a symbol above its root, in the first octave. */
export function buildOnKeys(
  { state }: Pick<FamilyDraw, 'state'>,
  id: string,
  triad: Triad,
  mark?: ChordMark,
  context?: SymbolContext,
) {
  const from = rootOnKeys(state, triad.root, id);
  const [, third, fifth] = layOut(triad, 0, from.octave).map(midiOf);
  const symbol = mark ? symbolOf({ root: triad.root, mark }) : canonical(triad);
  return findKeys(
    state,
    { type: 'chord', symbol, from, ...(context ? { context } : {}) },
    [third!, fifth!],
    [midiOf(from) + 12],
  );
}

/** TR16, TR24, TR30, TR36. */
export const chordOnKeys =
  (id: string, quality: TriadQuality) =>
  (pool: Pool): Family =>
    family(id, 'find', ({ state }) => buildOnKeys({ state }, id, nextTriad(state, id, ofQuality(pool, quality))));

// ---- heard

/** Blocks or arpeggios, in turn. */
export const shapeFor = (input: Pick<FamilyDraw, 'state'>, id: string): ChordShape =>
  leastUsed(input.state, id, 'shape', ['block', 'arpeggio'] as const);

/** TR15: a major reference, then two chords on another root: which repeats its quality. */
export const TR15 = (pool: Pool): Family =>
  family(
    'TR15',
    'listen',
    ({ state, want }) => {
      const right = nextTriad(
        state,
        'TR15',
        ofQuality(pool, 'major').filter((t) => sibling(t, 'minor')),
      );
      const wrong = sibling(right, 'minor')!;
      const model = nextTriad(
        state,
        'TR15:model',
        ofQuality(pool, 'major').filter((t) => !sameNote(t.root, right.root)),
      );
      const octave = one(state, heardOctaves([right, wrong].map((t) => (o: number) => layOut(t, 0, o))));
      const modelOctave = one(state, heardOctaves([(o) => layOut(model, 0, o)]));
      const tests = [wrong];
      tests.splice(want, 0, right);
      const sounds = [layOut(model, 0, modelOctave), ...tests.map((t) => layOut(t, 0, octave))];
      return listenQuestion(
        state,
        'sameQuality',
        sounds.map((s) => chordSound(s.map(midiOf), 'block')),
        twoSounds,
        want,
        {
          reference: true,
        },
      );
    },
    2,
  );

/** Two chords on one root in the same register and shape, the right one at `want`, a reference before when told. */
const compared =
  (id: string, ask: ListenPrompt, quality: TriadQuality, against: TriadQuality, reference: boolean) =>
  (pool: Pool): Family =>
    family(
      id,
      'listen',
      (input) => {
        const { state, want } = input;
        const right = nextTriad(
          state,
          id,
          ofQuality(pool, quality).filter((t) =>
            pool.some((o) => triadKey(o) === triadKey({ ...t, quality: against })),
          ),
        );
        const other = sibling(right, against)!;
        const shape = shapeFor(input, id);
        const octave = one(state, heardOctaves([right, other].map((t) => (o: number) => layOut(t, 0, o))));
        const tests = [other];
        tests.splice(want, 0, right);
        const sounds = [...(reference ? [other] : []), ...tests].map((t) =>
          chordSound(layOut(t, 0, octave).map(midiOf), shape),
        );
        return listenQuestion(state, ask, sounds, twoSounds, want, reference ? { reference: true } : {});
      },
      2,
    );

/** TR19: major and minor on one root: which is minor. */
export const TR19 = compared('TR19', 'whichMinorTriad', 'minor', 'major', false);
/** TR25: after the minor one: in which the fifth went down. */
export const TR25 = compared('TR25', 'whichLowerFifth', 'dim', 'minor', true);
/** TR31: after the major one: in which the fifth went up. */
export const TR31 = compared('TR31', 'whichHigherFifth', 'aug', 'major', true);
