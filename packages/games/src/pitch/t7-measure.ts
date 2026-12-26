/**
 * T7.6 · the accidentals in the bar (K1–K9). Sheet `docs/trilha/T7-tom-e-semitom/FICHA.md`,
 * catalog K01–K10: each question is a whole stretch of one or two bars (2/4 or 4/4, semínimas and
 * mínimas, one voice, no key signature) built from a model of the catalog, moved to another letter,
 * register, clef and sign, and read again by the rule of the bar (`effectivePitches`). The figure is
 * context, never asked about.
 *
 * The score carries the written places and the printed signs only (`MeterNote.sign`): what a note
 * sounds is never on it, so the question does not tell its answer.
 */
import {
  type Clef,
  type Figure,
  LETTERS,
  type Letter,
  type MeterNote,
  type PitchedNote,
  type PrintedSign,
  type WrittenNote,
  effectivePitches,
  letterIndex,
  midiOf,
  noteAtStep,
  pitchedNote,
  staffPosition,
  timeSignature,
} from '@clube/theory';
import { type DrawState, evenly } from '../drawing';
import type { FindQuestion, KeyboardView } from '../keyboard/questions';
import { pick, shuffle } from '../random';
import type { MeterScore } from '../rhythm/meter-questions';
import type { Family } from '../v2/rounds';
import type { NoteName, PitchOption } from './questions';
import {
  BLACK_FLATS,
  BLACK_SHARPS,
  findOne,
  keysOfView,
  nameKey,
  nameOf,
  pitchQuestion,
  placed,
  spotQuestion,
  viewFrom,
} from './t7-common';

/** What the outlined note shows about the rule of the bar. */
export type MarkKind = 'persist' | 'bar' | 'natural' | 'replace' | 'octave' | 'continuation' | 'attack';

/** A note of a model: steps from the letter of the model, its sign (A the alteration, B the other one), its figure. */
interface ModelNote {
  readonly d: number;
  readonly sign: 'A' | 'B' | 'none' | 'natural';
  readonly figure: Figure;
  /** Tied to the next note. */
  readonly tie?: true;
}

/** A model of the catalog: its time, its notes, how many in each bar, and the notes worth asking about. */
export interface MeasureModel {
  readonly id: string;
  readonly beats: 2 | 4;
  readonly notes: readonly ModelNote[];
  readonly perBar: readonly number[];
  readonly marks: readonly { readonly at: number; readonly kind: MarkKind }[];
  /** The clef of the catalog; the models of one clef keep it (K06 is the bass clef with its octaves). */
  readonly clef?: Clef;
}

const q = (d: number, sign: ModelNote['sign'] = 'none', tie?: true): ModelNote => ({
  d,
  sign,
  figure: 'quarter',
  ...(tie ? { tie } : {}),
});
const h = (d: number, sign: ModelNote['sign'] = 'none', tie?: true): ModelNote => ({
  d,
  sign,
  figure: 'half',
  ...(tie ? { tie } : {}),
});

