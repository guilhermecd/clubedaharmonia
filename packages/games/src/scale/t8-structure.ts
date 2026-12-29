/**
 * T8 · the structure of the major scale: its tones and semitones (sheet
 * `docs/trilha/T8-escala-maior/FICHA.md`; catalog `ITENS-DE-REFERENCIA.md`).
 *
 * - T8.2.N1 (Dó maior): EM07 tone or semitone between neighbours, EM08 the pair with the distance
 *   asked, EM09 the key a tone or a semitone away (Ache no instrumento);
 * - T8.2.N2: EM10 the major formula among three, EM11 the formula built (Monte a sequência: one whole
 *   and two with gaps per round, a bank of T and ST that never tells how many), EM12 where the
 *   semitones are, EM13 the card with the wrong step (Ache o erro);
 * - T8.2.N3: EM14 T–T–ST on the keyboard, EM15 the scale continued from a given beginning, EM16 the
 *   whole of Dó maior, EM17 the note that keeps the pattern (Caminho das notas, `pitch_path`);
 * - T8.6: EM30 the formula going down, EM36 the next note going down.
 */
import {
  MAJOR_STEPS_DOWN,
  MAJOR_STEPS_UP,
  majorScale,
  midiOf,
  pitchedNote,
  type PitchedNote,
  stepsOf,
} from '@clube/theory';
import { evenly, placed } from '../drawing';
import type { FindQuestion } from '../keyboard/questions';
import { keysOfView, windowAround } from '../keyboard/windows';
import { nameOf } from '../pitch/names';
import { pair, pitchQuestion, spotQuestion } from '../pitch/pitch-question';
import type { PitchOption } from '../pitch/questions';
import { pick, shuffle } from '../random';
import type { Family } from '../v2/rounds';
import type { ScaleItem } from './questions';
import { scaleSequence } from './scale-sequence';
import { scaleName, scaleRun } from './scales';
import { otherNames, SIMPLE_NAMES, withOctaveOf } from './t8-common';
import { alteredOf, type ScaleChoice } from './t8-order';

/** Neighbour pairs of Dó maior going up (Dó–Ré … Si–Dó), with their size. */
const C_PAIRS = scaleRun('C')
  .slice(0, 7)
  .map((low, i) => ({ low, high: scaleRun('C')[i + 1]!, size: MAJOR_STEPS_UP[i]! }));

/** EM07 (T8.2.N1): a neighbour pair of Dó maior, either way: "Tom ou semitom?" (the right one at `want`). */
export const EM07: Family = {
  id: 'EM07',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const size = want === 0 ? 1 : 2;
    const { low, high } = pick(
      state.random,
      C_PAIRS.filter((p) => p.size === size),
    );
    const up = evenly(state, 'EM07:way', [true, false]);
    return pitchQuestion(
      state,
      'distance',
      { type: 'names', pair: up ? pair(low, high) : pair(high, low) },
      [
        { kind: 'word', value: 'semitone' },
        { kind: 'word', value: 'tone' },
      ],
      want,
      { scale: scaleName('C') },
    );
  },
};

/** EM08 (T8.2.N1): three neighbour pairs of Dó maior, only one with the distance asked. */
export const EM08: Family = {
  id: 'EM08',
  game: 'lightning',
  options: 3,
  draw: ({ state, want }) => {
    const tone = evenly(state, 'EM08:size', [true, false]);
    const rights = C_PAIRS.filter((p) => (p.size === 2) === tone);
    const wrongs = shuffle(
      state.random,
      C_PAIRS.filter((p) => (p.size === 2) !== tone),
    ).slice(0, 2);
    const right = pick(state.random, rights);
    const option = (p: (typeof C_PAIRS)[number]): PitchOption => ({ kind: 'pair', pair: pair(p.low, p.high) });
    return pitchQuestion(
      state,
      tone ? 'whichPairTone' : 'whichPairSemitone',
      undefined,
      placed(state, want, option(right), wrongs.map(option)),
      want,
      { scale: scaleName('C') },
    );
  },
};

