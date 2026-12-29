/**
 * T7 · the signs and the spellings: A1–A6 (T7.3, sustenido, bemol, bequadro), E1–E6 (T7.4,
 * enharmonic spellings on black and white keys) and P1–P4 (T7.5, reading and writing altered notes
 * on both clefs). Sheet `docs/trilha/T7-tom-e-semitom/FICHA.md`.
 *
 * Two criteria (sheet, "Dois critérios diferentes de correção"): a key asked for by its sound
 * accepts any spelling of it (the key is the same); a name, a sign or a spelling asked for accepts
 * only itself, never the other spelling of the same sound.
 */
import {
  accidentalOfSign,
  type Clef,
  type Letter,
  letterIndex,
  LETTERS,
  midiOf,
  noteAtStep,
  pitchClassOf,
  pitchedNote,
  type PitchedNote,
  type PrintedSign,
  simpleSpellings,
  staffPosition,
} from '@clube/theory';
import { type DrawState, evenly, pickNew, placed } from '../drawing';
import type { KeyboardView, PlaceQuestion } from '../keyboard/questions';
import { keysOfView, viewFrom } from '../keyboard/windows';
import { pick, shuffle } from '../random';
import type { Family } from '../v2/rounds';
import { isWhiteAltered, nameKey, nameOf, pitchOfName } from './names';
import { pitchQuestion, spotQuestion } from './pitch-question';
import type { NoteName, NotePairsQuestion, PitchOption, PitchQuestion } from './questions';
import {
  BLACK_FLATS,
  BLACK_SHARPS,
  findOne,
  hasWindow,
  WHITE_ALTERED,
  window8,
  word,
  wordsInOrder,
  written,
} from './t7-common';

/** The keyboard of 8 keys that holds every key given. */
const windowWith = (state: DrawState, keys: readonly number[]) =>
  window8(state, (onIt) => keys.every((k) => onIt.includes(k)));

/**
 * A natural note of a letter in the octave of the keyboards (Dó4 to Si4) or the one below, where a
 * keyboard of 8 holds it and its altered neighbour (`sign`).
 */
function natural(state: DrawState, letter: Letter, sign: PrintedSign): PitchedNote {
  const octaves = shuffle(state.random, [4, 3]).filter((octave) =>
    hasWindow([midiOf(pitchedNote(letter, octave)), midiOf(pitchedNote(letter, octave, accidentalOfSign(sign) ?? 0))]),
  );
  return pitchedNote(letter, octaves[0]!);
}

/** A letter whose sign leads to a black key: sustenidos on Dó, Ré, Fá, Sol, Lá; bemóis on Ré, Mi, Sol, Lá, Si. */
const lettersFor = (sign: 'sharp' | 'flat') => (sign === 'sharp' ? BLACK_SHARPS : BLACK_FLATS);
const SIGNS = ['sharp', 'flat'] as const;

// ---- T7.3 · sustenido and bemol (N1), bequadro (N2)

/** A1: "Qual sinal deixa o Ré um semitom mais agudo?" (♯ · ♭), or "O que o sustenido faz com o Ré?". */
export const A1: Family = {
  id: 'A1',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const sign = SIGNS[want]!;
    const letter = pickNew(state, lettersFor(sign), (l) => `A1:${l}`);
    const note = pitchedNote(letter, 4);
    // the name of the sign, or what it does: both forms alternate
    if (evenly(state, 'A1:form', [true, false])) {
      return pitchQuestion(
        state,
        sign === 'sharp' ? 'signRaises' : 'signLowers',
        undefined,
        wordsInOrder(['sharp', 'flat']),
        want,
        {
          note,
        },
      );
    }
    return pitchQuestion(state, 'whatSignDoes', undefined, wordsInOrder(['raises', 'lowers']), want, { note, sign });
  },
};

/** A2: the natural lit, "Toque o Sol bemol": the key counts, not a spelling. */
export const A2: Family = {
  id: 'A2',
  game: 'find',
  draw: ({ state }) => {
    const sign = evenly(state, 'A2', SIGNS);
    const letter = pickNew(state, lettersFor(sign), (l) => `A2:${l}`);
    const base = natural(state, letter, sign);
    const note = pitchedNote(letter, base.octave, accidentalOfSign(sign)!);
    const view = windowWith(state, [midiOf(base), midiOf(note)]);
    return findOne(state, view, { type: 'spelled', note }, midiOf(note), [midiOf(base)]);
  },
};

/** An altered note of T7.3 (a black key): Fá♯, Si♭... */
function altered(state: DrawState, sign: 'sharp' | 'flat', family: string): PitchedNote {
  const letter = pickNew(state, lettersFor(sign), (l) => `${family}:${l}`);
  return pitchedNote(letter, 4, accidentalOfSign(sign)!);
}

