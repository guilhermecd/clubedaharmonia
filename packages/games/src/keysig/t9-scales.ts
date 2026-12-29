/**
 * T9.4 · Armaduras e escalas maiores (sheet `docs/trilha/T9-armaduras-de-clave/FICHA.md`; families
 * AC23–AC30). The key signature comes from the major scale built in T8 (its seven names and the
 * formula T–T–ST–T–T–T–ST), never from a table to memorize; "escala maior correspondente" is never
 * the key of a piece.
 *
 * - AC23 the alterations of a scale shown whole; AC24 the key signature of a scale shown whole;
 * - AC25 (Monte a sequência) the two signs of Ré or Si♭ maior in the order written;
 * - AC26 the major scale of a key signature; AC27 (Pares) three key signatures to their scales;
 * - AC28 (Monte a sequência) the scale of a key signature from its tonic, names and signs chosen apart;
 * - AC29 the tones and semitones of a run of eight names (a major scale, or one with a sign missing
 *   or added): the steps are read, never the name of the scale;
 * - AC30 (Ache o erro) the run of eight names that does not follow the major pattern.
 */
import { type Clef, type Letter, midiOf, pitchedNote, type PitchedNote } from '@clube/theory';
import { clefInTurn } from '../drawing';
import { pitchQuestion, spotQuestion } from '../pitch/pitch-question';
import type { PitchOption } from '../pitch/questions';
import { shuffle } from '../random';
import type { ScaleItem } from '../scale/questions';
import { scaleSequence, SPELLING_BANK } from '../scale/scale-sequence';
import { MAJOR_SHAPE, type ScaleId, scaleName, scaleRun } from '../scale/scales';
import type { Family, FamilyDraw } from '../v2/rounds';
import type { KeyPairsQuestion } from './questions';
import { keyNames, signsOf } from './signatures';
import { keyStaff, T9_KEYS } from './t9-common';
import type { KeyChoice } from './t9-function';
import { orderSequence } from './t9-signs';

const runKey = (notes: readonly PitchedNote[]) => notes.map((n) => `${n.note.letter}${n.note.accidental}`).join(',');

/** The right option at `want`, the others shuffled around it. */
function around<T>(input: FamilyDraw, right: T, others: readonly T[]): T[] {
  const rest = shuffle(input.state.random, others);
  return [...rest.slice(0, input.want), right, ...rest.slice(input.want)];
}

/** Three others of the five, shuffled. */
const othersOf = (input: FamilyDraw, key: ScaleId) =>
  shuffle(
    input.state.random,
    T9_KEYS.filter((k) => k !== key),
  ).slice(0, 3);

/** The names of a key signature as pitched notes (octave never shown). */
const keyRun = (id: ScaleId): PitchedNote[] => keyNames(id).map((n) => pitchedNote(n.letter, 4, n.accidental));

/**
 * AC23: "Que alterações tem esta escala maior?": the scale shown whole; four sets of names: its own,
 * one sign left out, one added (the next of the order), another spelling of a sign, none at all.
 */
export const AC23 = (keyOf: KeyChoice): Family => ({
  id: 'AC23',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const key = keyOf(input);
    const right = keyRun(key);
    const sharp = (l: Letter) => pitchedNote(l, 4, 1);
    const flat = (l: Letter) => pitchedNote(l, 4, -1);
    const pool: PitchedNote[][] = [
      right.slice(0, 1),
      right.slice(1),
      [...right, right[0]?.note.accidental === -1 ? flat('A') : sharp('G')],
      right.map((n) => (n.note.letter === 'F' ? flat('G') : n.note.letter === 'B' ? sharp('A') : n)),
      [],
      [sharp('F')],
      [flat('B')],
      [sharp('F'), sharp('C')],
      [flat('B'), flat('E')],
    ];
    const seen = new Set([runKey(right)]);
    const others = shuffle(state.random, pool).filter((set) => {
      const k = runKey(set);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    // a set left out, added or respelled first: the mistakes the sheet names
    const options = around<PitchOption>(
      input,
      { kind: 'run', notes: right },
      others.slice(0, 3).map((notes) => ({ kind: 'run', notes })),
    );
    return pitchQuestion(state, 'scaleAlterations', { type: 'run', notes: scaleRun(key) }, options, want);
  },
});

/** AC24: "Qual é a armadura desta escala maior?": the scale shown whole; four key signatures on one clef. */
export const AC24 = (keyOf: KeyChoice): Family => ({
  id: 'AC24',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const key = keyOf(input);
    const clef = clefInTurn(state, 'AC24');
    const card = (k: ScaleId): PitchOption => ({ kind: 'key', clef, signs: signsOf(k, clef) });
    const options = around(input, card(key), othersOf(input, key).map(card));
    return pitchQuestion(state, 'keyOfScale', { type: 'run', notes: scaleRun(key) }, options, want);
  },
});

/** AC25 (Monte a sequência): Ré or Si♭ maior, its two signs in order from four cards. */
export const AC25 = (keyOf: KeyChoice): Family => ({
  id: 'AC25',
  game: 'sequence',
  draw: (input) => {
    const key = keyOf(input);
    if (key !== 'D' && key !== 'Bb') throw new Error('AC25 is about Ré or Si♭ maior');
    return orderSequence(input.state, key === 'D' ? 'sharp' : 'flat', key);
  },
});

/** AC26: "Qual é a escala maior correspondente a esta armadura?": four scales. */
export const AC26 = (keyOf: KeyChoice): Family => ({
  id: 'AC26',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const key = keyOf(input);
    const clef = clefInTurn(state, 'AC26');
    const option = (k: ScaleId): PitchOption => ({ kind: 'scale', tonic: scaleName(k) });
    const options = around(input, option(key), othersOf(input, key).map(option));
    return pitchQuestion(state, 'scaleOfKey', { type: 'keyStaff', ...keyStaff(clef, key) }, options, want);
  },
});

