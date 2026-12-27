/**
 * T8.8 · Reconhecendo a escala maior pelo ouvido (sheet `docs/trilha/T8-escala-maior/FICHA.md`, "Eixo
 * auditivo"; catalog `ITENS-DE-REFERENCIA.md`). Three things kept apart:
 *
 * - N1, contrast with a reference: EM47 the same structure, EM48 the different one, EM49 the same
 *   group of four (partial coverage of the structure, graded ✓ or ✗ like any choice);
 * - N2, a sound matched to a picture: EM50 a diagram of steps, EM51 a keyboard, EM52 a staff (the
 *   start heard alone first, when the exact pitch matters);
 * - N3, telling it apart alone: EM53 and EM54 one run classified (major or not, going up or down),
 *   EM55 the only major among three, with no model (a choice, not a classification alone).
 *
 * Every run that is compared has eight notes, the same ends and the same way; a run that is not
 * major has one inner note moved a semitone (never a repeated note, never a turn of direction, never
 * a duplicate of another option). Piano, 400 ms a note, a note every 500 ms, all at the same level.
 * Every sound must be heard to its end with the app's sound on before the answers open
 * (`mustHear`, `soundRequired`): nothing here asks for absolute pitch or for the place of the change.
 */
import { MAJOR_STEPS_UP, type PitchedNote, midiOf } from '@clube/theory';
import { type DrawState, evenly } from '../drawing';
import type { ListenOption, ListenPrompt, ListenQuestion, Sound } from '../listen/questions';
import { pick, shuffle } from '../random';
import type { Family } from '../v2/rounds';
import { type ScaleId, T8_SCALES, runSound, scaleRun, scaleWindow } from './t8-common';
import { alteredOf } from './t8-order';

/** The major scale going up, in semitones from the tonic. */
export const MAJOR_SHAPE: readonly number[] = [0, ...MAJOR_STEPS_UP.map((_, i) => MAJOR_STEPS_UP.slice(0, i + 1).reduce((a, b) => a + b, 0))];

const same = (a: readonly number[], b: readonly number[]) => a.join() === b.join();

/**
 * Every shape with one inner note moved a semitone up or down, still going one way with no note
 * twice and the same ends: the runs that are not this one by a single change.
 */
export function oneChanged(shape: readonly number[]): number[][] {
  const out: number[][] = [];
  for (let i = 1; i < shape.length - 1; i++) {
    for (const d of [-1, 1]) {
      const moved = shape.map((v, j) => (j === i ? v + d : v));
      const oneWay = moved.every((v, j) => j === 0 || v > moved[j - 1]!);
      if (oneWay && !out.some((o) => same(o, moved))) out.push(moved);
    }
  }
  return out;
}

/** Shapes of eight that are not major: the major one with an inner note moved a semitone. */
export const NOT_MAJOR: readonly (readonly number[])[] = oneChanged(MAJOR_SHAPE);

/**
 * EM50: the shapes not major whose steps are all tones and semitones (the 3rd or the 7th a semitone
 * lower, the 4th a semitone higher). A diagram shows only T and ST, the steps the student knows: a
 * step of three semitones has no name before the intervals (T10), so it never shows.
 */
export const TONES_ONLY: readonly (readonly number[])[] = NOT_MAJOR.filter((s) =>
  s.every((v, i) => i === 0 || v - s[i - 1]! === 1 || v - s[i - 1]! === 2),
);

/** Tonics of the runs heard (Fá3 to Sol4): every run between Dó2 and Dó6, the register varied. */
const TONICS = [53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67];

/** The keys of a shape from a tonic, going up or down (down: from the upper end to the tonic). */
const keysOf = (tonic: number, shape: readonly number[], direction: 'up' | 'down') => {
  const up = shape.map((s) => tonic + s);
  return direction === 'up' ? up : [...up].reverse();
};

/** A listening question of T8: heard to its end with the sound on before answering. */
function listen(
  state: DrawState,
  prompt: ListenPrompt,
  sounds: readonly Sound[],
  options: readonly ListenOption[],
  correctIndex: number,
  more: Partial<ListenQuestion> = {},
): ListenQuestion {
  return {
    kind: 'listen',
    index: state.index,
    prompt,
    sounds,
    options,
    correctIndex,
    mustHear: true,
    soundRequired: true,
    ...more,
  };
}

