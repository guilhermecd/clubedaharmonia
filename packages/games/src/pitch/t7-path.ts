/**
 * T7.10 · Caminho das notas (Q1–Q6). Sheet `docs/trilha/T7-tom-e-semitom/FICHA.md`, "Caminho das
 * notas" and catalog Q01–Q16: from a start, steps of a tone or a semitone, up or down; each
 * arrival is the next start.
 *
 * - Q1, Q4 (`find`, `pitch_path`): one key per step on the keyboard, a key may come again;
 *   graded step by step from the key chosen before (`gradePitchPath`).
 * - Q2, Q5 (`pathSequence`): the arrivals put in order from a bank of names, one name more.
 * - Q3 (Relâmpago): the missing arrival among four names in order of pitch.
 * - Q6 (Ache o erro): four written paths, one with a single wrong step.
 */
import { midiOf, pathKeys, type PitchedNote } from '@clube/theory';
import { type DrawState, evenly } from '../drawing';
import type { FindQuestion } from '../keyboard/questions';
import { keysOfView, lighting } from '../keyboard/windows';
import { pick, shuffle } from '../random';
import type { Family } from '../v2/rounds';
import { nameKey, nameOf } from './names';
import { pitchQuestion, spotQuestion } from './pitch-question';
import type { PathSequenceQuestion, PitchOption, PitchVisual } from './questions';
import { spell, window8 } from './t7-common';

/** Steps of two moves the same way (N1): Q01–Q08 of the catalog, and their sizes in any order. */
const TWO_STEPS: readonly (readonly number[])[] = [
  [2, 1],
  [1, 2],
  [2, 2],
  [1, 1],
  [-1, -2],
  [-2, -1],
  [-2, -2],
  [-1, -1],
];

/** Steps of three moves with one or two changes of way (N2), as Q09–Q16: every mix of sizes and ways. */
export const THREE_STEPS: readonly (readonly number[])[] = [1, 2]
  .flatMap((a) => [1, 2].flatMap((b) => [1, 2].map((c) => [a, b, c])))
  .flatMap(([a, b, c]) =>
    [
      [1, 1, -1],
      [1, -1, 1],
      [1, -1, -1],
      [-1, -1, 1],
      [-1, 1, -1],
      [-1, 1, 1],
    ].map(([x, y, z]) => [a! * x!, b! * y!, c! * z!]),
  );

/** True when an arrival comes back to a pitch already heard (the start or an earlier arrival). */
export const comesBack = (start: number, steps: readonly number[]) => {
  const pitches = [start, ...pathKeys(start, steps)];
  return new Set(pitches).size < pitches.length;
};

const pathKey = (start: number, steps: readonly number[]) => `${start}:${steps.join(',')}`;

/** Q1 and Q4: "Comece na tecla acesa…": one key per step. */
export const pitchPath = (id: 'Q1' | 'Q4'): Family => ({
  id,
  game: 'find',
  draw: ({ state }): FindQuestion => {
    const options = id === 'Q1' ? TWO_STEPS : THREE_STEPS;
    // Q4: a way back to a pitch already played comes in every other question
    const back = id === 'Q4' && evenly(state, 'Q4:back', [true, false]);
    for (let tries = 0; tries < 200; tries++) {
      const steps = pick(
        state.random,
        options.filter((s) => id === 'Q1' || !back || comesBack(60, s)),
      );
      const view = window8(state);
      const keys = keysOfView(view);
      const starts = keys.filter(
        (k) => pathKeys(k, steps).every((a) => keys.includes(a)) && !state.used.has(pathKey(k, steps)),
      );
      if (starts.length === 0) continue;
      const start = pick(state.random, starts);
      state.used.add(pathKey(start, steps));
      return {
        kind: 'find',
        index: state.index,
        keyboard: lighting(view, [start]),
        prompt: { type: 'path', steps },
        taps: steps.length,
        targets: pathKeys(start, steps),
      };
    }
    throw new Error(`${id}: no path fits`);
  },
});

/** The written octave of the paths in names: the start between Dó4 and Dó5. */
const NAMES_LOW = 60;
const NAMES_HIGH = 72;