/** The three scales of a Pares, prepared by the level (P312) or any three. */
const tripleOf = (input: FamilyDraw): readonly ScaleId[] =>
  (input.extra as { keys?: readonly ScaleId[] } | undefined)?.keys ?? shuffle(input.state.random, T9_KEYS).slice(0, 3);

/** AC27 (Pares): three key signatures, each on a clef, to their major scales. */
export const AC27: Family = {
  id: 'AC27',
  game: 'pairs',
  draw: (input): KeyPairsQuestion => {
    const { state } = input;
    const keys = shuffle(state.random, tripleOf(input));
    const scales = shuffle(state.random, keys);
    return {
      kind: 'keyPairs',
      index: state.index,
      ask: 'keyScale',
      left: keys.map((key) => {
        const clef: Clef = clefInTurn(state, 'AC27');
        return { kind: 'key', clef, signs: signsOf(key, clef) };
      }),
      right: scales.map((key) => ({ kind: 'scale', tonic: scaleName(key) })),
      matches: keys.map((key) => scales.indexOf(key)),
    };
  },
};

const bankItem = (p: PitchedNote): ScaleItem =>
  SPELLING_BANK.find(
    (b) => b.kind === 'name' && b.note.note.letter === p.note.letter && b.note.note.accidental === p.note.accidental,
  )!;

/**
 * AC28 (Monte a sequência): "Monte a escala maior desta armadura a partir da tônica": the key
 * signature shown, the tonic given (never counted), seven places filled from every name with no sign,
 * ♯ and ♭ (nothing tells how many signs).
 */
export const AC28 = (keyOf: KeyChoice): Family => ({
  id: 'AC28',
  game: 'sequence',
  draw: (input) => {
    const { state } = input;
    const key = keyOf(input);
    const clef = clefInTurn(state, 'AC28');
    const run = scaleRun(key);
    const rights = run.slice(1).map(bankItem);
    return scaleSequence(
      state,
      {
        ask: 'scaleFromKey',
        direction: 'up',
        slots: [{ kind: 'name', note: run[0]! }, ...rights.map(() => null)],
        bank: SPELLING_BANK,
        reusable: true,
        spelling: true,
        keyStaff: keyStaff(clef, key),
      },
      rights,
    );
  },
});

/** The steps of a run in semitones (1 ST, 2 T). */
const stepsOf = (run: readonly PitchedNote[]) => run.slice(1).map((n, i) => midiOf(n) - midiOf(run[i]!));
/** The steps of the major scale going up: T T ST T T T ST. */
const MAJOR_STEPS = MAJOR_SHAPE.slice(1).map((v, i) => v - MAJOR_SHAPE[i]!);

/**
 * Runs of a scale with one inner name changed by a sign (its own sign left out, or a sign added),
 * whose steps are all tones and semitones: eight names that are not the major scale.
 */
export function nearRuns(key: ScaleId): PitchedNote[][] {
  const run = scaleRun(key);
  const out: PitchedNote[][] = [];
  for (let i = 1; i < 7; i++) {
    const n = run[i]!;
    for (const accidental of [-1, 0, 1] as const) {
      if (accidental === n.note.accidental) continue;
      const changed = run.map((m, j) => (j === i ? pitchedNote(n.note.letter, n.octave, accidental) : m));
      if (stepsOf(changed).every((s) => s === 1 || s === 2)) out.push(changed);
    }
  }
  return out;
}

/**
 * AC29: "Que padrão de tons e semitons tem esta sequência?": eight names (a major scale, or one with a
 * sign missing or added, in turn); three patterns: its own, the major one or another near it.
 */
export const AC29 = (keyOf: KeyChoice): Family => ({
  id: 'AC29',
  game: 'lightning',
  options: 3,
  draw: (input) => {
    const { state, want } = input;
    const key = keyOf(input);
    const major = (input.extra as { major?: boolean } | undefined)?.major ?? state.random() < 0.5;
    const near = shuffle(state.random, nearRuns(key));
    const run = major || near.length === 0 ? scaleRun(key) : near[0]!;
    const right = stepsOf(run);
    const patterns = [MAJOR_STEPS, ...near.map(stepsOf), ...nearRuns('C').map(stepsOf)];
    const seen = new Set([right.join()]);
    const others = patterns.filter((p) => {
      if (seen.has(p.join())) return false;
      seen.add(p.join());
      return true;
    });
    const options = around<PitchOption>(
      input,
      { kind: 'steps', steps: right },
      others.slice(0, 2).map((steps) => ({ kind: 'steps', steps })),
    );
    return pitchQuestion(state, 'stepsOfRun', { type: 'run', notes: run }, options, want);
  },
});

/**
 * AC30 (Ache o erro): four runs of eight names, three major scales and one with a sign missing or
 * added (one pitch wrong): the pattern breaks there, whatever the name of the scale.
 */
export const AC30 = (keyOf: KeyChoice): Family => ({
  id: 'AC30',
  game: 'spot',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const key = keyOf(input);
    const wrong = shuffle(state.random, nearRuns(key))[0]!;
    const card = (notes: readonly PitchedNote[]): PitchOption => ({
      kind: 'card',
      visual: { type: 'run', notes },
      claim: { type: 'none' },
    });
    const right = othersOf(input, key).map((k) => card(scaleRun(k)));
    return spotQuestion(state, 'breaksMajor', want, card(wrong), right);
  },
});