/**
 * EM09 (T8.2.N1): from a note of Dó maior, lit and named, a tone or a semitone up or down. The key
 * may be black (a tone above Mi is Fá♯): the distance is the point, not the scale.
 */
export const EM09: Family = {
  id: 'EM09',
  game: 'find',
  draw: ({ state }): FindQuestion => {
    const distance = evenly(state, 'EM09:distance', [1, 2] as const);
    const direction = evenly(state, 'EM09:way', ['up', 'down'] as const);
    const octave = evenly(state, 'EM09:octave', [3, 4]);
    const from = pick(state.random, majorScale(pitchedNote('C', octave)));
    const start = midiOf(from);
    const target = start + (direction === 'up' ? distance : -distance);
    const view = windowAround(state, [start, target], 8);
    return {
      kind: 'find',
      index: state.index,
      keyboard: { ...view, lit: [start] },
      prompt: { type: 'move', distance, direction, from },
      taps: 1,
      targets: [target],
    };
  },
};

/** Every formula of seven steps with two semitones and five tones (12 semitones), by the places of the ST. */
const FORMULAS: readonly (readonly number[])[] = [0, 1, 2, 3, 4, 5, 6].flatMap((a) =>
  [0, 1, 2, 3, 4, 5, 6].filter((b) => b > a).map((b) => [0, 1, 2, 3, 4, 5, 6].map((i) => (i === a || i === b ? 1 : 2))),
);
const same = (a: readonly number[], b: readonly number[]) => a.join() === b.join();

/**
 * EM10 (T8.2.N2) and EM30 (T8.6.N1): the formula of the major scale going up (EM10) or down from
 * the upper tonic (EM30), among three of seven steps and 12 semitones each, their semitones in
 * other places. EM30 always has the formula going up among the wrong ones.
 */
export const formulaChoice = (id: 'EM10' | 'EM30'): Family => ({
  id,
  game: 'lightning',
  options: 3,
  draw: ({ state, want }) => {
    const right = id === 'EM10' ? MAJOR_STEPS_UP : MAJOR_STEPS_DOWN;
    const other = id === 'EM10' ? MAJOR_STEPS_DOWN : MAJOR_STEPS_UP;
    // EM10 leaves out the formula going down (a different question, EM30's)
    const pool = shuffle(
      state.random,
      FORMULAS.filter((f) => !same(f, right) && !same(f, other)),
    );
    const wrongs = id === 'EM30' ? [[...other], pool[0]!] : pool.slice(0, 2);
    const option = (steps: readonly number[]): PitchOption => ({ kind: 'steps', steps });
    return pitchQuestion(
      state,
      id === 'EM10' ? 'majorFormula' : 'stepsDown',
      undefined,
      placed(state, want, option(right), wrongs.map(option)),
      want,
      { direction: id === 'EM10' ? 'up' : 'down' },
    );
  },
});

const ST: ScaleItem = { kind: 'step', value: 1 };
const T: ScaleItem = { kind: 'step', value: 2 };

/**
 * EM11 (T8.2.N2, proposal T8-R02): the steps of the major scale going up, from a bank of T and ST
 * each usable many times. Of the three of a round, one whole (seven empty places) and two with 1 to
 * 3 empty places; only the whole one is a production of the whole formula.
 */
export const EM11: Family = {
  id: 'EM11',
  game: 'sequence',
  draw: ({ state }) => {
    const whole = evenly(state, 'EM11:shape', ['whole', 'gaps', 'gaps']) === 'whole';
    const items = MAJOR_STEPS_UP.map((s) => (s === 1 ? ST : T));
    const empty = whole
      ? new Set([0, 1, 2, 3, 4, 5, 6])
      : new Set(shuffle(state.random, [0, 1, 2, 3, 4, 5, 6]).slice(0, evenly(state, 'EM11:gaps', [1, 2, 3])));
    return scaleSequence(
      state,
      {
        ask: 'buildSteps',
        direction: 'up',
        slots: items.map((item, i) => (empty.has(i) ? null : item)),
        bank: [ST, T],
        reusable: true,
      },
      items.filter((_, i) => empty.has(i)),
    );
  },
};

