/**
 * T9.8 · Percepção auditiva (sheet `docs/trilha/T9-armaduras-de-clave/FICHA.md`, "Escuta"; catalog
 * S01–S14 of `ITENS-DE-REFERENCIA.md`; families AC56, AC57, AC59–AC63; AC58 is experimental and
 * never drawn).
 *
 * - Every sound is heard to its end with the app's sound on before the answers open (`mustHear`,
 *   `soundRequired`); it can be heard again freely; a sound that did not play is never a mistake.
 * - Isolated attacks: piano, 400 ms each, one every 500 ms, all at one level. Bars (AC62, AC63 with
 *   a tie): each figure's length, the tied note one sound with no new attack.
 * - No absolute pitch: the stretches compared start on the same pitch (the anchor) and differ in one
 *   note by a semitone; no answer asks a spelling by its sound.
 * - Every option of a choice sounds different in the stretch played (AC60: Sol and Ré maior over a
 *   stretch with no Dó sound the same, so they never come together; K13).
 */
import {
  type Clef,
  keyAlteration,
  type Letter,
  midiOf,
  noteAtStep,
  pitchedNote,
  type PitchedNote,
  type PrintedSign,
  type WrittenNote,
} from '@clube/theory';
import { clefInTurn, evenly, insertedAt, one } from '../drawing';
import type { ListenOption, ListenPrompt, ListenQuestion, Sound, TextAnswer } from '../listen/questions';
import { type Random, shuffle } from '../random';
import type { ScaleId } from '../scale/scales';
import type { Family, FamilyDraw } from '../v2/rounds';
import { scoreOf } from './score';
import { keyNames } from './signatures';
import {
  allPlayable,
  attacksSound,
  keyStaff,
  passageSound,
  placesOn,
  soundsOfIsolated,
  T9_KEYS,
  writtenAt,
} from './t9-common';

/** A listening question of T9. */
function listen(
  input: FamilyDraw,
  prompt: ListenPrompt,
  sounds: readonly Sound[],
  options: readonly ListenOption[],
  correctIndex: number,
  more: Partial<ListenQuestion> = {},
): ListenQuestion {
  return {
    kind: 'listen',
    index: input.state.index,
    prompt,
    sounds,
    options,
    correctIndex,
    mustHear: true,
    ...more,
  };
}

const text = (value: TextAnswer): ListenOption => ({ kind: 'text', value });
const vector = (notes: readonly PitchedNote[]) => notes.map(midiOf).join(',');
const alters = (key: ScaleId, letter: Letter) => keyAlteration(keyNames(key), letter) !== 0;

/** Four written notes next to each other on a clef, from a place, going up or down (no sign). */
function stretch(input: FamilyDraw, clef: Clef, accept: (notes: WrittenNote[]) => boolean): WrittenNote[] {
  const places = placesOn(clef).filter((s) => s >= -1 && s <= 9);
  for (let tries = 0; tries < 200; tries++) {
    const start = one(input.state, places);
    const up = input.state.random() < 0.7;
    const steps = [0, 1, 2, 3].map((d) => start + (up ? d : -d));
    if (!steps.every((s) => places.includes(s))) continue;
    const notes = steps.map((s) => writtenAt(s, clef));
    if (accept(notes)) return notes;
  }
  throw new Error('no stretch of four notes fits');
}

/** The same pitches with one inner note a semitone away, spelled on its own letter (S01–S12). */
function oneChanged(input: FamilyDraw, notes: readonly PitchedNote[]): PitchedNote[] {
  const at = one(input.state, [1, 2, 3]);
  const n = notes[at]!;
  const choices = ([-1, 0, 1] as const).filter((a) => a !== n.note.accidental);
  const accidental = one(input.state, choices);
  return notes.map((m, i) => (i === at ? pitchedNote(n.note.letter, n.octave, accidental) : m));
}

/** A stretch heard under a key signature that alters one of its inner notes. */
function heardStretch(input: FamilyDraw) {
  const key = one(input.state, ['G', 'D', 'F', 'Bb'] as const);
  const clef = clefInTurn(input.state, 'T9.8:clef');
  const notes = stretch(
    input,
    clef,
    (ns) => !alters(key, ns[0]!.letter) && ns.slice(1).some((n) => alters(key, n.letter)),
  );
  const pitches = soundsOfIsolated(notes, keyNames(key));
  return { key, clef, notes, pitches };
}