/** A3: "O Fá♯ soa mais grave ou mais agudo que o Fá natural?" (Mais grave · Mais agudo). */
export const A3: Family = {
  id: 'A3',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    const note = altered(state, want === 0 ? 'flat' : 'sharp', 'A3');
    return pitchQuestion(state, 'soundsVsNatural', undefined, wordsInOrder(['lower', 'higher']), want, { note });
  },
};

/** A4: "No mesmo compasso, depois do Si♭: qual sinal cancela o bemol?" (♮ among the four signs). */
export const A4: Family = {
  id: 'A4',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const note = altered(state, evenly(state, 'A4', SIGNS), 'A4');
    // the alteration is still in force in the bar: "Sem sinal" would keep it, so it is wrong
    const options = placed(state, want, word('natural'), [word('sharp'), word('flat'), word('noSign')]);
    return pitchQuestion(
      state,
      'cancelSign',
      { type: 'staff', clef: 'treble', notes: [written(note)] },
      options,
      want,
      { note },
    );
  },
};

/** A5: the altered key lit (Si♭), "Toque a nota depois do bequadro": the natural. */
export const A5: Family = {
  id: 'A5',
  game: 'find',
  draw: ({ state }) => {
    const sign = evenly(state, 'A5', SIGNS);
    const letter = pickNew(state, lettersFor(sign), (l) => `A5:${l}`);
    const base = natural(state, letter, sign);
    const note = pitchedNote(letter, base.octave, accidentalOfSign(sign)!);
    const view = windowWith(state, [midiOf(base), midiOf(note)]);
    return findOne(state, view, { type: 'cancel', note }, midiOf(base), [midiOf(note)]);
  },
};

/** A6: "De Fá♯ para Fá♮, o som sobe ou desce?" (Sobe · Desce): the bequadro goes either way. */
export const A6: Family = {
  id: 'A6',
  game: 'lightning',
  options: 2,
  draw: ({ state, want }) => {
    // up when the flat is cancelled, down when the sharp is
    const note = altered(state, want === 0 ? 'flat' : 'sharp', 'A6');
    return pitchQuestion(state, 'cancelMove', undefined, wordsInOrder(['up', 'down']), want, { note });
  },
};

// ---- T7.4 · enharmonic spellings: black keys (N1), white keys (N2)

/** The five black keys of the octave of the Dó central, by their sharp: Dó♯ to Lá♯. */
const BLACK_KEYS = [61, 63, 66, 68, 70] as const;
const sharpOf = (midi: number) => simpleSpellings(midi).find((p) => p.note.accidental === 1)!;
const flatOf = (midi: number) => simpleSpellings(midi).find((p) => p.note.accidental === -1)!;

/** E1: a black key lit, "Qual é o nome desta tecla com bemol?": four names with that sign. */
export const E1: Family = {
  id: 'E1',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const flat = evenly(state, 'E1', [true, false]);
    const view = window8(state);
    const blacks = keysOfView(view).filter((k) => BLACK_KEYS.includes(((k % 12) + 60) as (typeof BLACK_KEYS)[number]));
    const key = pickNew(state, blacks, (k) => `E:${k % 12}`);
    const spelled = flat ? flatOf(key) : sharpOf(key);
    const others = (flat ? BLACK_FLATS : BLACK_SHARPS).filter((l) => l !== spelled.note.letter);
    const options = placed(
      state,
      want,
      nameOption(nameOf(spelled)),
      shuffle(state.random, others)
        .slice(0, 3)
        .map((letter) => nameOption({ letter, sign: flat ? 'flat' : 'sharp' })),
    );
    return pitchQuestion(
      state,
      flat ? 'nameWithFlat' : 'nameWithSharp',
      { type: 'keys', keyboard: { ...view, lit: [key] } },
      options,
      want,
    );
  },
};

const nameOption = (name: NoteName, register?: 'above' | 'below'): PitchOption => ({
  kind: 'name',
  name,
  ...(register ? { register } : {}),
});

/** A Pares of names of the same pitch: three on the left, their partners shuffled on the right. */
function notePairs(
  state: DrawState,
  left: readonly PitchedNote[],
  partnerOf: (p: PitchedNote) => PitchedNote,
): NotePairsQuestion {
  const right = shuffle(state.random, left.map(partnerOf));
  const matches = left.map((p) =>
    right.findIndex((r) => midiOf(r) === midiOf(partnerOf(p)) && r.note.letter === partnerOf(p).note.letter),
  );
  return { kind: 'notePairs', index: state.index, left, right, matches };
}

