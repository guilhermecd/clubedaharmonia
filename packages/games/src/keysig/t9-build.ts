/**
 * T9.5 · Construção nas duas claves (sheet `docs/trilha/T9-armaduras-de-clave/FICHA.md`; families
 * AC31–AC36). A key signature is written sign by sign on an empty staff (`keySignature`): nothing
 * tells how many signs nor their order, and the empty one is confirmed with its own button.
 *
 * - AC31/AC33 the key signature of a scale on the treble/bass clef (the five, the empty one too);
 * - AC32/AC34 the same with its first sign given (Ré or Si♭ maior): the given sign never counts, and
 *   leaving the only sign to write out is ✗, never ~;
 * - AC35/AC36 a key signature of one clef written on the other: the same names on the other clef's
 *   places (the places copied are other names, so ✗).
 */
import type { Clef } from '@clube/theory';
import { evenly } from '../drawing';
import { type ScaleId, scaleName } from '../scale/scales';
import type { Family, FamilyDraw } from '../v2/rounds';
import type { KeySignatureQuestion } from './questions';
import { signsOf } from './signatures';
import { T9_KEYS } from './t9-common';
import type { KeyChoice } from './t9-function';

/** The key signature of a question: the one prepared by the level, or each of these in turn. */
const keyFor = (input: FamilyDraw, id: string, keys: readonly ScaleId[]): ScaleId =>
  (input.extra as { key?: ScaleId } | undefined)?.key ?? evenly(input.state, `${id}:key`, keys);

/** AC31 (treble) and AC33 (bass): "Escreva a armadura de Ré maior na clave de sol". */
export const buildKey = (id: 'AC31' | 'AC33', keyOf?: KeyChoice): Family => ({
  id,
  game: 'place',
  draw: (input): KeySignatureQuestion => {
    const clef: Clef = id === 'AC31' ? 'treble' : 'bass';
    const key = keyOf?.(input) ?? keyFor(input, id, T9_KEYS);
    return {
      kind: 'keySignature',
      index: input.state.index,
      ask: 'build',
      clef,
      scale: scaleName(key),
      answer: signsOf(key, clef),
    };
  },
});

/** AC32 (treble) and AC34 (bass): "Complete a armadura de Si♭ maior": its first sign written. */
export const completeKey = (id: 'AC32' | 'AC34'): Family => ({
  id,
  game: 'place',
  draw: (input): KeySignatureQuestion => {
    const clef: Clef = id === 'AC32' ? 'treble' : 'bass';
    const key = keyFor(input, id, ['D', 'Bb']);
    const answer = signsOf(key, clef);
    return {
      kind: 'keySignature',
      index: input.state.index,
      ask: 'complete',
      clef,
      scale: scaleName(key),
      given: answer.slice(0, 1),
      answer,
    };
  },
});

/**
 * AC35 (treble to bass) and AC36 (bass to treble): "Escreva esta armadura na clave de fá": a key
 * signature with signs (Sol, Ré, Fá, Si♭) on one clef, the other one empty.
 */
export const convertKey = (id: 'AC35' | 'AC36'): Family => ({
  id,
  game: 'place',
  draw: (input): KeySignatureQuestion => {
    const from: Clef = id === 'AC35' ? 'treble' : 'bass';
    const to: Clef = id === 'AC35' ? 'bass' : 'treble';
    const key = keyFor(input, id, ['G', 'D', 'F', 'Bb']);
    return {
      kind: 'keySignature',
      index: input.state.index,
      ask: 'convert',
      clef: to,
      source: { clef: from, signs: signsOf(key, from) },
      answer: signsOf(key, to),
    };
  },
});