const soundOptions = (n: number): ListenOption[] =>
  (['sound1', 'sound2', 'sound3'] as const).slice(0, n).map((value) => ({ kind: 'text', value }));

/** A tonic not used by the last question (the register moves from question to question). */
function tonicFor(state: DrawState): number {
  const tonic = pick(
    state.random,
    TONICS.filter((t) => t !== state.lastFirst),
  );
  state.lastFirst = tonic;
  return tonic;
}

/**
 * EM47 and EM48 (N1): a reference, then two runs from the same tonic the same way; one has the
 * reference's structure (the same notes), the other one inner note a semitone away. EM47 asks for the
 * same one, EM48 for the different one. The reference is major or not, in turn.
 */
export const compareWhole = (id: 'EM47' | 'EM48'): Family => ({
  id,
  game: 'listen',
  options: 2,
  draw: ({ state, want }) => {
    const tonic = tonicFor(state);
    const direction = evenly(state, `${id}:way`, ['up', 'down'] as const);
    const major = id === 'EM48' || evenly(state, `${id}:major`, [true, false]);
    const reference = major ? MAJOR_SHAPE : pick(state.random, NOT_MAJOR);
    const other = pick(
      state.random,
      oneChanged(reference).filter((s) => !same(s, reference)),
    );
    // EM47: the right one is the same; EM48: the right one is the other
    const [first, second] = (id === 'EM47') === (want === 0) ? [reference, other] : [other, reference];
    const sounds = [reference, first!, second!].map((s) => runSound(keysOf(tonic, s, direction)));
    return listen(
      state,
      id === 'EM47' ? 't8SameStructure' : 't8DifferentStructure',
      sounds,
      soundOptions(2),
      want,
      { reference: true },
    );
  },
});

/** The first group of four of the major scale (T–T–ST), in semitones. */
const GROUP: readonly number[] = MAJOR_SHAPE.slice(0, 4);

/** EM49 (N1): a group of four as reference; the same one or one with an inner note moved, from the same note. */
export const EM49: Family = {
  id: 'EM49',
  game: 'listen',
  options: 2,
  draw: ({ state, want }) => {
    const tonic = tonicFor(state);
    const direction = evenly(state, 'EM49:way', ['up', 'down'] as const);
    const other = pick(state.random, oneChanged(GROUP));
    const [first, second] = want === 0 ? [GROUP, other] : [other, GROUP];
    const sounds = [GROUP, first!, second!].map((s) => runSound(keysOf(tonic, s, direction)));
    return listen(state, 't8SameSegment', sounds, soundOptions(2), want, { reference: true });
  },
};

const stepsOfShape = (shape: readonly number[]) => shape.slice(1).map((v, i) => v - shape[i]!);

/**
 * EM50 (N2): one run going up, major or not in turn; three still diagrams of steps: its own and two
 * others (the major one among them when the run is not major). The question never says "maior".
 */
export const EM50: Family = {
  id: 'EM50',
  game: 'listen',
  options: 3,
  draw: ({ state, want }) => {
    const tonic = tonicFor(state);
    const major = evenly(state, 'EM50:major', [true, false]);
    const heard = major ? MAJOR_SHAPE : pick(state.random, TONES_ONLY);
    const pool = shuffle(
      state.random,
      TONES_ONLY.filter((s) => !same(s, heard)),
    );
    const others = major ? pool.slice(0, 2) : [MAJOR_SHAPE, pool[0]!];
    const option = (s: readonly number[]): ListenOption => ({ kind: 'steps', value: stepsOfShape(s) });
    const rest = shuffle(state.random, others.map(option));
    const options = [...rest.slice(0, want), option(heard), ...rest.slice(want)];
    return listen(state, 't8WhichSteps', [runSound(keysOf(tonic, heard, 'up'))], options, want);
  },
};

/** Four notes in a row of a scale, going up, spelled (for EM52) and as keys. */
function groupOfScale(state: DrawState, scale: ScaleId) {
  const run = scaleRun(scale);
  const from = pick(state.random, [0, 1, 2, 3, 4]);
  return run.slice(from, from + 4);
}

/**
 * EM51 (N2): the start alone, then four notes going up; two still keyboards, the same keys lit but
 * one inner key a semitone away. The start heard alone tells the exact pitch.
 */
