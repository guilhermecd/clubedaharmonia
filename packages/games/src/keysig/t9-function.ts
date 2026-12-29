/**
 * T9.1 · Função e alcance (sheet `docs/trilha/T9-armaduras-de-clave/FICHA.md`; families AC01–AC08
 * of `CONFIGURACAO.yaml`). No scale is named before T9.4: the key signatures are shown, never called
 * "de Sol maior".
 *
 * - AC01 where the key signature is (between the clef and the time signature), among four numbered parts;
 * - AC02 where the alteration of a note comes from: the key signature (fixed), a local sign, or none;
 * - AC03 (Pares) each numbered part to what it does;
 * - AC04 the name the key signature alters; AC05 every note it alters among numbered ones (all of them
 *   chosen together, how many never shown), in every octave;
 * - AC06 the key of a written note under the key signature (its register exact, ~ another octave);
 * - AC07 a note after the bar line (the bar never clears the key signature);
 * - AC08 the card with a wrong name, a note of the altered letter in another octave read natural.
 */
import {
  type Clef,
  type Letter,
  LETTERS,
  midiOf,
  noteAtStep,
  pitchedNote,
  type PitchedNote,
  timeSignature,
  type WrittenNote,
} from '@clube/theory';
import { clefInTurn, evenly, one } from '../drawing';
import type { FindQuestion } from '../keyboard/questions';
import { pitchQuestion, spotQuestion } from '../pitch/pitch-question';
import type { PitchOption, PitchWord } from '../pitch/questions';
import { shuffle } from '../random';
import type { MeterScore } from '../rhythm/meter-questions';
import type { ScaleId } from '../scale/scales';
import type { Family, FamilyDraw } from '../v2/rounds';
import type { KeyFunction, KeyPairsQuestion } from './questions';
import { keyNames, signsOf } from './signatures';
import {
  keyboardFor,
  keyStaff,
  nameOfPitch,
  naturalName,
  ONE_SIGN_KEYS,
  placesOfLetter,
  placesOn,
  soundOfNote,
  writtenAt,
} from './t9-common';

/** The key signatures a family of T9 draws from, in turn within the round. */
export type KeyChoice = (input: FamilyDraw) => ScaleId;

/** One of these key signatures, each once before any comes again in the round. */
export const keysIn =
  (keys: readonly ScaleId[], turn = keys.join()): KeyChoice =>
  (input) =>
    (input.extra as { key?: ScaleId } | undefined)?.key ?? evenly(input.state, `T9:key:${turn}`, keys);

/** The altered letter of a key signature of one sign (Fá or Si). */
const alteredLetter = (key: ScaleId): Letter => keyNames(key)[0]!.letter;

/** Letters next to a letter (one step down and up). */
const neighbours = (letter: Letter): Letter[] => {
  const i = LETTERS.indexOf(letter);
  return [LETTERS[(i + 6) % 7]!, LETTERS[(i + 1) % 7]!];
};

/** A number for each part, shuffled, so the place of the key signature never tells its number. */
function numbersFor(input: FamilyDraw, count: number, wantKey: number): number[] {
  const others = shuffle(
    input.state.random,
    Array.from({ length: count }, (_, i) => i + 1).filter((n) => n !== wantKey),
  );
  return others;
}

/** A note with a local sign for AC01–AC03: a ♮ on the altered letter or a sign on another letter. */
function localNote(input: FamilyDraw, key: ScaleId, clef: Clef): WrittenNote {
  const letter = alteredLetter(key);
  const natural = evenly(input.state, 'T9.1:local', [true, false]);
  if (natural)
    return writtenAt(
      one(
        input.state,
        placesOfLetter(letter, clef).filter((s) => s >= 0 && s <= 8),
      ),
      clef,
      'natural',
    );
  const sign = keyNames(key)[0]!.accidental === 1 ? 'sharp' : 'flat';
  const other = one(
    input.state,
    placesOn(clef).filter((s) => s >= 0 && s <= 8 && noteAtStep(s, clef).note.letter !== letter),
  );
  return writtenAt(other, clef, sign);
}