/** A path of names: the start spelled, the steps, and one spelling for each arrival. */
function namedPath(state: DrawState, stepsFrom: readonly (readonly number[])[], distinct: boolean, family: string) {
  for (let tries = 0; tries < 200; tries++) {
    const steps = pick(state.random, stepsFrom);
    const start = NAMES_LOW + Math.floor(state.random() * (NAMES_HIGH - NAMES_LOW + 1));
    const keys = pathKeys(start, steps);
    if (distinct && comesBack(start, steps)) continue;
    if (keys.some((k) => k < NAMES_LOW - 2 || k > NAMES_HIGH + 4)) continue;
    if (state.used.has(`${family}:${pathKey(start, steps)}`)) continue;
    state.used.add(`${family}:${pathKey(start, steps)}`);
    // one name per pitch: a pitch heard twice keeps its name
    const names = new Map<number, PitchedNote>();
    const nameFor = (k: number) => names.get(k) ?? names.set(k, spell(state, k)).get(k)!;
    return { start: nameFor(start), steps, arrivals: keys.map(nameFor) };
  }
  throw new Error(`${family}: no path of names`);
}

/** Q2 and Q5: "Monte o caminho": the arrivals in order from the bank, one name that does not fit. */
export const pathSequence = (id: 'Q2' | 'Q5'): Family => ({
  id,
  game: 'sequence',
  draw: ({ state }): PathSequenceQuestion => {
    const { start, steps, arrivals } = namedPath(state, id === 'Q2' ? TWO_STEPS : THREE_STEPS, true, id);
    const used = [start, ...arrivals].map(midiOf);
    // the extra name: a pitch next to the path, not on it and never another name of a pitch on it
    const near = [...new Set(used.flatMap((k) => [k - 2, k - 1, k + 1, k + 2]))].filter((k) => !used.includes(k));
    const extra = spell(state, pick(state.random, near));
    const cards = shuffle(state.random, [...arrivals, extra]);
    const answer = arrivals.map((a) => cards.indexOf(a));
    return { kind: 'pathSequence', index: state.index, start, steps, cards, answer };
  },
});

/** Q3: "Qual nota falta no caminho?": four names from low to high, the right one where the round planned. */
export const Q3: Family = {
  id: 'Q3',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const { start, steps, arrivals } = namedPath(state, TWO_STEPS, true, 'Q3');
    const gap = evenly(state, 'Q3:gap', [0, 1]);
    const right = arrivals[gap]!;
    const r = midiOf(right);
    // in order of pitch: `want` names below the right one, the others above; none with its sound
    const below = [r - 1, r - 2, r - 3].slice(0, want).reverse();
    const above = [r + 1, r + 2, r + 3].slice(0, 3 - want);
    const pitches = [...below, r, ...above];
    const options = pitches.map((k): PitchOption => ({
      kind: 'name',
      name: nameOf(k === r ? right : spell(state, k)),
    }));
    if (new Set(options.map((o) => (o.kind === 'name' ? nameKey(o.name) : ''))).size !== 4) {
      return Q3.draw({ state, want, round: 0, extra: undefined });
    }
    const visual: PitchVisual = { type: 'path', start, steps, names: arrivals.map((a, i) => (i === gap ? null : a)) };
    return pitchQuestion(state, 'missingNote', visual, options, want);
  },
};

/** Q6: four written paths of four notes; one has a single wrong step (its last arrival a semitone off). */
export const Q6: Family = {
  id: 'Q6',
  game: 'spot',
  options: 4,
  draw: ({ state, want }) => {
    const card = (path: ReturnType<typeof namedPath>, names: readonly PitchedNote[]): PitchOption => ({
      kind: 'card',
      visual: { type: 'path', start: path.start, steps: path.steps, names },
      claim: { type: 'none' },
    });
    const paths = Array.from({ length: 4 }, () => namedPath(state, THREE_STEPS, false, 'Q6'));
    const [wrongPath, ...rightPaths] = paths;
    const last = midiOf(wrongPath!.arrivals.at(-1)!);
    const before = [wrongPath!.start, ...wrongPath!.arrivals].map(midiOf);
    // a semitone off, never a pitch the path already has (only the last step is wrong)
    const off = shuffle(state.random, [last - 1, last + 1]).find((k) => !before.includes(k));
    if (off === undefined) return Q6.draw({ state, want, round: 0, extra: undefined });
    const wrongNames = [...wrongPath!.arrivals.slice(0, -1), spell(state, off)];
    return spotQuestion(
      state,
      'wrongPath',
      want,
      card(wrongPath!, wrongNames),
      rightPaths.map((p) => card(p, p.arrivals)),
    );
  },
};

/** The paths a question asks for: start and steps (for the round's checks). */
export const pathsOf = (q: {
  kind: string;
  prompt?: { type: string; steps?: readonly number[] };
  keyboard?: { lit: readonly number[] };
}) => (q.kind === 'find' && q.prompt?.type === 'path' ? [{ start: q.keyboard!.lit[0]!, steps: q.prompt.steps! }] : []);