export const EM51: Family = {
  id: 'EM51',
  game: 'listen',
  options: 2,
  draw: ({ state, want }) => {
    const scale = evenly(state, 'T8.8:scale', T8_SCALES);
    const group = groupOfScale(state, scale);
    const keys = group.map(midiOf);
    const at = pick(state.random, [1, 2]);
    const moved = keys.map((k, i) => (i === at ? midiOf(alteredOf(group[i]!, state.random)) : k));
    const ok = moved.every((k, i) => i === 0 || k > moved[i - 1]!);
    const wrong = ok ? moved : keys.map((k, i) => (i === at ? k + (keys[i + 1]! - k > 1 ? 1 : -1) : k));
    const view = scaleWindow(state, [...keys, ...wrong], 10);
    const option = (lit: readonly number[]): ListenOption => ({ kind: 'keys', value: { ...view, lit } });
    const options = want === 0 ? [option(keys), option(wrong)] : [option(wrong), option(keys)];
    return listen(state, 't8WhichKeys', [runSound([keys[0]!]), runSound(keys)], options, want);
  },
};

/**
 * EM52 (N2): the start alone, then four notes going up; two staves of the same clef and register with
 * the same ends, one with an inner note's sign changed (Si♭ for Si): never another spelling of the
 * same sound (a sound has no spelling).
 */
export const EM52: Family = {
  id: 'EM52',
  game: 'listen',
  options: 2,
  draw: ({ state, want }) => {
    const scale = evenly(state, 'T8.8:scale', T8_SCALES);
    const group = groupOfScale(state, scale);
    // an inner note with another sign, still going up with no note twice
    const wrongs = [1, 2].flatMap((at) =>
      ([0, 1, -1] as const)
        .filter((a) => a !== group[at]!.note.accidental)
        .map((accidental) => group.map((n, i): PitchedNote => (i === at ? { ...n, note: { ...n.note, accidental } } : n)))
        .filter((run) => !isWhiteAlteredRun(run) && run.every((n, i) => i === 0 || midiOf(n) > midiOf(run[i - 1]!))),
    );
    const wrong = pick(state.random, wrongs);
    const option = (value: readonly PitchedNote[]): ListenOption => ({ kind: 'staff', value, clefSign: 'treble' });
    const options = want === 0 ? [option(group), option(wrong)] : [option(wrong), option(group)];
    const heard = group.map(midiOf);
    return listen(state, 't8WhichStaff', [runSound([heard[0]!]), runSound(heard)], options, want);
  },
};

/** True when a run has Mi♯, Fá♭, Si♯ or Dó♭. */
const isWhiteAlteredRun = (run: readonly PitchedNote[]) =>
  run.some(
    (p) =>
      (p.note.accidental === 1 && (p.note.letter === 'E' || p.note.letter === 'B')) ||
      (p.note.accidental === -1 && (p.note.letter === 'F' || p.note.letter === 'C')),
  );

/** EM53 (up) and EM54 (down) (N3): one run, major or not by the place of the right answer. */
export const classify = (id: 'EM53' | 'EM54'): Family => ({
  id,
  game: 'listen',
  options: 2,
  draw: ({ state, want }) => {
    const tonic = tonicFor(state);
    const direction = id === 'EM53' ? 'up' : 'down';
    const shape = want === 0 ? MAJOR_SHAPE : pick(state.random, NOT_MAJOR);
    return listen(
      state,
      id === 'EM53' ? 't8IsMajorUp' : 't8IsMajorDown',
      [runSound(keysOf(tonic, shape, direction))],
      [
        { kind: 'text', value: 'major' },
        { kind: 'text', value: 'notMajor' },
      ],
      want,
    );
  },
});

/** EM55 (N3): three runs from the same tonic the same way, one major; no reference. */
export const EM55: Family = {
  id: 'EM55',
  game: 'listen',
  options: 3,
  draw: ({ state, want }) => {
    const tonic = tonicFor(state);
    const direction = evenly(state, 'EM55:way', ['up', 'down'] as const);
    const others = shuffle(state.random, NOT_MAJOR).slice(0, 2);
    const shapes = [...others.slice(0, want), MAJOR_SHAPE, ...others.slice(want)];
    return listen(
      state,
      't8WhichMajor',
      shapes.map((s) => runSound(keysOf(tonic, s, direction))),
      soundOptions(3),
      want,
    );
  },
};
