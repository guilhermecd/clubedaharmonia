/**
 * T9.6 · Leitura e realização (sheet `docs/trilha/T9-armaduras-de-clave/FICHA.md`; families AC37–AC45).
 * Notes under a key signature, with no local sign: each is an isolated attack, read with the key
 * signature in every octave. What is assessed is kept apart: the name (AC37, AC40), the exact pitch
 * on the keyboard (AC38, AC41: the keyboard proves the pitch, never the spelling), the written place
 * (AC43–AC45: the place only, the key signature gives the signs).
 *
 * - AC37 the name a note sounds; AC38 its key; AC39 the same place under two key signatures;
 * - AC40 (Monte a sequência) the names of three to five notes in order; AC41 their keys in order;
 * - AC42 (Ache o erro) the card whose name forgets the key signature;
 * - AC43 a name written on the staff, without repeating the key signature's sign; AC44 a key of the
 *   keyboard written on the staff; AC45 three to five names written in order.
 */
import {
  type Clef,
  keyAlteration,
  type Letter,
  LETTERS,
  midiOf,
  noteAtStep,
  pitchedNote,
  type PitchedNote,
  type WrittenNote,
} from '@clube/theory';
import { clefInTurn, evenly, one } from '../drawing';
import type { FindQuestion, PlaceQuestion } from '../keyboard/questions';
import { isWhiteAltered, nameKey } from '../pitch/names';
import { pitchQuestion, spotQuestion } from '../pitch/pitch-question';
import type { NoteName, PitchOption, PitchWord } from '../pitch/questions';
import { shuffle } from '../random';
import type { ScaleItem } from '../scale/questions';
import { scaleSequence } from '../scale/scale-sequence';
import type { ScaleId } from '../scale/scales';
import type { Family, FamilyDraw } from '../v2/rounds';
import { keyNames, signsOf } from './signatures';
import {
  keyboardFor,
  keyStaff,
  nameOfPitch,
  placesOn,
  soundOfNote,
  soundsOfIsolated,
  T9_KEYS,
  writtenAt,
} from './t9-common';
import { findWritten, type KeyChoice } from './t9-function';

/** The right option at `want`, the others shuffled around it. */
function around<T>(input: FamilyDraw, right: T, others: readonly T[]): T[] {
  const rest = shuffle(input.state.random, others);
  return [...rest.slice(0, input.want), right, ...rest.slice(input.want)];
}

/** True when the key signature alters this letter. */
const alters = (key: ScaleId, letter: Letter) => keyAlteration(keyNames(key), letter) !== 0;

/** The places of a clef whose letter the key signature alters (or not). */
const placesAltered = (key: ScaleId, clef: Clef, altered: boolean) =>
  placesOn(clef).filter((s) => alters(key, noteAtStep(s, clef).note.letter) === altered);

/**
 * A place to read under a key signature: a letter it alters or one it does not, in turn (the empty
 * key signature alters none).
 */
function placeToRead(input: FamilyDraw, id: string, key: ScaleId, clef: Clef): number {
  const wantAltered = key !== 'C' && evenly(input.state, `${id}:altered`, [true, false]);
  return one(input.state, placesAltered(key, clef, wantAltered));
}

/**
 * Four names for "Que nota soa aqui?": the right one, the same letter with the other signs (without
 * Mi♯, Fá♭, Si♯ and Dó♭ unless one of them is the answer) and a letter next to it with no sign, never
 * two names of one sound.
 */
export function nameOptions(input: FamilyDraw, right: PitchedNote): PitchOption[] {
  const name = nameOfPitch(right);
  const sounds = new Set([midiOf(right)]);
  const others: NoteName[] = [];
  const add = (p: PitchedNote) => {
    if (others.length >= 3 || sounds.has(midiOf(p)) || (isWhiteAltered(p) && !isWhiteAltered(right))) return;
    sounds.add(midiOf(p));
    others.push(nameOfPitch(p));
  };
  for (const accidental of shuffle(input.state.random, [0, 1, -1] as const)) {
    add(pitchedNote(right.note.letter, right.octave, accidental));
  }
  const i = LETTERS.indexOf(right.note.letter);
  for (const d of shuffle(input.state.random, [-1, 1])) {
    add(pitchedNote(LETTERS[(i + d + 7) % 7]!, right.octave, 0));
  }
  if (others.length < 3) throw new Error(`no three other names for ${nameKey(name)}`);
  return around<PitchOption>(
    input,
    { kind: 'name', name },
    others.map((n) => ({ kind: 'name', name: n })),
  );
}