/** AC56: "Os dois trechos soam iguais ou diferentes?": the same, or one note a semitone away. */
export const AC56: Family = {
  id: 'AC56',
  game: 'listen',
  options: 2,
  draw: (input) => {
    const { want } = input;
    const { pitches } = heardStretch(input);
    const other = want === 0 ? pitches : oneChanged(input, pitches);
    return listen(
      input,
      't9SameOrDifferent',
      [attacksSound(pitches), attacksSound(other)],
      [text('same'), text('different')],
      want,
      {
        evenTiming: true,
      },
    );
  },
};

/** AC57: the first sound is the model; "Qual soa igual ao modelo?": it, or one note a semitone away. */
export const AC57: Family = {
  id: 'AC57',
  game: 'listen',
  options: 2,
  draw: (input) => {
    const { want } = input;
    const { pitches } = heardStretch(input);
    const other = oneChanged(input, pitches);
    const pair = want === 0 ? [pitches, other] : [other, pitches];
    return listen(
      input,
      't9MatchReference',
      [attacksSound(pitches), ...pair.map(attacksSound)],
      [text('sound1'), text('sound2')],
      want,
      { reference: true, evenTiming: true },
    );
  },
};

/** Key signatures whose sounds over the notes are all different, the right one among them. */
function distinctKeys(input: FamilyDraw, notes: readonly WrittenNote[], right: ScaleId, count: number): ScaleId[] {
  const seen = new Set([vector(soundsOfIsolated(notes, keyNames(right)))]);
  const out: ScaleId[] = [];
  for (const key of shuffle(
    input.state.random,
    T9_KEYS.filter((k) => k !== right),
  )) {
    const v = vector(soundsOfIsolated(notes, keyNames(key)));
    // the first note is the anchor: the same in every option
    if (seen.has(v) || alters(key, notes[0]!.letter)) continue;
    seen.add(v);
    out.push(key);
    if (out.length === count) break;
  }
  return out;
}

/**
 * AC59: "Qual pauta mostra o que você ouviu?": the same four notes under two or three key signatures
 * that sound different over them; the first note sounds the same in all (the anchor).
 */
export const AC59: Family = {
  id: 'AC59',
  game: 'listen',
  options: 3,
  draw: (input) => {
    const { want } = input;
    for (let tries = 0; tries < 50; tries++) {
      const { key, clef, notes, pitches } = heardStretch(input);
      const others = distinctKeys(input, notes, key, 2);
      if (others.length < 2) continue;
      const keys = insertedAt(want, key, others);
      const options = keys.map((k): ListenOption => ({ kind: 'keyStaff', value: keyStaff(clef, k, notes) }));
      return listen(input, 't9WhichStaff', [attacksSound(pitches)], options, want);
    }
    throw new Error('AC59: no three key signatures sound apart');
  },
};

/**
 * AC60: "Com qual armadura a pauta soa assim?": four notes written with no key signature yet, and two
 * or three key signatures that sound different over them (never Sol and Ré maior together over a
 * stretch with no Dó: they sound the same there).
 */
export const AC60: Family = {
  id: 'AC60',
  game: 'listen',
  options: 3,
  draw: (input) => {
    const { want } = input;
    for (let tries = 0; tries < 50; tries++) {
      const { key, clef, notes, pitches } = heardStretch(input);
      const others = distinctKeys(input, notes, key, 2);
      if (others.length < 2) continue;
      const keys = insertedAt(want, key, others);
      const options = keys.map((k): ListenOption => ({ kind: 'keySignature', value: keyStaff(clef, k) }));
      return listen(input, 't9WhichKey', [attacksSound(pitches)], options, want, {
        keyStaff: keyStaff(clef, [], notes),
      });
    }
    throw new Error('AC60: no three key signatures sound apart');
  },
};

/** The sign words, by the sign. */
const SIGN_TEXT: Readonly<Record<PrintedSign, TextAnswer>> = {
  none: 'signNone',
  natural: 'signNatural',
  sharp: 'signSharp',
  flat: 'signFlat',
};

/** Places 1 and 2 in turn: "Sem sinal" is never the answer (the sign is needed). */
const needed = (random: Random, n: number, round: number): number[] =>
  shuffle(
    random,
    Array.from({ length: n }, (_, i) => 1 + ((i + round) % 2)),
  );

/**
 * AC61: "Que sinal a nota marcada precisa para soar assim?": four notes under a key signature, one
 * marked with no sign; the sound has it changed by a local sign. Three signs, each sounding different
 * at that note: for a letter the key signature alters, none · ♮ · the other sign (♮ is right); for one
 * it does not alter (Ré, Sol, Lá), none · ♯ · ♭.
 */