/** EM12 (T8.2.N2): where the semitones are, by degrees (3–4 and 7–8), among three pairs of places. */
export const EM12: Family = {
  id: 'EM12',
  game: 'lightning',
  options: 3,
  draw: ({ state, want }) => {
    const places = [1, 2, 3, 4, 5, 6, 7].flatMap((a) =>
      [1, 2, 3, 4, 5, 6, 7].filter((b) => b > a + 1).map((b) => [a, b]),
    );
    const wrongs = shuffle(
      state.random,
      places.filter(([a, b]) => !(a === 3 && b === 7)),
    ).slice(0, 2);
    const option = (at: readonly number[]): PitchOption => ({ kind: 'semitones', at });
    return pitchQuestion(
      state,
      'whereSemitones',
      undefined,
      placed(state, want, option([3, 7]), wrongs.map(option)),
      want,
    );
  },
};

/**
 * EM13 (T8.2.N2): four neighbour pairs of Dó maior, each with "tom" or "semitom" written; one is
 * wrong, a tone called a semitone or the other way round (alternating in the round).
 */
export const EM13: Family = {
  id: 'EM13',
  game: 'spot',
  options: 4,
  draw: ({ state, want }) => {
    const wrongSize = evenly(state, 'EM13:wrong', [1, 2]);
    const [wrong] = shuffle(
      state.random,
      C_PAIRS.filter((p) => p.size === wrongSize),
    );
    const right = shuffle(
      state.random,
      C_PAIRS.filter((p) => p !== wrong),
    ).slice(0, 3);
    const card = (p: (typeof C_PAIRS)[number], size: number): PitchOption => ({
      kind: 'card',
      visual: { type: 'names', pair: pair(p.low, p.high) },
      claim: { type: 'word', value: size === 1 ? 'semitone' : 'tone' },
    });
    const q = spotQuestion(
      state,
      'wrongStep',
      want,
      card(wrong!, 3 - wrongSize),
      right.map((p) => card(p, p.size)),
    );
    return { ...q, scale: scaleName('C') };
  },
};

/** A Caminho das notas of T8 on a keyboard that holds every key, with margins. */
function pathQuestion(
  state: Parameters<Family['draw']>[0]['state'],
  given: readonly number[],
  targets: readonly number[],
  prompt: FindQuestion['prompt'],
): FindQuestion {
  const view = windowAround(state, [...given, ...targets]);
  return {
    kind: 'find',
    index: state.index,
    keyboard: { ...view, lit: [...given] },
    prompt,
    taps: targets.length,
    targets: [...targets],
  };
}

/** EM14 (T8.2.N3): from Dó (or from Sol: the same T–T–ST), the steps told. */
export const EM14: Family = {
  id: 'EM14',
  game: 'find',
  draw: ({ state }) => {
    const octave = evenly(state, 'EM14:octave', [3, 4]);
    const run = majorScale(pitchedNote('C', octave)).map(midiOf);
    const from = evenly(state, 'EM14:from', [0, 4]);
    const keys = run.slice(from, from + 4);
    return pathQuestion(state, [keys[0]!], keys.slice(1), { type: 'path', steps: [2, 2, 1] });
  },
};

/**
 * EM15, EM16 (T8.2.N3), EM27 (T8.4, T8.5) and EM34 (T8.6.N2): a scale built on the keyboard, its
 * steps never told. EM15 has its first four notes given (lit), the next four asked; EM16 and EM27 go
 * up from the lower tonic, EM34 down from the upper one, seven keys each.
 */