/** AC37: "Que nota soa aqui?": one note under a key signature (any of the five), no local sign. */
export const AC37 = (keyOf: KeyChoice): Family => ({
  id: 'AC37',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const key = keyOf(input);
    const clef = clefInTurn(state, 'AC37');
    const note = writtenAt(placeToRead(input, 'AC37', key, clef), clef);
    const right = soundOfNote(note, keyNames(key));
    const staff = keyStaff(clef, key, [note]);
    return pitchQuestion(state, 'soundsHere', { type: 'keyStaff', ...staff }, nameOptions(input, right), want);
  },
});

/** AC38: "Toque a nota escrita": its exact key under the key signature; another octave ~. */
export const AC38 = (keyOf: KeyChoice): Family => ({
  id: 'AC38',
  game: 'find',
  draw: (input): FindQuestion => {
    const key = keyOf(input);
    const clef = clefInTurn(input.state, 'AC38');
    return findWritten(input, clef, key, writtenAt(placeToRead(input, 'AC38', key, clef), clef));
  },
});

/** The two answers of AC39, in their own order. */
const SAME_WORDS: readonly PitchWord[] = ['sameSound', 'differentSound'];

/**
 * AC39: "A mesma nota escrita soa igual ou diferente com estas duas armaduras?": one place under two
 * different key signatures; it sounds the same when both alter its letter the same way (or neither).
 * The answer is chosen first (balanced), then a place and two key signatures that give it.
 */
export const AC39: Family = {
  id: 'AC39',
  game: 'lightning',
  options: 2,
  draw: (input) => {
    const { state, want } = input;
    const clef = clefInTurn(state, 'AC39');
    for (let tries = 0; tries < 100; tries++) {
      const [a, b] = shuffle(state.random, T9_KEYS).slice(0, 2) as [ScaleId, ScaleId];
      const step = one(
        state,
        placesOn(clef).filter((s) => s >= 0 && s <= 8),
      );
      const letter = noteAtStep(step, clef).note.letter;
      const same = keyAlteration(keyNames(a), letter) === keyAlteration(keyNames(b), letter);
      if (same !== (want === 0)) continue;
      const options = SAME_WORDS.map((value): PitchOption => ({ kind: 'word', value }));
      return pitchQuestion(
        state,
        'sameOrDifferent',
        { type: 'keyPair', clef, note: writtenAt(step, clef), keys: [signsOf(a, clef), signsOf(b, clef)] },
        options,
        want,
      );
    }
    throw new Error('AC39: no place gives the answer');
  },
};

/** Three to five notes under a key signature, near each other, at least one the key signature alters. */
function rowUnder(input: FamilyDraw, key: ScaleId, clef: Clef): WrittenNote[] {
  const { state } = input;
  const places = placesOn(clef);
  for (let tries = 0; tries < 100; tries++) {
    const count = one(state, [3, 4, 5]);
    const steps: number[] = [
      one(
        state,
        places.filter((s) => s >= 0 && s <= 8),
      ),
    ];
    while (steps.length < count) {
      const last = steps.at(-1)!;
      const next = last + one(state, [-2, -1, 1, 2]);
      if (places.includes(next)) steps.push(next);
    }
    const notes = steps.map((s) => writtenAt(s, clef));
    if (key === 'C' || notes.some((n) => alters(key, n.letter))) return notes;
  }
  throw new Error('no row under the key signature');
}

/** A key signature with signs, for the families that need one note it alters. */
const SIGNED_KEYS: readonly ScaleId[] = ['G', 'D', 'F', 'Bb'];

/**
 * AC40 (Monte a sequência): "Leia as notas com a armadura e monte seus nomes em ordem": three to
 * five notes, every place to fill (none given), from a bank of the names and the other spelling of
 * each altered one (the name without the key signature's sign) and a letter next to them.
 */