/** AC01: "Qual número mostra a armadura?": clef, key signature, time signature and a local sign numbered. */
export const AC01 = (keyOf: KeyChoice): Family => ({
  id: 'AC01',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const key = keyOf(input);
    const clef = clefInTurn(state, 'AC01');
    const [clefN, timeN, localN] = numbersFor(input, 4, want + 1);
    const staff = keyStaff(clef, key, [localNote(input, key, clef)], {
      time: timeSignature(one(state, [2, 4] as const)),
      regions: { clef: clefN!, key: want + 1, time: timeN!, local: localN! },
    });
    const options: PitchOption[] = [1, 2, 3, 4].map((n) => ({ kind: 'marks', values: [n] }));
    return pitchQuestion(state, 'whereKey', { type: 'keyStaff', ...staff }, options, want);
  },
});

/** The three answers of AC02, in their own order: fixed, local, none. */
const CHANGE_WORDS: readonly PitchWord[] = ['fromKey', 'fromLocal', 'noChange'];

/**
 * AC02: "De onde vem a alteração da nota marcada?": the key signature (the altered letter, no sign),
 * a local sign (♮, ♯ or ♭ before it, with any key signature, the empty one too), or none (a letter
 * the key signature does not alter, no sign). The empty key signature is never a local sign.
 */
export const AC02 = (keyOf: KeyChoice): Family => ({
  id: 'AC02',
  game: 'lightning',
  options: 3,
  draw: (input) => {
    const { state, want } = input;
    const clef = clefInTurn(state, 'AC02');
    const case_ = CHANGE_WORDS[want]!;
    // the empty key signature too, where it does not make the answer: a local sign or no change
    const empty = case_ !== 'fromKey' && evenly(state, 'AC02:empty', [true, false, false]);
    const key: ScaleId = empty ? 'C' : keyOf(input);
    const inside = placesOn(clef).filter((s) => s >= 0 && s <= 8);
    let note: WrittenNote;
    if (case_ === 'fromKey') {
      note = writtenAt(
        one(
          state,
          inside.filter((s) => noteAtStep(s, clef).note.letter === alteredLetter(key)),
        ),
        clef,
      );
    } else if (case_ === 'fromLocal') {
      note = empty
        ? writtenAt(one(state, inside), clef, one(state, ['sharp', 'flat'] as const))
        : localNote(input, key, clef);
    } else {
      const altered = key === 'C' ? undefined : alteredLetter(key);
      note = writtenAt(
        one(
          state,
          inside.filter((s) => noteAtStep(s, clef).note.letter !== altered),
        ),
        clef,
      );
    }
    const staff = keyStaff(clef, key, [note], { marked: 0 });
    const options = CHANGE_WORDS.map((value): PitchOption => ({ kind: 'word', value }));
    return pitchQuestion(state, 'whereChange', { type: 'keyStaff', ...staff }, options, want);
  },
});

/** AC03 (Pares): the clef, the key signature and a local sign, numbered, each linked to what it does. */
export const AC03 = (keyOf: KeyChoice): Family => ({
  id: 'AC03',
  game: 'pairs',
  draw: (input): KeyPairsQuestion => {
    const { state } = input;
    const key = keyOf(input);
    const clef = clefInTurn(state, 'AC03');
    const [clefN, keyN, localN] = shuffle(state.random, [1, 2, 3]);
    const functions = shuffle(state.random, ['reference', 'fixed', 'local'] as const);
    const of: Readonly<Record<number, KeyFunction>> = { [clefN!]: 'reference', [keyN!]: 'fixed', [localN!]: 'local' };
    return {
      kind: 'keyPairs',
      index: state.index,
      ask: 'regionFunction',
      left: [1, 2, 3].map((value) => ({ kind: 'mark', value })),
      right: functions.map((value) => ({ kind: 'function', value })),
      staff: keyStaff(clef, key, [localNote(input, key, clef)], {
        regions: { clef: clefN!, key: keyN!, local: localN! },
      }),
      matches: [1, 2, 3].map((n) => functions.indexOf(of[n]!)),
    };
  },
});

/**
 * AC04: "Que nota a armadura altera?": a key signature of one sign; four names: its letter, the
 * letters on the lines or spaces next to it, and the letter its place has on the other clef (the
 * place copied, not the name).
 */