/** The catalog K01–K10 of the sheet, as models (the letter, the octave and the sign are drawn). */
export const MODELS: Readonly<Record<string, MeasureModel>> = {
  K01: {
    id: 'K01',
    beats: 2,
    notes: [q(0, 'A'), q(0), q(0), q(0)],
    perBar: [2, 2],
    marks: [
      { at: 1, kind: 'persist' },
      { at: 2, kind: 'bar' },
    ],
  },
  K02: {
    id: 'K02',
    beats: 4,
    notes: [q(0, 'A'), q(-1), q(0), q(-1), h(0), h(-1)],
    perBar: [4, 2],
    marks: [
      { at: 2, kind: 'persist' },
      { at: 4, kind: 'bar' },
    ],
  },
  K03: {
    id: 'K03',
    beats: 4,
    notes: [q(0, 'A'), q(0, 'natural'), q(0), q(1)],
    perBar: [4],
    marks: [{ at: 2, kind: 'natural' }],
  },
  K04: {
    id: 'K04',
    beats: 4,
    notes: [q(0, 'A'), q(0, 'B'), q(0), q(1)],
    perBar: [4],
    marks: [{ at: 2, kind: 'replace' }],
  },
  K05: {
    id: 'K05',
    beats: 4,
    notes: [q(0, 'A'), q(7), q(0), q(7)],
    perBar: [4],
    marks: [
      { at: 1, kind: 'octave' },
      { at: 2, kind: 'persist' },
      { at: 3, kind: 'octave' },
    ],
  },
  K06: {
    id: 'K06',
    beats: 4,
    notes: [q(0, 'A'), q(-7), q(0, 'natural'), q(0)],
    perBar: [4],
    marks: [
      { at: 1, kind: 'octave' },
      { at: 3, kind: 'natural' },
    ],
    clef: 'bass',
  },
  K07: {
    id: 'K07',
    beats: 2,
    notes: [h(0, 'A', true), q(0), q(0)],
    perBar: [1, 2],
    marks: [
      { at: 1, kind: 'continuation' },
      { at: 2, kind: 'attack' },
    ],
  },
  K08: {
    id: 'K08',
    beats: 2,
    notes: [h(0, 'A', true), q(0), q(0, 'A')],
    perBar: [1, 2],
    marks: [{ at: 1, kind: 'continuation' }],
  },
  K09: {
    id: 'K09',
    beats: 2,
    notes: [h(0, 'A'), q(0), q(0)],
    perBar: [1, 2],
    marks: [
      { at: 1, kind: 'bar' },
      { at: 2, kind: 'bar' },
    ],
  },
  K10: {
    id: 'K10',
    beats: 2,
    notes: [q(0, 'A'), q(0, 'none', true), h(0)],
    perBar: [2, 1],
    marks: [
      { at: 1, kind: 'persist' },
      { at: 2, kind: 'continuation' },
    ],
  },
};

/** The models of each level and family (sheet: K1/K2/K3 on K01–K02, K4 on K03–K04, K5/K6 on K05–K06, N3 on K07–K10). */
export const MODELS_OF: Readonly<Record<string, readonly string[]>> = {
  K1: ['K01', 'K02'],
  K2: ['K01', 'K02'],
  K3: ['K01', 'K02'],
  K4: ['K03', 'K04'],
  K5: ['K05', 'K06'],
  K6: ['K05', 'K06'],
  K7: ['K07', 'K08', 'K09', 'K10'],
  K8: ['K07', 'K08', 'K09', 'K10'],
  K9: ['K07', 'K08', 'K09', 'K10'],
  /** Revisão B: K7 only on the models with a tie (sheet, T7.11). */
  'K7.tied': ['K07', 'K08', 'K10'],
};

/** Places a note may take: inside the staff, one ledger line at most (no new place in T7). */
const LOWEST_STEP = -2;
const HIGHEST_STEP = 10;

/** A stretch drawn from a model, with the pitch each note sounds. */
export interface DrawnMeasure {
  readonly model: string;
  readonly score: MeterScore;
  readonly sounds: readonly PitchedNote[];
  readonly mark: { readonly at: number; readonly kind: MarkKind };
}

const SIGN_OF: Readonly<Record<'sharp' | 'flat', 'sharp' | 'flat'>> = { sharp: 'flat', flat: 'sharp' };

