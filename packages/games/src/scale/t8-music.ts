/**
 * T8.9 · A escala maior na música (sheet `docs/trilha/T8-escala-maior/FICHA.md`; catalog
 * `ITENS-DE-REFERENCIA.md`). The scale is always told: belonging to it is asked, never a key guessed
 * from a set of notes (no key signature, no "tonality" before T9).
 *
 * - N1: EM56 the name that belongs, EM57 the card with a note outside, EM58 the melody all in it;
 * - N2: EM59 the only note that keeps every condition, EM60 any key that does (all accepted), EM61
 *   a melody completed by local and global conditions (every valid melody accepted).
 */
import { midiOf, pitchClassOf, pitchedNote, type PitchedNote } from '@clube/theory';
import { evenly, placed } from '../drawing';
import type { FindQuestion } from '../keyboard/questions';
import { windowAround } from '../keyboard/windows';
import { nameOf } from '../pitch/names';
import { pitchQuestion } from '../pitch/pitch-question';
import type { PitchOption } from '../pitch/questions';
import { pick, shuffle } from '../random';
import type { Family } from '../v2/rounds';
import type { ScaleItem } from './questions';
import { scaleSequence } from './scale-sequence';
import { inScale, type ScaleId, scaleName, scaleRun } from './scales';
import { spotScale } from './t8-build';
import { SIMPLE_NAMES, withOctaveOf } from './t8-common';
import { outsideOf, type ScaleChoice } from './t8-order';

const pitchClass = (p: PitchedNote) => pitchClassOf(p.note);

/** Names outside a scale whose sound is not that of a note of the scale (no enharmonic rival). */
const outside = (scale: ScaleId): PitchedNote[] => {
  const sounds = new Set(scaleRun(scale).map(pitchClass));
  return SIMPLE_NAMES.map((n) => withOctaveOf(n, pitchedNote('C', 4))).filter(
    (p) => !inScale(scale, p.note) && !sounds.has(pitchClass(p)),
  );
};

/**
 * EM56 (N1): "Qual nota pertence a Sol maior?": one name of the scale (a sign of it, when it has one,
 * every other question), three outside it, none with the sound of a note of the scale; the same
 * letter with another sign first (Fá for Fá♯).
 */
export const EM56 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM56',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const scale = scaleOf(input);
    const run = scaleRun(scale).slice(0, 7);
    const signed = run.filter((n) => n.note.accidental !== 0);
    const right = pick(state.random, signed.length > 0 && evenly(state, 'EM56:signed', [true, false]) ? signed : run);
    const first = outsideOf(scale, right, state.random);
    const rest = shuffle(
      state.random,
      outside(scale).filter((p) => p.note.letter !== right.note.letter && pitchClass(p) !== pitchClass(first)),
    );
    const others = [first, ...uniqueSounds(rest)].slice(0, 3);
    return pitchQuestion(
      state,
      'inScale',
      undefined,
      placed<PitchOption>(
        state,
        want,
        { kind: 'name', name: nameOf(right) },
        others.map((p) => ({ kind: 'name', name: nameOf(p) })),
      ),
      want,
      { scale: scaleName(scale) },
    );
  },
});

/** The first of each sound (never two options that sound the same). */
const uniqueSounds = (notes: readonly PitchedNote[]) =>
  notes.filter((p, i) => notes.findIndex((o) => pitchClass(o) === pitchClass(p)) === i);

/** EM57 (N1): four cards of three names in a row of the scale; one has a name outside it. */
export const EM57 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM57',
  game: 'spot',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const scale = scaleOf(input);
    return spotScale(state, want, scale, 'outsideScale', (n) => outsideOf(scale, n, state.random));
  },
});

/**
 * EM58 (N1): three short melodies of four notes with the same ends (the tonic, two notes of the
 * scale, the tonic): one all in the scale, the others with one inner note outside it (its sign
 * changed); never a duplicate.
 */
export const EM58 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM58',
  game: 'lightning',
  options: 3,
  draw: (input) => {
    const { state, want } = input;
    const scale = scaleOf(input);
    const run = scaleRun(scale);
    const inner = shuffle(state.random, [1, 2, 3, 4]).slice(0, 2);
    const right = [run[0]!, run[inner[0]!]!, run[inner[1]!]!, run[0]!];
    const changed = (at: 1 | 2) => right.map((n, i) => (i === at ? outsideOf(scale, n, state.random) : n));
    const option = (notes: readonly PitchedNote[]): PitchOption => ({ kind: 'run', notes });
    return pitchQuestion(
      state,
      'melodyInScale',
      undefined,
      placed(state, want, option(right), [changed(1), changed(2)].map(option)),
      want,
      { scale: scaleName(scale) },
    );
  },
});

/** The names of a letter (no sign, ♯, ♭), never Mi♯, Fá♭, Si♯ or Dó♭, in a register. */
const namesOfLetter = (p: PitchedNote): PitchedNote[] =>
  SIMPLE_NAMES.filter((n) => n.letter === p.note.letter).map((n) => withOctaveOf(n, p));