export const AC40 = (keyOf: KeyChoice): Family => ({
  id: 'AC40',
  game: 'sequence',
  draw: (input) => {
    const { state } = input;
    let key = keyOf(input);
    if (key === 'C') key = one(state, SIGNED_KEYS);
    const clef = clefInTurn(state, 'AC40');
    const notes = rowUnder(input, key, clef);
    const sounds = soundsOfIsolated(notes, keyNames(key));
    const cards = new Map<string, ScaleItem>();
    const add = (p: PitchedNote) => {
      const k = `${p.note.letter}${p.note.accidental}`;
      if (!cards.has(k)) cards.set(k, { kind: 'name', note: p });
    };
    sounds.forEach(add);
    for (const p of sounds) if (p.note.accidental !== 0) add(pitchedNote(p.note.letter, p.octave, 0));
    const neighbour = LETTERS[(LETTERS.indexOf(sounds[0]!.note.letter) + 6) % 7]!;
    add(pitchedNote(neighbour, sounds[0]!.octave, 0));
    const bank = shuffle(state.random, [...cards.values()]);
    const rights = sounds.map((p) => cards.get(`${p.note.letter}${p.note.accidental}`)!);
    return scaleSequence(
      state,
      {
        ask: 'readKeyStaff',
        direction: 'up',
        slots: sounds.map(() => null),
        bank,
        reusable: true,
        keyStaff: keyStaff(clef, key, notes),
      },
      rights,
    );
  },
});

/** AC41: "Toque as notas em ordem": three to five notes, each its exact key, in order. */
export const AC41 = (keyOf: KeyChoice): Family => ({
  id: 'AC41',
  game: 'find',
  draw: (input): FindQuestion => {
    const { state } = input;
    let key = keyOf(input);
    if (key === 'C') key = one(state, SIGNED_KEYS);
    const clef = clefInTurn(state, 'AC41');
    const notes = rowUnder(input, key, clef);
    const targets = soundsOfIsolated(notes, keyNames(key)).map(midiOf);
    return {
      kind: 'find',
      index: state.index,
      keyboard: keyboardFor(state, targets),
      prompt: { type: 'keyStaff', staff: keyStaff(clef, key, notes) },
      taps: targets.length,
      targets,
      confirm: true,
    };
  },
});

/**
 * AC42 (Ache o erro): four cards with the same key signature, each a note and the name it sounds; the
 * wrong one names a note the key signature alters without its sign.
 */
export const AC42 = (keyOf: KeyChoice): Family => ({
  id: 'AC42',
  game: 'spot',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    let key = keyOf(input);
    if (key === 'C') key = one(state, SIGNED_KEYS);
    const clef = clefInTurn(state, 'AC42');
    const altered = shuffle(state.random, placesAltered(key, clef, true));
    const plain = shuffle(state.random, placesAltered(key, clef, false));
    const card = (step: number, named: PitchedNote): PitchOption => ({
      kind: 'card',
      visual: { type: 'keyStaff', ...keyStaff(clef, key, [writtenAt(step, clef)]) },
      claim: { type: 'name', name: nameOfPitch(named) },
    });
    const sounding = (step: number) => soundOfNote(writtenAt(step, clef), keyNames(key));
    const wrongStep = altered[0]!;
    const rightSteps = [altered.find((s) => s !== wrongStep) ?? plain[2]!, plain[0]!, plain[1]!];
    return spotQuestion(
      state,
      'wrongSounding',
      want,
      card(wrongStep, noteAtStep(wrongStep, clef)),
      rightSteps.map((s) => card(s, sounding(s))),
    );
  },
});

/** Seven places from `low` where each letter has one place (a stretch of the clef). */
function stretchAround(input: FamilyDraw, clef: Clef, target: number): { low: number; high: number } {
  const places = placesOn(clef);
  const lows = places.filter((low) => low <= target && low + 6 >= target && places.includes(low + 6));
  const low = one(input.state, lows);
  return { low, high: low + 6 };
}