/** A stretch from a model: a letter, a register, a clef and a sign that keep every note in the staff and every sign simple. */
export function drawMeasure(state: DrawState, modelId: string, markKind?: MarkKind): DrawnMeasure {
  const model = MODELS[modelId]!;
  for (let tries = 0; tries < 200; tries++) {
    const clef = model.clef ?? evenly(state, 'K:clef', ['treble', 'bass'] as const);
    const a = pick(state.random, ['sharp', 'flat'] as const);
    const b = SIGN_OF[a];
    const base = Math.floor(state.random() * 9);
    const steps = model.notes.map((n) => base + n.d);
    if (steps.some((s) => s < LOWEST_STEP || s > HIGHEST_STEP)) continue;
    const letter = noteAtStep(base, clef).note.letter;
    // the signs lead to black keys: no Mi♯ nor Dó♭ in the bars of T7.6
    if (!(a === 'sharp' ? BLACK_SHARPS : BLACK_FLATS).includes(letter)) continue;
    if (model.notes.some((n) => n.sign === 'B') && !(b === 'sharp' ? BLACK_SHARPS : BLACK_FLATS).includes(letter))
      continue;
    const signOf = (n: ModelNote): PrintedSign => (n.sign === 'A' ? a : n.sign === 'B' ? b : n.sign);
    const writtenNotes: WrittenNote[] = model.notes.map((n, i) => {
      const place = noteAtStep(steps[i]!, clef);
      const tied = i > 0 && model.notes[i - 1]!.tie;
      return {
        letter: place.note.letter,
        octave: place.octave,
        sign: signOf(n),
        ...(tied ? { tiedFromPrevious: true } : {}),
      };
    });
    const bars: WrittenNote[][] = [];
    let at = 0;
    for (const count of model.perBar) {
      bars.push(writtenNotes.slice(at, at + count));
      at += count;
    }
    const sounds = effectivePitches(bars);
    const notes: MeterNote[] = model.notes.map((n, i) => ({
      figure: n.figure,
      rest: false,
      pitch: pitchedNote(writtenNotes[i]!.letter, writtenNotes[i]!.octave),
      sign: writtenNotes[i]!.sign,
      ...(n.tie ? { tie: true } : {}),
    }));
    const marks = model.marks.filter((m) => !markKind || m.kind === markKind);
    if (marks.length === 0) continue;
    const mark = evenly(state, `K:mark:${modelId}`, marks);
    const barLines = model.perBar.slice(0, -1).reduce<number[]>((acc, n) => [...acc, (acc.at(-1) ?? 0) + n], []);
    const score: MeterScore = {
      time: timeSignature(model.beats),
      clef,
      notes,
      bars: barLines,
      end: 'final',
      marked: mark.at,
    };
    return { model: modelId, score, sounds, mark };
  }
  throw new Error(`${modelId}: no stretch fits the staff`);
}

/** The name of a sound, as the options give it ("Fá♯", "Fá"). */
const soundName = (p: PitchedNote): NoteName => nameOf(p);

/** Four names for "Que nota soa aqui?": the same letter with each sign, and a neighbour natural. */
function soundOptions(state: DrawState, want: number, right: PitchedNote): PitchOption[] {
  const name = soundName(right);
  const sameLetter = (['none', 'sharp', 'flat'] as const)
    .filter((s) => s !== name.sign)
    .map((sign): NoteName => ({ letter: name.letter, sign }));
  const neighbours = [-1, 1]
    .map((d): NoteName => ({ letter: LETTERS[(letterIndex(name.letter) + d + 7) % 7]!, sign: 'none' }))
    // never another name of the same sound, of the answer or of another option (Mi♯ and Fá):
    // two names of one sound would let one be ruled out without reading the bar
    .filter((n) => !sameSound(right, n) && !sameLetter.some((o) => sameSound(spelled(right.octave, o), n)));
  const others = [...sameLetter, pick(state.random, neighbours)];
  return placed(
    state,
    want,
    { kind: 'name', name },
    others.map((n): PitchOption => ({ kind: 'name', name: n })),
  );
}

/** A name at an octave, as a pitched note. */
const spelled = (octave: number, name: NoteName): PitchedNote =>
  pitchedNote(name.letter, octave, name.sign === 'sharp' ? 1 : name.sign === 'flat' ? -1 : 0);

function sameSound(note: PitchedNote, name: NoteName): boolean {
  const accidental = name.sign === 'sharp' ? 1 : name.sign === 'flat' ? -1 : 0;
  return [-1, 0, 1].some((shift) => midiOf(pitchedNote(name.letter, note.octave + shift, accidental)) === midiOf(note));
}

/**
 * A stretch for a family: the kind of rule asked about goes through every kind of the level's
 * models before any comes again (shared by the families of the level), so every round has, in N1,
 * a sign still in force and one ended by the bar; in N2 the bequadro, the new sign and the other
 * octave; in N3 the tied continuation and the new attack.
 */
