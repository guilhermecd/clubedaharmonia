/**
 * T9.7 · Acidentes locais (sheet `docs/trilha/T9-armaduras-de-clave/FICHA.md`, "Notação, resolução e
 * alcance"; families AC46–AC55). A local sign sets the alteration of its place (letter and octave)
 * absolutely, never added to the key signature's; it holds in its bar at that place until another
 * sign; another octave and the next bar read the key signature again; a tied note keeps its pitch
 * across the bar line without a new attack and leaves no sign behind. All of it is
 * `resolveBars` (`@clube/theory`): the stretches here only choose what to write.
 *
 * - AC46 the name of a note with a local sign; AC47 its key; AC48 the sign it needs to sound a name;
 * - AC49 a sign that holds in the bar, or one replaced; AC50 (Monte a sequência) the names of a bar;
 * - AC51 another octave; AC52 after the bar line;
 * - AC53 (Ache o erro) the wrong name in a stretch: in the bar (`intracompasso`, O18) or in another
 *   octave or bar (`alcance`, O19), decided by the mistake drawn, before any answer;
 * - AC54 a tied note and the new attack after it; AC55 (Ache o erro) the wrong name around a tie.
 */
import {
  type Clef,
  type Figure,
  type Letter,
  type PitchedNote,
  type PrintedSign,
  keyAlteration,
  noteAtStep,
  otherClef,
  pitchedNote,
  timeSignature,
} from '@clube/theory';
import { evenly } from '../drawing';
import type { FindQuestion, TrailQuestion } from '../keyboard/questions';
import type { PitchOption, PitchWord } from '../pitch/questions';
import { pitchQuestion } from '../pitch/t7-common';
import { type Random, shuffle } from '../random';
import type { MeterScore } from '../rhythm/meter-questions';
import type { ScaleItem } from '../scale/questions';
import { scaleSequence } from '../scale/t8-order';
import type { Family, FamilyDraw } from '../v2/rounds';
import {
  type ScaleId,
  allPlayable,
  clefFor,
  keyNames,
  keyStaff,
  nameOfPitch,
  one,
  placesOn,
  scoreSounds,
  signsOf,
  soundOfNote,
  writtenAt,
} from './t9-common';
import { type KeyChoice, findWritten } from './t9-function';
import { nameOptions } from './t9-read';

/** The key signatures with signs: a local sign is about one of their letters or another one. */
const SIGNED_KEYS: readonly ScaleId[] = ['G', 'D', 'F', 'Bb'];
const signedKey = (input: FamilyDraw, keyOf: KeyChoice): ScaleId => {
  const key = keyOf(input);
  return key === 'C' ? one(input.state, SIGNED_KEYS) : key;
};

const signOfAcc = (a: number): PrintedSign => (a === 1 ? 'sharp' : a === -1 ? 'flat' : 'natural');
const alterationOf = (key: ScaleId, letter: Letter) => keyAlteration(keyNames(key), letter);

/** The letters a key signature alters, and the others. */
const alteredLetters = (key: ScaleId) => keyNames(key).map((n) => n.letter);

/** One event of a written stretch: a place, the sign printed, the figure, tied to the next. */
interface Ev {
  readonly step: number;
  readonly sign?: PrintedSign;
  readonly figure?: Figure;
  readonly tie?: boolean;
}

/** A score from bars of events under a key signature (2/4 or 4/4; semínimas unless told). */
export function scoreOf(
  clef: Clef,
  key: ScaleId,
  beats: 2 | 4,
  bars: readonly (readonly Ev[])[],
  more: Partial<MeterScore> = {},
): MeterScore {
  const notes = bars.flat().map((e) => ({
    figure: e.figure ?? ('quarter' as Figure),
    rest: false,
    pitch: noteAtStep(e.step, clef),
    sign: e.sign ?? 'none',
    ...(e.tie ? { tie: true } : {}),
  }));
  const lines = bars.slice(0, -1).reduce<number[]>((acc, bar) => [...acc, (acc.at(-1) ?? 0) + bar.length], []);
  return { time: timeSignature(beats), clef, key: signsOf(key, clef), notes, bars: lines, end: 'final', ...more };
}