/** A start for the note to move: a place of the stretch that is not the answer. */
const startIn = (input: FamilyDraw, low: number, high: number, not: readonly number[]) =>
  one(
    input.state,
    Array.from({ length: high - low + 1 }, (_, i) => low + i).filter((s) => !not.includes(s)),
  );

/**
 * AC43: "Escreva o Fá♯, sem repetir o sinal da armadura": the name a note sounds under a key
 * signature (a letter it alters or one it does not, in turn), written on the stretch of the staff
 * where that letter has one place; only the place is written.
 */
export const AC43 = (keyOf: KeyChoice): Family => ({
  id: 'AC43',
  game: 'place',
  draw: (input): PlaceQuestion => {
    const { state } = input;
    let key = keyOf(input);
    if (key === 'C') key = one(state, SIGNED_KEYS);
    const clef = clefInTurn(state, 'AC43');
    const target = placeToRead(input, 'AC43', key, clef);
    const name = nameOfPitch(soundOfNote(writtenAt(target, clef), keyNames(key)));
    const { low, high } = stretchAround(input, clef, target);
    return {
      kind: 'place',
      index: state.index,
      clefSign: clef,
      prompt: { type: 'spelled', letter: name.letter, sign: name.sign },
      start: startIn(input, low, high, [target]),
      minStep: low,
      maxStep: high,
      targets: [target],
      key: signsOf(key, clef),
    };
  },
});

/**
 * AC44: "Escreva a nota desta tecla": a lit key (a black key the key signature spells, or a white
 * key it does not alter), written on the whole staff; its octave counts (the Dó central marked, or
 * the map of the keyboard), and only the exact place is right.
 */
export const AC44 = (keyOf: KeyChoice): Family => ({
  id: 'AC44',
  game: 'place',
  draw: (input): PlaceQuestion => {
    const { state } = input;
    let key = keyOf(input);
    if (key === 'C') key = one(state, SIGNED_KEYS);
    const clef = clefInTurn(state, 'AC44');
    const target = placeToRead(input, 'AC44', key, clef);
    const sound = midiOf(soundOfNote(writtenAt(target, clef), keyNames(key)));
    const places = placesOn(clef);
    const view = keyboardFor(state, [sound]);
    const low = places[0]!;
    const high = places.at(-1)!;
    return {
      kind: 'place',
      index: state.index,
      clefSign: clef,
      prompt: { type: 'key', keyboard: { ...view, lit: [sound] } },
      start: startIn(input, low, high, [target]),
      minStep: low,
      maxStep: high,
      targets: [target],
      key: signsOf(key, clef),
      exact: true,
    };
  },
});

/**
 * AC45: "Escreva em ordem, sem repetir os sinais da armadura": the first note written (never
 * counted) and two to four names after it, each written on the seven places from the first, where
 * every letter has one place; at least one name the key signature alters.
 */
export const AC45 = (keyOf: KeyChoice): Family => ({
  id: 'AC45',
  game: 'place',
  draw: (input): PlaceQuestion => {
    const { state } = input;
    let key = keyOf(input);
    if (key === 'C') key = one(state, SIGNED_KEYS);
    const clef = clefInTurn(state, 'AC45');
    const places = placesOn(clef);
    for (let tries = 0; tries < 100; tries++) {
      const low = one(
        state,
        places.filter((s) => places.includes(s + 6)),
      );
      const count = one(state, [2, 3, 4]);
      const steps = shuffle(
        state.random,
        [1, 2, 3, 4, 5, 6].map((d) => low + d),
      ).slice(0, count);
      if (!steps.some((s) => alters(key, noteAtStep(s, clef).note.letter))) continue;
      const all = [low, ...steps];
      const names = soundsOfIsolated(
        all.map((s) => writtenAt(s, clef)),
        keyNames(key),
      ).map(nameOfPitch);
      return {
        kind: 'place',
        index: state.index,
        clefSign: clef,
        prompt: { type: 'row', names },
        start: startIn(input, low + 1, low + 6, []),
        minStep: low + 1,
        maxStep: low + 6,
        targets: steps,
        context: { step: low, sign: 'none' },
        key: signsOf(key, clef),
      };
    }
    throw new Error('AC45: no row fits');
  },
});