function drawFor(state: DrawState, models: readonly string[], key = models.join()): DrawnMeasure {
  const kinds = [...new Set(models.flatMap((m) => MODELS[m]!.marks.map((x) => x.kind)))];
  const kind = evenly(state, `K:kind:${key}`, kinds);
  const model = evenly(
    state,
    `K:model:${key}:${kind}`,
    models.filter((m) => MODELS[m]!.marks.some((x) => x.kind === kind)),
  );
  return drawMeasure(state, model, kind);
}

/** K1, K4, K7: the outlined note of a stretch, "Que nota soa aqui?". */
export const soundsHere = (id: string, models: string = id): Family => ({
  id,
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const drawn = drawFor(state, MODELS_OF[models]!);
    const right = drawn.sounds[drawn.mark.at]!;
    return pitchQuestion(
      state,
      'soundsHere',
      { type: 'measure', score: drawn.score },
      soundOptions(state, want, right),
      want,
    );
  },
});

/**
 * The name the usual mistake gives (the wrong card of K2, K5, K8): the sign carried past the bar,
 * dropped while still in force, given to the other octave, or confused across the tie. It is the
 * other of natural and altered at the same place.
 */
function mistakenName(drawn: DrawnMeasure): NoteName {
  const right = drawn.sounds[drawn.mark.at]!;
  if (right.note.accidental !== 0) return { letter: right.note.letter, sign: 'none' };
  const altered = drawn.score.notes.find((n) => n.sign === 'sharp' || n.sign === 'flat')!;
  return { letter: right.note.letter, sign: altered.sign! };
}

/** K2, K5, K8: four stretches with the outlined note named under each; one name is not what sounds. */
export const wrongSounding = (id: string): Family => ({
  id,
  game: 'spot',
  options: 4,
  draw: ({ state, want }) => {
    const models = MODELS_OF[id]!;
    const stretches = Array.from({ length: 4 }, () => drawFor(state, models));
    const card = (drawn: DrawnMeasure, name: NoteName): PitchOption => ({
      kind: 'card',
      visual: { type: 'measure', score: drawn.score },
      claim: { type: 'name', name },
    });
    const [wrong, ...right] = shuffle(state.random, stretches);
    return spotQuestion(
      state,
      'wrongSounding',
      want,
      card(wrong!, mistakenName(wrong!)),
      right.map((d) => card(d, soundName(d.sounds[d.mark.at]!))),
    );
  },
});

/** The keyboards of 15 keys that hold every place of each clef in T7.6, with the Dó central marked. */
const MEASURE_VIEW: Readonly<Record<Clef, KeyboardView>> = {
  treble: { ...viewFrom(pitchedNote('B', 3), 15), reference: 60 },
  bass: { ...viewFrom(pitchedNote('E', 2), 15), reference: 60 },
};

/** K3, K6, K9: "Toque a nota marcada": the pitch it sounds, the sign never repeated on the score. */
export const playMarked = (id: string): Family => ({
  id,
  game: 'find',
  draw: ({ state }): FindQuestion => {
    for (let tries = 0; tries < 50; tries++) {
      const drawn = drawFor(state, MODELS_OF[id]!);
      const target = midiOf(drawn.sounds[drawn.mark.at]!);
      const view = MEASURE_VIEW[drawn.score.clef!];
      const keys = keysOn(view);
      if (!drawn.sounds.every((p) => keys.includes(midiOf(p)))) continue;
      return findOne(state, view, { type: 'measure', score: drawn.score }, target);
    }
    throw new Error(`${id}: no stretch fits the keyboard`);
  },
});

const keysOn = keysOfView;

/** Where a written note sits (for the tests). */
export const stepOfWritten = (letter: Letter, octave: number, clef: Clef) =>
  staffPosition(pitchedNote(letter, octave), clef).step;

/** The keys of a name in a model (for the tests). */
export const nameOfKey = nameKey;