/** E2: three sustenidos linked to their bemóis (Dó♯ ↔ Ré♭): three of the five black keys. */
export const E2: Family = {
  id: 'E2',
  game: 'pairs',
  draw: ({ state }) => {
    const keys = shuffle(state.random, BLACK_KEYS).slice(0, 3);
    const [from, to] = evenly(state, 'E2', [true, false]) ? [sharpOf, flatOf] : [flatOf, sharpOf];
    return notePairs(state, keys.map(from), (p) => to(midiOf(p)));
  },
};

/** E3: "Toque o Mi♭" (no key lit): every keyboard of 8 has one key of each black. */
export const E3: Family = {
  id: 'E3',
  game: 'find',
  draw: ({ state }) => {
    const view = window8(state);
    const key = pickNew(
      state,
      keysOfView(view).filter((k) => BLACK_KEYS.includes(((k % 12) + 60) as never)),
      (k) => `E:${k % 12}`,
    );
    const note = evenly(state, 'E3', [true, false]) ? sharpOf(key) : flatOf(key);
    return findOne(state, view, { type: 'spelled', note }, key);
  },
};

/** The natural with the same sound as Mi♯, Fá♭, Si♯ or Dó♭ (Si♯4 is Dó5; Dó♭5 is Si4). */
const naturalOf = (p: PitchedNote) => simpleSpellings(midiOf(p)).find((s) => s.note.accidental === 0)!;

/** Where a letter lies from another: the nearest way (Si → Dó is above, Dó → Si below). */
function registerOf(from: Letter, to: Letter): 'above' | 'below' | undefined {
  if (from === to) return undefined;
  const up = (letterIndex(to) - letterIndex(from) + 7) % 7;
  return up <= 3 ? 'above' : 'below';
}

/** E4: "Qual tem o mesmo som de Mi♯?" Fá, Mi, Fá♯, Ré: one natural with the same sound. */
export const E4: Family = {
  id: 'E4',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const note = evenly(state, 'E4', WHITE_ALTERED);
    const right = naturalOf(note);
    // plausible neighbours of either spelling, none with the same sound
    const near = LETTERS.filter((l) => {
      const d = Math.min(
        (letterIndex(l) - letterIndex(note.note.letter) + 7) % 7,
        (letterIndex(note.note.letter) - letterIndex(l) + 7) % 7,
      );
      return d <= 2;
    });
    const candidates = near
      .flatMap((letter) => (['none', 'sharp', 'flat'] as const).map((sign): NoteName => ({ letter, sign })))
      .filter((n) => nameKey(n) !== nameKey(nameOf(note)) && nameKey(n) !== nameKey(nameOf(right)))
      .filter((n) => !sameSoundName(note, n));
    // the natural of the same letter first: the usual mistake ("Mi♯ is Mi")
    const base: NoteName = { letter: note.note.letter, sign: 'none' };
    // no two options of one sound: a pair of them would rule itself out
    const others = [base];
    for (const n of shuffle(
      state.random,
      candidates.filter((c) => nameKey(c) !== nameKey(base)),
    )) {
      if (others.length === 3) break;
      const pitch = (x: NoteName) => pitchClassOfName(x);
      if (!others.some((o) => pitch(o) === pitch(n))) others.push(n);
    }
    const options = placed(
      state,
      want,
      nameOption(nameOf(right), registerOf(note.note.letter, right.note.letter)),
      others.map((n) => nameOption(n, registerOf(note.note.letter, n.letter))),
    );
    return pitchQuestion(state, 'sameSoundAs', undefined, options, want, { note });
  },
};

/** The pitch class of a name (0–11), whatever its octave. */
const pitchClassOfName = (name: NoteName) => pitchClassOf(pitchOfName(name).note);

/** True when a name, at its nearest place to the note, has the note's sound. */
function sameSoundName(note: PitchedNote, name: NoteName): boolean {
  const accidental = accidentalOfSign(name.sign) ?? 0;
  return [-1, 0, 1].some((shift) => midiOf(pitchedNote(name.letter, note.octave + shift, accidental)) === midiOf(note));
}

/** E5: three of Mi♯, Fá♭, Si♯, Dó♭ linked to the natural with the same sound. */
export const E5: Family = {
  id: 'E5',
  game: 'pairs',
  draw: ({ state }) => {
    const three = shuffle(state.random, WHITE_ALTERED).slice(0, 3);
    return evenly(state, 'E5', [true, false])
      ? notePairs(state, three, naturalOf)
      : notePairs(state, three.map(naturalOf), (n) => WHITE_ALTERED.find((w) => midiOf(w) === midiOf(n))!);
  },
};