export const AC04 = (keyOf: KeyChoice): Family => ({
  id: 'AC04',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const key = keyOf(input);
    const clef = clefInTurn(state, 'AC04');
    const letter = alteredLetter(key);
    const step = signsOf(key, clef)[0]!.step;
    const copied = noteAtStep(step, clef === 'treble' ? 'bass' : 'treble').note.letter;
    const others = [...new Set([...neighbours(letter), copied])].filter((l) => l !== letter);
    while (others.length < 3) {
      const extra = LETTERS.find((l) => l !== letter && !others.includes(l))!;
      others.push(extra);
    }
    const options = placedOptions(
      input,
      { kind: 'name', name: naturalName(letter) },
      shuffle(state.random, others)
        .slice(0, 3)
        .map((l): PitchOption => ({ kind: 'name', name: naturalName(l) })),
    );
    return pitchQuestion(state, 'keyAffects', { type: 'keyStaff', ...keyStaff(clef, key) }, options, want);
  },
});

/** The right option at `want`, the others around it. */
function placedOptions(input: FamilyDraw, right: PitchOption, others: readonly PitchOption[]): PitchOption[] {
  const rest = shuffle(input.state.random, others);
  return [...rest.slice(0, input.want), right, ...rest.slice(input.want)];
}

/**
 * AC05: "Quais notas a armadura altera?": four to six numbered notes under a key signature of one
 * sign, the altered letter in two octaves and other letters around them, no local sign. Four sets of
 * numbers: the right one; one octave only (the key signature read as a place); every note (read as
 * altering all); the right one with a neighbour note.
 */
export const AC05 = (keyOf: KeyChoice): Family => ({
  id: 'AC05',
  game: 'lightning',
  draw: (input) => {
    const { state } = input;
    for (let tries = 0; tries < 50; tries++) {
      const key = keyOf(input);
      const clef = clefInTurn(state, 'AC05');
      const letter = alteredLetter(key);
      const places = placesOfLetter(letter, clef);
      if (places.length < 2) continue;
      const [a, b] = shuffle(state.random, places).slice(0, 2);
      const count = one(state, [4, 5, 6]);
      const others = shuffle(
        state.random,
        placesOn(clef).filter(
          (s) => noteAtStep(s, clef).note.letter !== letter && Math.min(Math.abs(s - a!), Math.abs(s - b!)) <= 3,
        ),
      ).slice(0, count - 2);
      if (others.length < count - 2) continue;
      const steps = shuffle(state.random, [a!, b!, ...others]);
      const notes = steps.map((s) => writtenAt(s, clef));
      const right = steps.flatMap((s, i) => (s === a || s === b ? [i] : []));
      const options = steps.map((_, i): PitchOption => ({ kind: 'marks', values: [i + 1] }));
      const staff = keyStaff(clef, key, notes, { numbered: true });
      return {
        ...pitchQuestion(state, 'affectedNotes', { type: 'keyStaff', ...staff }, options, right[0]!),
        correctSet: right,
      };
    }
    throw new Error('AC05: no stretch fits');
  },
});

/**
 * Ache no instrumento under a key signature: the written note's pitch, exact; the same pitch class in
 * another octave is ~. Shared by AC06, AC38 and AC47.
 */
export function findWritten(input: FamilyDraw, clef: Clef, key: ScaleId, note: WrittenNote): FindQuestion {
  const target = midiOf(soundOfNote(note, keyNames(key)));
  return {
    kind: 'find',
    index: input.state.index,
    keyboard: keyboardFor(input.state, [target]),
    prompt: { type: 'keyStaff', staff: keyStaff(clef, key, [note]) },
    taps: 1,
    targets: [target],
    octaveIsPartial: true,
    confirm: true,
  };
}

/**
 * AC06: "Toque a nota escrita": a note under a key signature of one sign, the altered letter or
 * another one in turn, in a register of the clef.
 */
export const AC06 = (keyOf: KeyChoice): Family => ({
  id: 'AC06',
  game: 'find',
  draw: (input) => {
    const { state } = input;
    const key = keyOf(input);
    const clef = clefInTurn(state, 'AC06');
    const letter = alteredLetter(key);
    const affected = evenly(state, 'AC06:affected', [true, true, false]);
    const steps = placesOn(clef).filter((s) => (noteAtStep(s, clef).note.letter === letter) === affected);
    return findWritten(input, clef, key, writtenAt(one(state, steps), clef));
  },
});