export const AC61: Family = {
  id: 'AC61',
  game: 'listen',
  options: 3,
  positions: needed,
  draw: (input) => {
    const { want, state } = input;
    for (let tries = 0; tries < 100; tries++) {
      const key = one(state, ['G', 'D', 'F', 'Bb'] as const);
      const clef = clefInTurn(state, 'AC61');
      const onAltered = want === 1 && evenly(state, 'AC61:altered', [true, false]);
      const notes = stretch(input, clef, (ns) => !alters(key, ns[0]!.letter));
      const places = [1, 2, 3].filter((i) =>
        onAltered
          ? alters(key, notes[i]!.letter)
          : ['D', 'G', 'A'].includes(notes[i]!.letter) && !alters(key, notes[i]!.letter),
      );
      if (places.length === 0) continue;
      const at = one(state, places);
      const own = keyAlteration(keyNames(key), notes[at]!.letter);
      const signs: PrintedSign[] = onAltered
        ? ['none', 'natural', own === 1 ? 'flat' : 'sharp']
        : ['none', 'sharp', 'flat'];
      const right = signs[want]!;
      const heard = soundsOfIsolated(
        notes.map((n, i) => (i === at ? { ...n, sign: right } : n)),
        keyNames(key),
      );
      if (!allPlayable(heard, clef)) continue;
      const options = signs.map((s) => text(SIGN_TEXT[s]));
      return listen(input, 't9WhichSign', [attacksSound(heard)], options, want, {
        keyStaff: keyStaff(clef, key, notes, { marked: at }),
      });
    }
    throw new Error('AC61: no stretch fits');
  },
};

/** What a stretch of AC62/AC63 shows and how it sounds right and wrong. */
interface Played {
  readonly more: Partial<ListenQuestion>;
  readonly right: Sound;
  readonly wrongs: readonly Sound[];
}

/**
 * The stretch of AC62 and AC63: four isolated notes under a key signature (S01–S12: a wrong play
 * forgets a sign of the key signature), or, one time in three, two 2/4 bars with a ♮ tied across the
 * bar line and a new attack after it (S13, S14: a wrong play keeps the ♮ on the new attack).
 */
function played(input: FamilyDraw, id: string): Played {
  const { state } = input;
  const metric = evenly(state, `${id}:metric`, [false, false, true]);
  if (!metric) {
    const { key, clef, notes, pitches } = heardStretch(input);
    const forgotten = pitches.map((p, i) => (alters(key, notes[i]!.letter) ? pitchedNote(p.note.letter, p.octave) : p));
    const added = oneChanged(input, pitches);
    const wrongs = [forgotten, added].filter((w) => vector(w) !== vector(pitches));
    const unique = [...new Map(wrongs.map((w) => [vector(w), w])).values()];
    return {
      more: { keyStaff: keyStaff(clef, key, notes) },
      right: attacksSound(pitches),
      wrongs: unique.map(attacksSound),
    };
  }
  const key = one(state, ['G', 'D', 'F', 'Bb'] as const);
  const clef = clefInTurn(state, `${id}:clef`);
  const letter = keyNames(key)[0]!.letter;
  const step = one(
    state,
    placesOn(clef).filter((s) => s >= 0 && s <= 8 && noteAtStep(s, clef).note.letter === letter),
  );
  const score = scoreOf(clef, key, 2, [[{ step, sign: 'natural', figure: 'half', tie: true }], [{ step }, { step }]]);
  const kept = { ...score, notes: score.notes.map((n, i) => (i === 2 ? { ...n, sign: 'natural' as const } : n)) };
  return {
    more: { score },
    right: passageSound(score, keyNames(key)),
    wrongs: [passageSound(kept, keyNames(key))],
  };
}

/** AC62: "A execução seguiu a partitura?": the right play or a wrong one, two and two in a round. */
export const AC62: Family = {
  id: 'AC62',
  game: 'listen',
  options: 2,
  draw: (input) => {
    const { want } = input;
    const { more, right, wrongs } = played(input, 'AC62');
    const sound = want === 0 ? right : one(input.state, wrongs);
    return listen(input, 't9CheckPlay', [sound], [text('rightPlay'), text('wrongPlay')], want, more);
  },
};

/** AC63: "Qual execução segue a partitura?": two or three plays, one right, the others each wrong by one sign. */
export const AC63: Family = {
  id: 'AC63',
  game: 'listen',
  options: 2,
  draw: (input) => {
    const { want } = input;
    const { more, right, wrongs } = played(input, 'AC63');
    const wrong = one(input.state, wrongs);
    const sounds = want === 0 ? [right, wrong] : [wrong, right];
    return listen(input, 't9WhichPlay', sounds, [text('sound1'), text('sound2')], want, { ...more, evenTiming: true });
  },
};
