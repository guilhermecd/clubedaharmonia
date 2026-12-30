/**
 * The triads a question is drawn with: which one comes next, how it is shown (names, staff, keys,
 * sound) and the near mistakes its wrong options are made of. The music is in `@clube/theory`.
 */
import {
  type Accidental,
  type Clef,
  closedTriad,
  diatonicIndex,
  type Inversion,
  LETTERS,
  midiOf,
  type Note,
  noteToText,
  openTriad,
  parsePitchedNote,
  pitchedNote,
  type PitchedNote,
  sameTriad,
  simpleSpellings,
  staffPosition,
  type Triad,
  TRIAD_CATALOG,
  type TriadQuality,
  type TriadSymbol,
  triadSymbol,
} from '@clube/theory';
import { type DrawState, evenly, leastUsed, one } from '../drawing';
import { nameKey, nameOf } from '../pitch/names';
import type { NoteName } from '../pitch/questions';
import { shuffle } from '../random';
import type { ChordOption, ChordSymbol, ChordVisual } from './questions';

/** The triads a family may draw from. */
export type Pool = readonly Triad[];

export const triadKey = ({ root, quality }: Triad): string => `${noteToText(root)}:${quality}`;

/** The name of a note without an octave. */
export const nameOfNote = (note: Note): NoteName => nameOf({ note, octave: 4 });

/** A symbol of the theory as questions carry it. */
export const symbolOf = ({ root, mark, bass }: TriadSymbol): ChordSymbol => ({
  root: nameOfNote(root),
  mark,
  ...(bass ? { bass: nameOfNote(bass) } : {}),
});
/** The symbol the trail writes for a triad, with its bass after the slash when it is not the root. */
export const canonical = (triad: Triad, inversion: Inversion = 0): ChordSymbol =>
  symbolOf(triadSymbol(triad, inversion));

export const symbolOption = (triad: Triad, inversion: Inversion = 0): ChordOption => ({
  kind: 'symbol',
  symbol: canonical(triad, inversion),
});

export const ofQuality = (pool: Pool, ...qualities: TriadQuality[]): Pool =>
  pool.filter((t) => qualities.includes(t.quality));

/** The other triads on the same root, of the catalog. */
export const siblings = (triad: Triad): Triad[] =>
  TRIAD_CATALOG.filter((t) => noteToText(t.root) === noteToText(triad.root) && t.quality !== triad.quality);

/** The triad on the same root with another quality, when the catalog has it. */
export const sibling = (triad: Triad, quality: TriadQuality): Triad | undefined =>
  siblings(triad).find((t) => t.quality === quality);

/** The next triad of a family: its roots in turn, and one that did not come from it yet in the round. */
export function nextTriad(state: DrawState, family: string, pool: Pool): Triad {
  const root = leastUsed(state, family, 'root', [...new Set(pool.map((t) => noteToText(t.root)))]);
  const onRoot = pool.filter((t) => noteToText(t.root) === root);
  const key = leastUsed(state, family, 'triad', onRoot.map(triadKey));
  return onRoot.find((t) => triadKey(t) === key)!;
}

/** The next quality of a family, each in turn; only the ones the pool has. */
export const nextOfQuality = (
  state: DrawState,
  family: string,
  pool: Pool,
  qualities: readonly TriadQuality[],
): Triad => nextTriad(state, family, ofQuality(pool, evenly(state, `${family}:quality`, qualities)));

// ---- how a triad is laid out

/** Close (each note the nearest above) or open (the middle one an octave higher). */
export type Spacing = 'closed' | 'open';

export const layOut = (triad: Triad, inversion: Inversion, octave: number, spacing: Spacing = 'closed') =>
  (spacing === 'closed' ? closedTriad : openTriad)(triad, inversion, octave);

/**
 * The octave of a list of names: always the same one for the same bass, as no octave is shown, so two
 * lists that look the same are the same question.
 */
const listOctave = (bass: Note): number => (bass.letter === 'A' || bass.letter === 'B' ? 3 : 4);

/** A triad as a list of names, from the lowest to the highest. */
export function listed(triad: Triad, inversion: Inversion = 0, spacing: Spacing = 'closed'): PitchedNote[] {
  const [bass] = closedTriad(triad, inversion, 4);
  return layOut(triad, inversion, listOctave(bass!.note), spacing);
}

/** The places the trail writes notes on: up to two ledger lines, Lá3–Dó6 and Dó2–Mi4. */
const STAFF_RANGE: Readonly<Record<Clef, readonly [PitchedNote, PitchedNote]>> = {
  treble: [parsePitchedNote('A3'), parsePitchedNote('C6')],
  bass: [parsePitchedNote('C2'), parsePitchedNote('E4')],
};

/** True when a note may be written on a clef. */
export function onStaff(note: PitchedNote, clef: Clef): boolean {
  const [low, high] = STAFF_RANGE[clef];
  return diatonicIndex(note) >= diatonicIndex(low) && diatonicIndex(note) <= diatonicIndex(high);
}

/** A triad on a clef, in one of the octaves where all of it (and what is drawn from it) can be written. */
export function written(
  state: DrawState,
  clef: Clef,
  triad: Triad,
  inversion: Inversion = 0,
  spacing: Spacing = 'closed',
  usable: (notes: PitchedNote[]) => boolean = () => true,
): PitchedNote[] {
  const fitting = [1, 2, 3, 4, 5]
    .map((octave) => layOut(triad, inversion, octave, spacing))
    .filter((notes) => notes.every((n) => onStaff(n, clef)) && usable(notes));
  if (fitting.length === 0) throw new Error(`${triadKey(triad)} does not fit the ${clef} clef`);
  return one(state, fitting);
}