/**
 * EM59 (N2): "Em Dó maior, depois do Mi, qual nota sobe e pertence à escala?": four names with
 * their register ("acima" or "abaixo" of the note given); only one keeps both conditions: the next
 * note of the scale. The others: the note of the scale the other way, a note outside the scale the
 * asked way, one outside the other way. Checked by enumerating; no two with the same sound.
 */
export const EM59 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM59',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const scale = scaleOf(input);
    const direction = evenly(state, 'EM59:way', ['up', 'down'] as const);
    const run = scaleRun(scale, direction);
    const from = pick(state.random, [1, 2, 3, 4, 5, 6]);
    const start = run[from]!;
    const right = run[from + 1]!;
    const back = run[from - 1]!;
    const goes = (p: PitchedNote) => (direction === 'up' ? midiOf(p) > midiOf(start) : midiOf(p) < midiOf(start));
    const sounds = new Set([midiOf(start), midiOf(right), midiOf(back)]);
    const outsideWay = (way: boolean, near: readonly PitchedNote[]) => {
      const found = shuffle(state.random, near.flatMap(namesOfLetter)).find(
        (p) => !inScale(scale, p.note) && goes(p) === way && !sounds.has(midiOf(p)),
      );
      if (!found) throw new Error('EM59: no note outside');
      sounds.add(midiOf(found));
      return found;
    };
    const candidates = [back, outsideWay(true, [right, run[from + 2] ?? right]), outsideWay(false, [back, start])];
    const valid = [right, ...candidates].filter((p) => inScale(scale, p.note) && goes(p));
    if (valid.length !== 1) throw new Error('EM59: not one valid note');
    const register = (p: PitchedNote) => (midiOf(p) > midiOf(start) ? ('above' as const) : ('below' as const));
    const option = (p: PitchedNote): PitchOption => ({ kind: 'name', name: nameOf(p), register: register(p) });
    return pitchQuestion(
      state,
      'validNext',
      undefined,
      placed(state, want, option(right), candidates.map(option)),
      want,
      { scale: scaleName(scale), note: start, direction },
    );
  },
});

/**
 * EM60 (N2): after the lit key, any key of the scale the asked way, up to a limit told: every such
 * key is right (the targets), two to four of them. The start does not count; the keyboard proves the
 * pitch, not the spelling.
 */
export const EM60 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM60',
  game: 'find',
  draw: (input): FindQuestion => {
    const { state } = input;
    const scale = scaleOf(input);
    const direction = evenly(state, 'EM60:way', ['up', 'down'] as const);
    const run = scaleRun(scale, direction);
    const count = evenly(state, 'EM60:count', [2, 3, 4]);
    const from = pick(
      state.random,
      Array.from({ length: 8 - count }, (_, i) => i),
    );
    const start = run[from]!;
    const targets = run.slice(from + 1, from + 1 + count);
    const limit = targets.at(-1)!;
    const view = windowAround(state, [midiOf(start), ...targets.map(midiOf)]);
    return {
      kind: 'find',
      index: state.index,
      keyboard: { ...view, lit: [midiOf(start)] },
      prompt: { type: 'inScale', scale: scaleName(scale), direction, limit },
      taps: 1,
      targets: targets.map(midiOf),
    };
  },
});

/** Every pair of notes from `between` (in the asked order) taken in order: the right melodies of two places. */
export const melodiesOf = (between: readonly PitchedNote[]): PitchedNote[][] =>
  between.flatMap((a, i) => between.slice(i + 1).map((b) => [a, b]));

/**
 * EM61 (N2): "Complete Dó–[ ]–[ ]–Sol, sempre subindo, só com notas de Dó maior": the ends given
 * (within an octave), two places; the bank has the notes of the scale between them, with their
 * register, and two names outside the scale in that range; each card may be used more than once.
 * Every melody that keeps the conditions is right (three to six of them, `melodiesOf`).
 */
export const EM61 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM61',
  game: 'sequence',
  draw: (input) => {
    const { state } = input;
    const scale = scaleOf(input);
    const direction = evenly(state, 'EM61:way', ['up', 'down'] as const);
    const run = scaleRun(scale, direction);
    const span = evenly(state, 'EM61:span', [4, 5]);
    const from = pick(
      state.random,
      Array.from({ length: 8 - span }, (_, i) => i),
    );
    const start = run[from]!;
    const end = run[from + span]!;
    const between = run.slice(from + 1, from + span);
    const lo = Math.min(midiOf(start), midiOf(end));
    const hi = Math.max(midiOf(start), midiOf(end));
    const chromatic = uniqueSounds(
      shuffle(
        state.random,
        between.map((p) => outsideOf(scale, p, state.random)).filter((p) => midiOf(p) > lo && midiOf(p) < hi),
      ),
    ).slice(0, 2);
    const item = (note: PitchedNote): ScaleItem => ({ kind: 'name', note });
    const bank = shuffle(state.random, [...between, ...chromatic].map(item));
    const chosen = pick(state.random, melodiesOf(between));
    const rights = chosen.map((n) => bank.find((b) => b.kind === 'name' && midiOf(b.note) === midiOf(n))!);
    return scaleSequence(
      state,
      {
        ask: 'melody',
        scale: scaleName(scale),
        direction,
        slots: [item(start), null, null, item(end)],
        bank,
        reusable: true,
      },
      rights,
    );
  },
});