/** Two 2/4 bars of semínimas under a key signature, no local sign, a note after the bar line outlined. */
function afterBarScore(input: FamilyDraw, key: ScaleId, clef: Clef, affected: boolean) {
  const { state } = input;
  const letter = alteredLetter(key);
  const inside = placesOn(clef).filter((s) => s >= 0 && s <= 8);
  const target = one(
    state,
    inside.filter((s) => (noteAtStep(s, clef).note.letter === letter) === affected),
  );
  // the same place in the first bar, so the bar line is what is between them
  const filler = () =>
    one(
      state,
      inside.filter((s) => Math.abs(s - target) <= 3 && s !== target),
    );
  const firstBar = shuffle(state.random, [target, filler()]);
  const marked = one(state, [2, 3]);
  const second = marked === 2 ? [target, filler()] : [filler(), target];
  const steps = [...firstBar, ...second];
  const score: MeterScore = {
    time: timeSignature(2),
    clef,
    key: signsOf(key, clef),
    notes: steps.map((s) => ({ figure: 'quarter', rest: false, pitch: noteAtStep(s, clef), sign: 'none' })),
    bars: [2],
    end: 'final',
    marked,
  };
  return { score, note: writtenAt(target, clef) };
}

/**
 * AC07: "Que nota soa aqui?" after the bar line, no local sign: the altered letter (the bar never
 * clears the key signature) or another letter, in turn. Two names: the right one and the same letter
 * with the key signature's sign or without it.
 */
export const AC07 = (keyOf: KeyChoice): Family => ({
  id: 'AC07',
  game: 'lightning',
  options: 2,
  draw: (input) => {
    const { state, want } = input;
    const key = keyOf(input);
    const clef = clefInTurn(state, 'AC07');
    const affected = evenly(state, 'AC07:affected', [true, false]);
    const { score, note } = afterBarScore(input, key, clef, affected);
    const right = soundOfNote(note, keyNames(key));
    const sign = keyNames(key)[0]!.accidental === 1 ? 1 : -1;
    const other = affected ? pitchedNote(note.letter, note.octave) : pitchedNote(note.letter, note.octave, sign);
    const options = placedOptions(input, nameOption(right), [nameOption(other)]);
    return pitchQuestion(state, 'soundsHere', { type: 'measure', score }, options, want);
  },
});

const nameOption = (p: PitchedNote): PitchOption => ({ kind: 'name', name: nameOfPitch(p) });

/**
 * AC08 (Ache o erro): four cards with the same key signature of one sign, each a note and the name it
 * sounds; the wrong one is the altered letter in another octave named natural (the key signature read
 * as one place), the others right: the altered letter in one octave, and other letters.
 */
export const AC08 = (keyOf: KeyChoice): Family => ({
  id: 'AC08',
  game: 'spot',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    for (let tries = 0; tries < 50; tries++) {
      const key = keyOf(input);
      const clef = clefInTurn(state, 'AC08');
      const letter = alteredLetter(key);
      const places = shuffle(state.random, placesOfLetter(letter, clef));
      if (places.length < 2) continue;
      const [rightAltered, wrongAltered] = places;
      const others = shuffle(
        state.random,
        placesOn(clef).filter((s) => noteAtStep(s, clef).note.letter !== letter),
      ).slice(0, 2);
      const card = (step: number, named: PitchedNote): PitchOption => ({
        kind: 'card',
        visual: { type: 'keyStaff', ...keyStaff(clef, key, [writtenAt(step, clef)]) },
        claim: { type: 'name', name: nameOfPitch(named) },
      });
      const sounding = (step: number) => soundOfNote(writtenAt(step, clef), keyNames(key));
      const wrong = card(wrongAltered!, noteAtStep(wrongAltered!, clef));
      const right = [rightAltered!, ...others].map((s) => card(s, sounding(s)));
      return spotQuestion(state, 'wrongSounding', want, wrong, right);
    }
    throw new Error('AC08: no cards fit');
  },
});

/** The key signatures of T9.1: one sign, Fá♯ or Si♭, never named after a scale. */
export const T91_KEYS = keysIn(ONE_SIGN_KEYS, 'T9.1');