/** E6: the natural of the same letter lit, "Toque o Mi♯ nesta região": the key of Fá. */
export const E6: Family = {
  id: 'E6',
  game: 'find',
  draw: ({ state }) => {
    const shape = evenly(state, 'E6', WHITE_ALTERED);
    const octave = evenly(state, 'E6:oct', [0, -1]);
    const note = pitchedNote(shape.note.letter, shape.octave + octave, shape.note.accidental);
    const base = pitchedNote(note.note.letter, note.octave);
    const view = windowWith(state, [midiOf(base), midiOf(note)]);
    return findOne(state, view, { type: 'spelled', note }, midiOf(note), [midiOf(base)]);
  },
};

/** The black keys of T7.4 a question shows or asks for, by their class (0 to 11): N1 goes through all five. */
export function blackClassesOf(
  q: PitchQuestion | NotePairsQuestion | { kind: 'find'; targets: readonly number[] },
): number[] {
  if (q.kind === 'notePairs') return q.left.map((p) => midiOf(p) % 12);
  if (q.kind === 'find') return q.targets.map((k) => k % 12);
  return q.visual?.type === 'keys' ? q.visual.keyboard.lit.map((k) => k % 12) : [];
}

// ---- T7.5 · reading and writing altered notes

/** The places inside the staff where reading starts (sheet: sol Mi4–Fá5, fá Sol2–Lá3). */
const INSIDE = { min: 0, max: 8 } as const;
export type ClefChoice = Clef | 'both';
const clefInTurn = (state: DrawState, choice: ClefChoice): Clef =>
  choice === 'both' ? evenly(state, 'P:clef', ['treble', 'bass'] as const) : choice;

/** The signs of a staff card: most often ♯ or ♭, sometimes none, a bequadro now and then. */
const CARD_SIGNS: readonly PrintedSign[] = ['sharp', 'flat', 'sharp', 'flat', 'none', 'natural'];

/** A written note inside the staff, its sign, and the note it is (Lá♭4). */
function staffCard(state: DrawState, clef: Clef, family: string, whiteAltered: boolean) {
  for (let tries = 0; tries < 100; tries++) {
    const step = INSIDE.min + Math.floor(state.random() * (INSIDE.max - INSIDE.min + 1));
    const place = noteAtStep(step, clef);
    const sign = whiteAltered
      ? pick(state.random, ['sharp', 'flat'] as const)
      : evenly(state, `${family}:sign`, CARD_SIGNS);
    const note = pitchedNote(place.note.letter, place.octave, accidentalOfSign(sign) ?? 0);
    if (isWhiteAltered(note) !== whiteAltered) continue;
    return { step, sign, note };
  }
  throw new Error(`${family}: no card`);
}

/**
 * Whether a question of the level brings an altered white key (Mi♯, Fá♭, Si♯, Dó♭): one per round
 * of T7.5 (sheet: "ao menos um caso em tecla branca alterada por rodada"). Each question draws one
 * with chance 1/4; the level's check keeps the rounds that have one.
 */
const whiteCase = (state: DrawState) => evenly(state, 'P:white', [true, false, false, false]);

/** P1: a note alone on a staff, "Que nota está escrita?": the name with its sign. */
export const p1 = (clefs: ClefChoice): Family => ({
  id: 'P1',
  game: 'lightning',
  options: 4,
  draw: ({ state, want }) => {
    const clef = clefInTurn(state, clefs);
    const { sign, note } = staffCard(state, clef, 'P1', whiteCase(state));
    const right: NoteName = { letter: note.note.letter, sign };
    // the same place with another sign, and the neighbours with this one: never "Lá" next to "Lá♮"
    const sameLetter = (['none', 'sharp', 'flat'] as const)
      .filter((s) => s !== sign && !(sign === 'natural' && s === 'none'))
      .map((s): NoteName => ({ letter: right.letter, sign: s }));
    const neighbours = [-1, 1].map((d): NoteName => ({
      letter: LETTERS[(letterIndex(right.letter) + d + 7) % 7]!,
      sign: sign === 'natural' || sign === 'none' ? pick(state.random, ['sharp', 'flat'] as const) : sign,
    }));
    const others = shuffle(state.random, [...sameLetter, ...neighbours]).slice(0, 3);
    const options = placed(
      state,
      want,
      nameOption(right),
      others.map((n) => nameOption(n)),
    );
    return pitchQuestion(
      state,
      'writtenNote',
      { type: 'staff', clef, notes: [{ letter: note.note.letter, octave: note.octave, sign }] },
      options,
      want,
    );
  },
});

