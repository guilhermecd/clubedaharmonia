/**
 * T8.4 and T8.5 · Construindo escalas com sustenidos e com bemóis, and the construction going down
 * of T8.6.N2 (sheet `docs/trilha/T8-escala-maior/FICHA.md`; catalog `ITENS-DE-REFERENCIA.md`).
 *
 * - EM24 the spelling of a degree (one target per question; the scale's signs all covered in the
 *   round), EM25 the names built with their signs (Monte a sequência: one whole scale and one segment
 *   per round, proposal T8-R03; a bank of every name and every sign that never tells how many signs),
 *   EM26 a segment on the keyboard (its steps told), EM27 the whole scale on the keyboard (in
 *   `t8-structure.ts`), EM28 the card with a pitch that breaks the scale (Ache o erro);
 * - EM33 a segment going down on the keyboard (its steps told); EM34 the whole scale going down is
 *   `scalePath` too.
 *
 * The keyboard proves the pitch, never the spelling: EM26, EM27, EM33 and EM34 grade keys; EM24 and
 * EM25 grade names.
 */
import { LETTERS, type PitchedNote, midiOf, pitchedNote } from '@clube/theory';
import { evenly } from '../drawing';
import type { PitchOption } from '../pitch/questions';
import { nameOf, pitchQuestion, placed, spotQuestion } from '../pitch/t7-common';
import { pick, shuffle } from '../random';
import type { Family } from '../v2/rounds';
import type { ScaleItem } from './questions';
import { ALTERED_DEGREES, type ScaleId, otherNames, scaleName, scaleRun, scaleWindow } from './t8-common';
import { type ScaleChoice, extraOf, outsideOf, scaleSequence } from './t8-order';

/**
 * EM24: "Em Ré maior, qual nome completa o grau 3?": the scale with that place empty, and four names:
 * the right one, the same letter with another sign, another spelling of its sound or a letter next to
 * it. The degree is the one the level prepared (to cover each sign of the scale), or any.
 */
export const EM24 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM24',
  game: 'lightning',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const scale = scaleOf(input);
    const run = scaleRun(scale);
    const degree = extraOf(input).degree ?? evenly(state, `EM24:degree:${scale}`, [2, 3, 4, 5, 6, 7]);
    const right = run[degree - 1]!;
    const options = placed<PitchOption>(
      state,
      want,
      { kind: 'name', name: nameOf(right) },
      otherNames(state, right).map((p) => ({ kind: 'name', name: nameOf(p) })),
    );
    return pitchQuestion(
      state,
      'spellDegree',
      { type: 'run', notes: run.map((n, i) => (i === degree - 1 ? null : n)) },
      options,
      want,
      { scale: scaleName(scale), degree: degree === 8 ? 1 : degree, direction: 'up' },
    );
  },
});

/** Every name with no sign, ♯ and ♭ (7 × 3), in the order of the letters: the bank of EM25. */
export const SPELLING_BANK: readonly ScaleItem[] = LETTERS.flatMap((letter) =>
  ([0, 1, -1] as const).map((accidental): ScaleItem => ({ kind: 'name', note: pitchedNote(letter, 4, accidental) })),
);

const bankItem = (p: PitchedNote): ScaleItem =>
  SPELLING_BANK.find(
    (b) => b.kind === 'name' && b.note.note.letter === p.note.letter && b.note.note.accidental === p.note.accidental,
  )!;

/**
 * EM25 (T8.4, T8.5; review C): the names of the scale with their signs, from the tonic given. Of the
 * two of a regular round, one whole (the seven places after the tonic) and one segment (three places
 * after a given name, with a sign among them); `segmentOnly` for review C.
 */