export const scalePath = (id: 'EM15' | 'EM16' | 'EM27' | 'EM34', scaleOf: ScaleChoice): Family => ({
  id,
  game: 'find',
  draw: (input) => {
    const { state } = input;
    const scale = scaleOf(input);
    const direction = id === 'EM34' ? 'down' : 'up';
    // the register of names, or an octave lower for Dó, Ré and Fá: the keyboard moves between questions
    const octaveDown = scale !== 'Bb' && scale !== 'G' && evenly(state, `${id}:octave`, [true, false]);
    const low = scaleRun(scale, 'up').map((p) => midiOf(p) - (octaveDown ? 12 : 0));
    const keys = direction === 'up' ? low : [...low].reverse();
    const given = id === 'EM15' ? keys.slice(0, 4) : keys.slice(0, 1);
    return pathQuestion(state, given, keys.slice(given.length), {
      type: 'scalePath',
      scale: scaleName(scale),
      direction,
    });
  },
});

/**
 * EM17 (T8.2.N3): Dó maior from Dó, a few names given and the next one asked: the right name, the
 * same letter with a sign, the next letter and the letter before with a sign.
 */
export const EM17: Family = {
  id: 'EM17',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const run = scaleRun('C');
    const at = evenly(state, 'EM17:at', [2, 3, 4, 5, 6, 7]);
    const right = run[at]!;
    const others = otherNames(state, right);
    const options = placed<PitchOption>(
      state,
      want,
      { kind: 'name', name: nameOf(right) },
      others.map((p) => ({ kind: 'name', name: nameOf(p) })),
    );
    return pitchQuestion(
      state,
      'completesPattern',
      { type: 'run', notes: [...run.slice(0, at), null] },
      options,
      want,
      { scale: scaleName('C'), direction: 'up' },
    );
  },
};

/**
 * EM36 (T8.6.N2): from a note of the scale, the next one going down: the right one, the same letter
 * with another sign, the letter after it and the note just above; never two with the same sound.
 */
export const EM36 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM36',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const scale = scaleOf(input);
    const run = scaleRun(scale, 'down');
    const from = evenly(state, 'EM36:from', [0, 1, 2, 3, 4, 5, 6]);
    const start = run[from]!;
    const right = run[from + 1]!;
    const s = midiOf(start);
    const below = run[from + 2];
    const candidates: { note: PitchedNote; register: 'above' | 'below' }[] = [
      { note: alteredOf(right, state.random), register: 'below' },
      ...(below ? [{ note: below, register: 'below' as const }] : []),
    ];
    const sounds = new Set([midiOf(right), s]);
    const others = candidates.filter(({ note }) => {
      const ok = !sounds.has(midiOf(note));
      sounds.add(midiOf(note));
      return ok;
    });
    // a note just above or below, by a semitone, when one went missing
    for (const d of [1, 2, -3, -4]) {
      if (others.length >= 3) break;
      const k = s + d;
      if (sounds.has(k)) continue;
      sounds.add(k);
      others.push({ note: pick(state.random, simpleNames(k)), register: d > 0 ? 'above' : 'below' });
    }
    const option = (o: { note: PitchedNote; register: 'above' | 'below' }): PitchOption => ({
      kind: 'name',
      name: nameOf(o.note),
      register: o.register,
    });
    return pitchQuestion(
      state,
      'nextInScale',
      undefined,
      placed(state, want, option({ note: right, register: 'below' }), others.slice(0, 3).map(option)),
      want,
      { scale: scaleName(scale), note: start, direction: 'down' },
    );
  },
});

/** The simple spellings of a key, never Mi♯, Fá♭, Si♯ or Dó♭. */
function simpleNames(midi: number): PitchedNote[] {
  return SIMPLE_NAMES.map((n) => {
    for (const octave of [2, 3, 4, 5, 6]) {
      const p = withOctaveOf(n, pitchedNote('C', octave));
      if (midiOf(p) === midi) return p;
    }
    return undefined;
  }).filter((p): p is PitchedNote => p !== undefined);
}

/** The keys of a keyboard: for the round checks (`keysOfView`). */
export const keysOfQuestion = (q: FindQuestion) => keysOfView(q.keyboard);

/** The steps of a run: for the tests. */
export const stepsOfRun = stepsOf;