/** The pitch each note of a score sounds under its key signature. */
const soundsOf = (score: MeterScore, key: ScaleId): PitchedNote[] =>
  scoreSounds(score, keyNames(key)).map((p) => {
    if (!p) throw new Error('a stretch of T9.7 has no rest');
    return p;
  });

/** A local sign for a letter under a key signature that changes what it sounds (never a courtesy). */
function changingSign(input: FamilyDraw, key: ScaleId, letter: Letter, id: string): PrintedSign {
  const own = alterationOf(key, letter);
  const choices: PrintedSign[] = own !== 0 ? ['natural', own === 1 ? 'flat' : 'sharp'] : ['sharp', 'flat'];
  return evenly(input.state, `${id}:sign:${own}`, own !== 0 ? [choices[0]!, choices[0]!, choices[1]!] : choices);
}

/** A place of a letter inside the staff (or on its first ledger lines) of a clef. */
const placeOf = (input: FamilyDraw, clef: Clef, letters: readonly Letter[]) =>
  one(
    input.state,
    placesOn(clef).filter((s) => s >= -1 && s <= 9 && letters.includes(noteAtStep(s, clef).note.letter)),
  );

const nearPlace = (input: FamilyDraw, clef: Clef, step: number, not: readonly number[]) =>
  one(
    input.state,
    placesOn(clef).filter((s) => Math.abs(s - step) <= 3 && !not.includes(s)),
  );

/**
 * AC46: "Que nota soa aqui?": one note with a local sign under a key signature: a ♮ on a letter it
 * alters, the other sign on it (Fá♭ under Fá♯: the sign is absolute, not added), or a sign on a
 * letter it does not alter.
 */