export const EM25 = (scaleOf: ScaleChoice, segmentOnly = false): Family => ({
  id: 'EM25',
  game: 'sequence',
  draw: (input) => {
    const { state } = input;
    const scale = scaleOf(input);
    const run = scaleRun(scale);
    const whole = !segmentOnly && evenly(state, 'EM25:shape', ['whole', 'segment']) === 'whole';
    let from = 0;
    let length = 8;
    if (!whole) {
      length = 4;
      const altered = ALTERED_DEGREES[scale].filter((d) => d > 1);
      // a segment of four whose last three places hold a sign of the scale
      const starts = [0, 1, 2, 3, 4].filter((s) => altered.some((d) => d - 1 > s && d - 1 <= s + 3));
      from = pick(state.random, starts.length > 0 ? starts : [0, 1, 2, 3, 4]);
    }
    const notes = run.slice(from, from + length);
    const given: ScaleItem = { kind: 'name', note: notes[0]! };
    const rights = notes.slice(1).map(bankItem);
    return scaleSequence(
      state,
      {
        ask: 'spellScale',
        scale: scaleName(scale),
        direction: 'up',
        slots: [given, ...rights.map(() => null)],
        bank: SPELLING_BANK,
        reusable: true,
        spelling: true,
      },
      rights,
    );
  },
});

/**
 * EM26 (T8.4, T8.5) and EM33 (T8.6.N2): from a note of the scale, two or three steps of it told
 * (T, ST), up (EM26) or down (EM33); the keys are the answer.
 */
export const scaleSegmentPath = (id: 'EM26' | 'EM33', scaleOf: ScaleChoice): Family => ({
  id,
  game: 'find',
  draw: (input) => {
    const { state } = input;
    const scale = scaleOf(input);
    const direction = id === 'EM26' ? 'up' : 'down';
    const run = scaleRun(scale, direction).map(midiOf);
    const steps = evenly(state, `${id}:steps`, [2, 3]);
    const from = pick(
      state.random,
      Array.from({ length: 8 - steps }, (_, i) => i),
    );
    const keys = run.slice(from, from + steps + 1);
    const view = scaleWindow(state, keys);
    return {
      kind: 'find' as const,
      index: state.index,
      keyboard: { ...view, lit: [keys[0]!] },
      prompt: {
        type: 'path' as const,
        steps: keys.slice(1).map((k, i) => k - keys[i]!),
        scale: scaleName(scale),
      },
      taps: steps,
      targets: keys.slice(1),
    };
  },
});

/**
 * EM28 (T8.4, T8.5): four cards of three names in a row of the scale; one has a name whose sign is
 * changed by a semitone, keeping its letter (Mi for Mi♭): its sound breaks the scale. Never only
 * another spelling of the right sound.
 */
export const EM28 = (scaleOf: ScaleChoice): Family => ({
  id: 'EM28',
  game: 'spot',
  options: 4,
  draw: (input) => {
    const { state, want } = input;
    const scale = scaleOf(input);
    return spotScale(state, want, scale, 'breaksScale', (n) => outsideOf(scale, n, state.random));
  },
});

/** Four cards of three names in a row of a scale; in one, a name replaced by `wrongOf` of it. */
export function spotScale(
  state: Parameters<Family['draw']>[0]['state'],
  want: number,
  scale: ScaleId,
  ask: 'breaksScale' | 'outsideScale',
  wrongOf: (n: PitchedNote) => PitchedNote,
) {
  const run = scaleRun(scale);
  const starts = shuffle(state.random, [0, 1, 2, 3, 4, 5]).slice(0, 4);
  const cards = starts.map((s) => run.slice(s, s + 3));
  const [wrong, ...right] = cards;
  // the sign of the scale changed when the card has one, else any of its names
  const signed = wrong!.map((n, i) => (n.note.accidental !== 0 ? i : -1)).filter((i) => i >= 0);
  const at = pick(
    state.random,
    signed.length > 0 && evenly(state, `${ask}:signed`, [true, false]) ? signed : [0, 1, 2],
  );
  const broken = wrong!.map((n, i) => (i === at ? wrongOf(n) : n));
  const card = (notes: readonly PitchedNote[]): PitchOption => ({
    kind: 'card',
    visual: { type: 'run', notes },
    claim: { type: 'none' },
  });
  const q = spotQuestion(state, ask, want, card(broken), right.map(card));
  return { ...q, scale: scaleName(scale), direction: 'up' as const };
}

/** The scale before this one of the same kind, for the retakes of the N2 levels (Ré: Sol; Si♭: Fá). */
export const PREVIOUS: Readonly<Partial<Record<ScaleId, ScaleId>>> = { D: 'G', Bb: 'F' };