/** The keyboards of 15 keys that hold the inside of each staff and the Dó central. */
const READING_VIEW: Readonly<Record<Clef, KeyboardView>> = {
  treble: { ...viewFrom(pitchedNote('B', 3), 15), reference: 60 },
  bass: { ...viewFrom(pitchedNote('E', 2), 15), reference: 60 },
};

/** P2: a note alone on a staff, "Toque esta nota": its real pitch, on a keyboard with the Dó central marked. */
export const p2 = (clefs: ClefChoice): Family => ({
  id: 'P2',
  game: 'find',
  draw: ({ state }) => {
    const clef = clefInTurn(state, clefs);
    const { note } = staffCard(state, clef, 'P2', whiteCase(state));
    const view = READING_VIEW[clef];
    return findOne(state, view, { type: 'staff', note, clefSign: clef }, midiOf(note));
  },
});

/** Another name for a written note: the other spelling of its sound, or a neighbour letter. */
function wrongName(state: DrawState, note: PitchedNote, sign: PrintedSign): NoteName {
  const enharmonic = simpleSpellings(midiOf(note)).filter((p) => p.note.letter !== note.note.letter);
  if (enharmonic.length > 0 && evenly(state, 'P3:wrong', [true, false])) return nameOf(pick(state.random, enharmonic));
  const other = (['none', 'sharp', 'flat'] as const).filter((s) => s !== sign && !(sign === 'natural' && s === 'none'));
  return { letter: note.note.letter, sign: pick(state.random, other) };
}

/** P3: four staff cards with a name under each; one name is wrong (Si♭ called Lá♯). */
export const p3 = (clefs: ClefChoice): Family => ({
  id: 'P3',
  game: 'spot',
  options: 4,
  draw: ({ state, want }) => {
    const clef = clefInTurn(state, clefs);
    const cards = Array.from({ length: 4 }, (_, i) => staffCard(state, clef, 'P3', i === 0 && whiteCase(state)));
    const card = ({ sign, note }: (typeof cards)[number], name: NoteName): PitchOption => ({
      kind: 'card',
      visual: { type: 'staff', clef, notes: [{ letter: note.note.letter, octave: note.octave, sign }] },
      claim: { type: 'name', name },
    });
    const [wrong, ...right] = shuffle(state.random, cards);
    return spotQuestion(
      state,
      'wrongName',
      want,
      card(wrong!, wrongName(state, wrong!.note, wrong!.sign)),
      right.map((c) => card(c, { letter: c.note.note.letter, sign: c.sign })),
    );
  },
});

/** P4: "Escreva o Lá♭": a stretch of the staff with one place of that letter, the sign chosen apart. */
export const p4 = (clefs: ClefChoice): Family => ({
  id: 'P4',
  game: 'place',
  draw: ({ state }): PlaceQuestion => {
    const clef = clefInTurn(state, clefs);
    const bequadro = evenly(state, 'P4:natural', [false, false, false, true]);
    const { step, note } = staffCard(state, clef, 'P4', !bequadro && whiteCase(state));
    const sign: PrintedSign = bequadro
      ? 'natural'
      : note.note.accidental === 1
        ? 'sharp'
        : note.note.accidental === -1
          ? 'flat'
          : pick(state.random, ['sharp', 'flat'] as const);
    // a stretch of 7 places (one of each letter) around the target, inside the staff and one ledger line
    const low = Math.max(-2, Math.min(step - Math.floor(state.random() * 7), 10 - 6));
    const minStep = Math.min(low, step);
    const maxStep = minStep + 6;
    const start = pick(
      state.random,
      Array.from({ length: 7 }, (_, i) => minStep + i).filter((s) => s !== step),
    );
    const context = bequadro ? { context: { step, sign: pick(state.random, ['sharp', 'flat'] as const) } } : {};
    return {
      kind: 'place',
      index: state.index,
      clefSign: clef,
      prompt: { type: 'spelled', letter: note.note.letter, sign },
      start,
      minStep,
      maxStep,
      targets: [step],
      signs: true,
      ...context,
    };
  },
});

/** The note a staff card or an Ache no instrumento of T7.5 shows (for the round's white-key check). */
export function isWhiteCase(note: PitchedNote | undefined, sign?: PrintedSign): boolean {
  if (!note) return false;
  const accidental = sign ? (accidentalOfSign(sign) ?? 0) : note.note.accidental;
  return isWhiteAltered(pitchedNote(note.note.letter, note.octave, accidental));
}

/** Kept for the staff of the tests: where a note is written. */
export const stepOf = (note: PitchedNote, clef: Clef) => staffPosition(note, clef).step;