export const AC46 = (keyOf: KeyChoice): Family => ({
  id: 'AC46',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    for (let tries = 0; tries < 50; tries++) {
      const key = signedKey(input, keyOf);
      const clef = clefFor(state, 'AC46');
      const onAltered = evenly(state, 'AC46:altered', [true, true, false]);
      const letters = onAltered
        ? alteredLetters(key)
        : (['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const).filter((l) => !alteredLetters(key).includes(l));
      const step = placeOf(input, clef, letters);
      const letter = noteAtStep(step, clef).note.letter;
      const note = writtenAt(step, clef, changingSign(input, key, letter, 'AC46'));
      const right = soundOfNote(note, keyNames(key));
      if (!allPlayable([right], clef)) continue;
      const staff = keyStaff(clef, key, [note]);
      return pitchQuestion(state, 'soundsHere', { type: 'keyStaff', ...staff }, nameOptions(input, right), want);
    }
    throw new Error('AC46: no note fits');
  },
});

/** AC47: "Toque a nota escrita": a note with a local sign, its exact key (another octave ~). */
export const AC47 = (keyOf: KeyChoice): Family => ({
  id: 'AC47',
  game: 'find',
  draw: (input): FindQuestion => {
    const { state } = input;
    for (let tries = 0; tries < 50; tries++) {
      const key = signedKey(input, keyOf);
      const clef = clefFor(state, 'AC47');
      const onAltered = evenly(state, 'AC47:altered', [true, false]);
      const letters = onAltered
        ? alteredLetters(key)
        : (['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const).filter((l) => !alteredLetters(key).includes(l));
      const step = placeOf(input, clef, letters);
      const note = writtenAt(step, clef, changingSign(input, key, noteAtStep(step, clef).note.letter, 'AC47'));
      if (!allPlayable([soundOfNote(note, keyNames(key))], clef)) continue;
      return findWritten(input, clef, key, note);
    }
    throw new Error('AC47: no note fits');
  },
});

/** The four answers of AC48, in their own order. */
const SIGN_WORDS: readonly PitchWord[] = ['noSign', 'sharp', 'flat', 'natural'];

/** Places 1, 2 and 3 in turn (AC48 always needs a sign: "Sem sinal" is never the answer). */
export const signPositions = (random: Random, n: number, round: number): number[] =>
  shuffle(
    random,
    Array.from({ length: n }, (_, i) => 1 + ((i + round) % 3)),
  );

/**
 * AC48: "Que sinal escrever para esta nota soar Fá?": a note with no sign of its own yet, under a key
 * signature, and the name it must sound; the one sign that does it (never a sign the key signature
 * already gives: that would be redundant, and "Sem sinal" is an option that is never right).
 */
export const AC48 = (keyOf: KeyChoice): Family => ({
  id: 'AC48',
  game: 'lightning',
  options: 4,
  positions: signPositions,
  draw: (input) => {
    const { state, want } = input;
    for (let tries = 0; tries < 100; tries++) {
      const key = signedKey(input, keyOf);
      const clef = clefFor(state, 'AC48');
      const wanted = SIGN_WORDS[want]!;
      // ♮ on a letter the key signature alters; ♯ or ♭ on one it does not (never Mi♯, Fá♭, Si♯, Dó♭)
      const accidental = wanted === 'natural' ? 0 : wanted === 'sharp' ? 1 : -1;
      const usable = (['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const).filter((l) =>
        accidental === 0
          ? alterationOf(key, l) !== 0
          : alterationOf(key, l) === 0 && !(accidental === 1 ? ['E', 'B'] : ['C', 'F']).includes(l),
      );
      if (usable.length === 0) continue;
      const step = placeOf(input, clef, usable);
      const place = noteAtStep(step, clef);
      const target = pitchedNote(place.note.letter, place.octave, accidental as -1 | 0 | 1);
      if (!allPlayable([target], clef)) continue;
      const options = SIGN_WORDS.map((value): PitchOption => ({ kind: 'word', value }));
      const staff = keyStaff(clef, key, [writtenAt(step, clef)], { marked: 0 });
      return pitchQuestion(state, 'signToWrite', { type: 'keyStaff', ...staff }, options, want, { note: target });
    }
    throw new Error('AC48: no note fits');
  },
});

/** The kind of rule a stretch of AC49 asks about. */
type BarRule = 'persist' | 'replace';

/**
 * A bar with a local sign on a place and the same place again later in it: with no sign (the sign
 * holds) or another sign (it is replaced). Returns the events and where the later one is.
 */
function sameBar(input: FamilyDraw, key: ScaleId, clef: Clef, rule: BarRule, beats: 2 | 4) {
  const letter = one(input.state, alteredLetters(key));
  const step = placeOf(input, clef, [letter]);
  const first = changingSign(input, key, letter, 'T9.7:first');
  // replaced by the key signature's own sign, written (or by ♮ after another sign)
  const own = alterationOf(key, letter);
  const second: PrintedSign = rule === 'persist' ? 'none' : first === 'natural' ? signOfAcc(own) : 'natural';
  if (beats === 2)
    return {
      events: [
        { step, sign: first },
        { step, sign: second },
      ],
      at: 1,
    };
  const filler = nearPlace(input, clef, step, [step]);
  const at = one(input.state, [2, 3]);
  const events: Ev[] =
    at === 2
      ? [
          { step, sign: first },
          { step: filler },
          { step, sign: second },
          { step: nearPlace(input, clef, step, [step]) },
        ]
      : [
          { step, sign: first },
          { step: filler },
          { step: nearPlace(input, clef, step, [step]) },
          { step, sign: second },
        ];
  return { events, at };
}

/** AC49: "Que nota soa aqui?": the same place later in the bar, its sign kept or replaced, in turn. */
export const AC49 = (keyOf: KeyChoice): Family => ({
  id: 'AC49',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const key = signedKey(input, keyOf);
    const clef = clefFor(state, 'AC49');
    const rule = evenly(state, 'AC49:rule', ['persist', 'replace'] as const);
    const beats = one(state, [2, 4] as const);
    const { events, at } = sameBar(input, key, clef, rule, beats);
    const score = scoreOf(clef, key, beats, [events], { marked: at });
    const right = soundsOf(score, key)[at]!;
    return pitchQuestion(state, 'soundsHere', { type: 'measure', score }, nameOptions(input, right), want);
  },
});

/** Every name and sign a stretch needs, and the other spellings of its places, as reusable cards. */
function namesBank(input: FamilyDraw, sounds: readonly PitchedNote[]) {
  const cards = new Map<string, ScaleItem>();
  const add = (p: PitchedNote) => {
    const k = `${p.note.letter}${p.note.accidental}`;
    if (!cards.has(k)) cards.set(k, { kind: 'name', note: p });
  };
  sounds.forEach(add);
  for (const p of sounds) {
    for (const a of [0, 1, -1] as const) {
      if (cards.size >= sounds.length + 3) break;
      const q = pitchedNote(p.note.letter, p.octave, a);
      if (!['E1', 'F-1', 'B1', 'C-1'].includes(`${q.note.letter}${a}`)) add(q);
    }
  }
  const bank = shuffle(input.state.random, [...cards.values()]);
  return {
    bank,
    rights: sounds.map((p) =>
      bank.find(
        (b) =>
          b.kind === 'name' && b.note.note.letter === p.note.letter && b.note.note.accidental === p.note.accidental,
      )!,
    ),
  };
}

/**
 * AC50 (Monte a sequência): "Leia o compasso e monte, em ordem, o nome de cada nota": a 4/4 bar of
 * four semínimas under a key signature, a letter it alters three times at one place (a ♮ first, then
 * no sign, the key signature's sign, or ♮ again) and another note. Every place to fill.
 */
export const AC50 = (keyOf: KeyChoice): Family => ({
  id: 'AC50',
  game: 'sequence',
  draw: (input) => {
    const { state } = input;
    const key = signedKey(input, keyOf);
    const clef = (input.extra as { clef?: Clef } | undefined)?.clef ?? clefFor(state, 'AC50');
    const letter = one(state, alteredLetters(key));
    const step = placeOf(input, clef, [letter]);
    const own = signOfAcc(alterationOf(key, letter));
    const later = shuffle(state.random, ['none', own, 'none', 'natural'] as PrintedSign[]).slice(0, 2);
    const other = nearPlace(input, clef, step, [step]);
    const otherAt = one(state, [1, 2, 3]);
    const events: Ev[] = [{ step, sign: 'natural' }];
    let used = 0;
    for (let i = 1; i < 4; i++) events.push(i === otherAt ? { step: other } : { step, sign: later[used++]! });
    const score = scoreOf(clef, key, 4, [events]);
    const sounds = soundsOf(score, key);
    const { bank, rights } = namesBank(input, sounds);
    return scaleSequence(
      state,
      { ask: 'readContext', direction: 'up', slots: sounds.map(() => null), bank, reusable: true, score },
      rights,
    );
  },
});

/** AC51: "Que nota soa aqui?" (2/4): a local sign, then the same letter in another octave: the key signature again. */
export const AC51 = (keyOf: KeyChoice): Family => ({
  id: 'AC51',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    for (let tries = 0; tries < 50; tries++) {
      const key = signedKey(input, keyOf);
      const clef = clefFor(state, 'AC51');
      const letter = one(state, alteredLetters(key));
      const places = shuffle(
        state.random,
        placesOn(clef).filter((s) => noteAtStep(s, clef).note.letter === letter),
      );
      if (places.length < 2) continue;
      const [a, b] = places;
      const score = scoreOf(
        clef,
        key,
        2,
        [[{ step: a!, sign: changingSign(input, key, letter, 'AC51') }, { step: b! }]],
        {
          marked: 1,
        },
      );
      const right = soundsOf(score, key)[1]!;
      return pitchQuestion(state, 'soundsHere', { type: 'measure', score }, nameOptions(input, right), want);
    }
    throw new Error('AC51: no octave fits');
  },
});

/**
 * AC52: "Que nota soa aqui?" (2/4, two bars): a local sign in the first bar, the same place after the
 * bar line with no sign: the key signature again (a letter it alters or one it does not, in turn).
 */
export const AC52 = (keyOf: KeyChoice): Family => ({
  id: 'AC52',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const key = signedKey(input, keyOf);
    const clef = clefFor(state, 'AC52');
    const onAltered = evenly(state, 'AC52:altered', [true, true, false]);
    const letters = onAltered
      ? alteredLetters(key)
      : (['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const).filter((l) => !alteredLetters(key).includes(l));
    const step = placeOf(input, clef, letters);
    const letter = noteAtStep(step, clef).note.letter;
    const sign = changingSign(input, key, letter, 'AC52');
    const fill = () => ({ step: nearPlace(input, clef, step, [step]) });
    const first: Ev[] = [
      { step, sign },
      { step, sign: 'none' },
    ];
    const second: Ev[] = one(state, [true, false]) ? [{ step }, fill()] : [fill(), { step }];
    const at = 2 + second.findIndex((e) => e.step === step);
    const score = scoreOf(clef, key, 2, [first, second], { marked: at });
    const right = soundsOf(score, key)[at]!;
    return pitchQuestion(state, 'soundsHere', { type: 'measure', score }, nameOptions(input, right), want);
  },
});

/** The operation AC53 asks about. */
export type ContextVariant = 'intracompasso' | 'alcance';

/** The objective of AC53 by its variant (`variantes_AC53` of the YAML). */
export const AC53_OBJECTIVE: Readonly<Record<ContextVariant, string>> = { intracompasso: 'T9-O18', alcance: 'T9-O19' };

/** The operations of AC53, as the level prepares them (T9.7.N2: two `persist`, one `replace`). */
export type ContextOperation = 'persist' | 'replace' | 'octave' | 'bar';
const VARIANT_OF: Readonly<Record<ContextOperation, ContextVariant>> = {
  persist: 'intracompasso',
  replace: 'intracompasso',
  octave: 'alcance',
  bar: 'alcance',
};

/** The places 1, 2 and 3 in turn (the first note carries the sign, never the mistake). */
export const laterPositions = (random: Random, n: number, round: number): number[] =>
  shuffle(
    random,
    Array.from({ length: n }, (_, i) => 1 + ((i + round) % 3)),
  );

/**
 * A stretch of four semínimas with a name under each, one wrong at `want` (1 to 3), the mistake of
 * an operation: a sign kept in the bar read as gone (`persist`), a sign replaced read as the old one
 * (`replace`), a sign carried to another octave (`octave`) or across the bar line (`bar`).
 */
function contextStretch(input: FamilyDraw, key: ScaleId, clef: Clef, operation: ContextOperation, want: number) {
  const { state } = input;
  for (let tries = 0; tries < 200; tries++) {
    const letter = one(state, alteredLetters(key));
    const step = placeOf(input, clef, [letter]);
    const local: PrintedSign = 'natural';
    const own = signOfAcc(alterationOf(key, letter));
    const fill = (not: number[] = [step]): Ev => ({ step: nearPlace(input, clef, step, not) });
    let bars: Ev[][];
    let wrongAt: number;
    if (operation === 'persist' || operation === 'replace') {
      // one 4/4 bar: the sign first, the same place later (no sign, or the key signature's sign written)
      const later: Ev = { step, sign: operation === 'persist' ? 'none' : own };
      const events: Ev[] = [{ step, sign: local }, fill(), fill()];
      events.splice(want, 0, later);
      bars = [events.slice(0, 4)];
      wrongAt = want;
    } else if (operation === 'octave') {
      const others = placesOn(clef).filter((s) => s !== step && noteAtStep(s, clef).note.letter === letter);
      if (others.length === 0) continue;
      const later: Ev = { step: one(state, others) };
      const events: Ev[] = [{ step, sign: local }, fill(), fill()];
      events.splice(want, 0, later);
      bars = [events.slice(0, 4)];
      wrongAt = want;
    } else {
      // 2/4: the sign in the first bar, the same place after the bar line
      if (want === 1) continue;
      const second: Ev[] = want === 2 ? [{ step }, fill()] : [fill(), { step }];
      bars = [[{ step, sign: local }, fill()], second];
      wrongAt = want;
    }
    const score = scoreOf(clef, key, operation === 'bar' ? 2 : 4, bars);
    const sounds = soundsOf(score, key);
    // the wrong name: the mistake of the operation (the sign read where it does not hold, or not
    // read where it does): the other alteration of the same letter
    const right = sounds[wrongAt]!;
    const misread =
      operation === 'persist'
        ? pitchedNote(letter, right.octave, alterationOf(key, letter))
        : operation === 'replace'
          ? pitchedNote(letter, right.octave, 0)
          : pitchedNote(letter, right.octave, 0);
    if (misread.note.accidental === right.note.accidental) continue;
    const labels = sounds.map((p, i) => nameOfPitch(i === wrongAt ? misread : p));
    if (!allPlayable(sounds, clef)) continue;
    return { score: { ...score, labels }, wrongAt };
  }
  throw new Error(`AC53: no stretch for ${operation}`);
}

/** The operation of a question of AC53: the level's, or each in turn. */
const operationOf = (input: FamilyDraw, variant?: ContextVariant): ContextOperation => {
  const prepared = (input.extra as { operation?: ContextOperation } | undefined)?.operation;
  if (prepared) return prepared;
  const ops = (Object.keys(VARIANT_OF) as ContextOperation[]).filter((op) => !variant || VARIANT_OF[op] === variant);
  return evenly(input.state, `AC53:op:${variant ?? 'any'}`, ops);
};

/**
 * The variant a question of AC53 records, read from what it shows (before any answer): the wrong
 * name is at a place with a sign written before it in the same bar (`intracompasso`, O18), or not
 * (another octave or another bar: `alcance`, O19).
 */
export function contextVariantOf(q: TrailQuestion): ContextVariant {
  if (q.kind !== 'pitch' || q.visual?.type !== 'measure') throw new Error('AC53 is a stretch with names');
  const { score } = q.visual;
  const at = q.correctIndex;
  const barStart = [0, ...score.bars].filter((b) => b <= at).at(-1)!;
  const note = score.notes[at]!;
  const before = score.notes.slice(barStart, at);
  const signedBefore = before.some(
    (n) =>
      n.pitch?.note.letter === note.pitch?.note.letter &&
      n.pitch?.octave === note.pitch?.octave &&
      (n.sign ?? 'none') !== 'none',
  );
  return signedBefore ? 'intracompasso' : 'alcance';
}

/**
 * AC53 (Ache o erro): "Qual nome está errado?": four semínimas under a key signature with the name
 * each sounds under it, one of them wrong by the rule of the operation drawn. The options are the
 * places of the notes, 1 to 4 (the first carries the sign: it is never the mistake).
 */
export const AC53 = (keyOf: KeyChoice, variant?: ContextVariant): Family => ({
  id: 'AC53',
  game: 'spot',
  options: 4,
  positions: laterPositions,
  objectiveOf: (q) => AC53_OBJECTIVE[contextVariantOf(q)],
  draw: (input) => {
    const { state, want } = input;
    const key = signedKey(input, keyOf);
    const clef = (input.extra as { clef?: Clef } | undefined)?.clef ?? clefFor(state, 'AC53');
    let operation = operationOf(input, variant);
    if (operation === 'bar' && want === 1) operation = 'octave';
    // another octave of the letter may not fit on one clef (Si under Fá maior on the treble clef)
    const fits = (c: Clef) =>
      operation !== 'octave' ||
      alteredLetters(key).some((l) => placesOn(c).filter((s) => noteAtStep(s, c).note.letter === l).length >= 2);
    const { score } = contextStretch(input, key, fits(clef) ? clef : otherClef(clef), operation, want);
    const options = [1, 2, 3, 4].map((n): PitchOption => ({ kind: 'marks', values: [n] }));
    return pitchQuestion(state, 'wrongContext', { type: 'measure', score }, options, want, { spot: true });
  },
});

/**
 * The stretch of AC54 and AC55 (2/4): a note with a ♮ tied across the bar line, its continuation, and
 * a new attack of the same place after it (with no sign, or ♮ again); a note before in the first bar.
 */
function tiedStretch(input: FamilyDraw, key: ScaleId, clef: Clef) {
  const { state } = input;
  const letter = one(state, alteredLetters(key));
  const step = placeOf(input, clef, [letter]);
  const again = evenly(state, 'T9.7:tie:again', ['none', 'none', 'natural'] as const);
  const before = nearPlace(input, clef, step, [step]);
  const bars: Ev[][] = [
    [{ step: before }, { step, sign: 'natural', tie: true }],
    [{ step }, { step, sign: again }],
  ];
  const score = scoreOf(clef, key, 2, bars);
  return { score, sounds: soundsOf(score, key), letter };
}

/** AC54: "Que nota soa aqui?": the tied continuation (the ♮ goes on) or the new attack after it. */
export const AC54 = (keyOf: KeyChoice): Family => ({
  id: 'AC54',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const key = signedKey(input, keyOf);
    const clef = clefFor(state, 'AC54');
    const { score, sounds } = tiedStretch(input, key, clef);
    const at = evenly(state, 'AC54:at', [2, 3]);
    const right = sounds[at]!;
    return pitchQuestion(
      state,
      'soundsHere',
      { type: 'measure', score: { ...score, marked: at } },
      nameOptions(input, right),
      want,
    );
  },
});

/** Places 2 and 3 in turn (AC55: the continuation or the new attack). */
const tiePositions = (random: Random, n: number, round: number): number[] =>
  shuffle(
    random,
    Array.from({ length: n }, (_, i) => 2 + ((i + round) % 2)),
  );

/**
 * AC55 (Ache o erro): the same stretch with a name under each note: the continuation named with the
 * key signature's sign (as if attacked again), or the new attack named natural (as if the ♮ of the
 * tie still held). The options are the places 1 to 4.
 */
export const AC55 = (keyOf: KeyChoice): Family => ({
  id: 'AC55',
  game: 'spot',
  options: 4,
  positions: tiePositions,
  draw: (input) => {
    const { state, want } = input;
    for (let tries = 0; tries < 50; tries++) {
      const key = signedKey(input, keyOf);
      const clef = clefFor(state, 'AC55');
      const { score, sounds, letter } = tiedStretch(input, key, clef);
      const right = sounds[want]!;
      const misread = pitchedNote(letter, right.octave, right.note.accidental === 0 ? alterationOf(key, letter) : 0);
      if (misread.note.accidental === right.note.accidental) continue;
      const labels = sounds.map((p, i) => nameOfPitch(i === want ? misread : p));
      const options = [1, 2, 3, 4].map((n): PitchOption => ({ kind: 'marks', values: [n] }));
      return pitchQuestion(state, 'wrongContext', { type: 'measure', score: { ...score, labels } }, options, want, {
        spot: true,
      });
    }
    throw new Error('AC55: no stretch fits');
  },
});