/** The clef of a family, both in turn, as evenly as the round can. */
export const clefFor = (state: DrawState, family: string): Clef =>
  leastUsed(state, family, 'clef', ['treble', 'bass'] as const);

/** A triad by its names or on a staff, in turn. */
export function namesOrStaff(
  state: DrawState,
  family: string,
  triad: Triad,
  inversion: Inversion = 0,
  spacing: Spacing = 'closed',
): Extract<ChordVisual, { type: 'names' | 'staff' }> {
  if (leastUsed(state, family, 'layout', ['names', 'staff'] as const) === 'names')
    return { type: 'names', notes: listed(triad, inversion, spacing) };
  const clef = clefFor(state, family);
  return { type: 'staff', clef, notes: written(state, clef, triad, inversion, spacing) };
}

/** The step of a note on a clef. */
export const stepOn = (note: PitchedNote, clef: Clef): number => staffPosition(note, clef).step;

/** The highest step a note is written on. */
export const highestStep = (clef: Clef): number => stepOn(STAFF_RANGE[clef][1], clef);

/** The keys heard: Dó3 to Sol5 (sheet, "Registros"; to calibrate in V3). */
const HEARD_LOW = 48;
const HEARD_HIGH = 79;
export const isHeard = (key: number): boolean => key >= HEARD_LOW && key <= HEARD_HIGH;

/**
 * The bass octaves where every one of these chords stays in the range heard, so the chords of one
 * comparison share their register.
 */
export const heardOctaves = (chords: readonly ((octave: number) => readonly PitchedNote[])[]): number[] =>
  [2, 3, 4, 5].filter((octave) => chords.every((chord) => chord(octave).map(midiOf).every(isHeard)));

// ---- near mistakes

const moved = (p: PitchedNote, by: 1 | -1): PitchedNote | undefined => {
  const accidental = p.note.accidental + by;
  return Math.abs(accidental) > 1 ? undefined : { ...p, note: { ...p.note, accidental: accidental as Accidental } };
};

/** The same key written with another letter, when a single sign is enough. */
export const respelled = (p: PitchedNote): PitchedNote | undefined =>
  simpleSpellings(midiOf(p)).find((s) => s.note.letter !== p.note.letter);

/** A list with one of its notes changed. */
export const replaced = (notes: readonly PitchedNote[], at: number, note: PitchedNote): PitchedNote[] =>
  notes.map((n, i) => (i === at ? note : n));

/** The lists of notes that differ from this one by one note moved a semitone, keeping its name. */
export const alteredBy = (notes: readonly PitchedNote[], at: number): PitchedNote[][] =>
  ([1, -1] as const).flatMap((by) => {
    const note = moved(notes[at]!, by);
    return note ? [replaced(notes, at, note)] : [];
  });

/** The list with one note written with another letter: the same keys, not the same chord on paper. */
export const respelledAt = (notes: readonly PitchedNote[], at: number): PitchedNote[][] => {
  const other = respelled(notes[at]!);
  return other ? [replaced(notes, at, other)] : [];
};

export const notesKey = (notes: readonly PitchedNote[]): string =>
  notes.map((n) => `${noteToText(n.note)}${n.octave}`).join(' ');

/** Different lists only, without the right one. */
export function distinct(right: readonly PitchedNote[], lists: readonly PitchedNote[][]): PitchedNote[][] {
  const seen = new Set([notesKey(right)]);
  return lists.filter((list) => {
    const key = notesKey(list);
    return seen.has(key) ? false : Boolean(seen.add(key));
  });
}

/** The first `count` of some groups, the groups in this order and each one shuffled. */
export function firstOf<T>(state: DrawState, count: number, ...groups: readonly (readonly T[])[]): T[] {
  const all = groups.flatMap((group) => shuffle(state.random, group));
  if (all.length < count) throw new Error(`only ${all.length} wrong options, not ${count}`);
  return all.slice(0, count);
}

export const without = (pool: Pool, solved: readonly Triad[]): Pool =>
  pool.filter((t) => !solved.some((s) => sameTriad(s, t)));

/** Any triad on a note: a wrong option may be on a root the trail does not build on (F♯m). */
export const triadOn = (note: Note, quality: TriadQuality): Triad => ({ root: note, quality });

/**
 * The names a student could take for this one: the same key with another letter first, then the same
 * letter with another sign, then the letters beside it.
 */
export function nearNames(state: DrawState, right: PitchedNote, count: number, avoid: readonly PitchedNote[] = []) {
  const key = (p: PitchedNote) => nameKey(nameOf(p));
  const taken = new Set([right, ...avoid].map(key));
  const beside = ([1, -1] as const).map((by) => {
    const at = diatonicIndex(right) + by;
    const letter = LETTERS[((at % 7) + 7) % 7]!;
    return pitchedNote(letter, Math.floor(at / 7), right.note.accidental);
  });
  const fresh = (list: readonly (PitchedNote | undefined)[]) =>
    list.filter((p): p is PitchedNote => {
      if (!p || taken.has(key(p))) return false;
      taken.add(key(p));
      return true;
    });
  const signs = ([0, 1, -1] as const).map((accidental) => ({ ...right, note: { ...right.note, accidental } }));
  const naturals = beside.map((p) => ({ ...p, note: { ...p.note, accidental: 0 as const } }));
  return firstOf(state, count, fresh([respelled(right)]), fresh(signs), fresh([...beside, ...naturals])).map(nameOf);
}
