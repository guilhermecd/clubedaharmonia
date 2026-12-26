/**
 * T7 · Tom e semitom: what its questions show and ask (sheet
 * `docs/trilha/T7-tom-e-semitom/FICHA.md`). The music (distances, signs, enharmonic spellings, the
 * state of a bar) is in `@clube/theory` (`accidentals.ts`); here only the shapes the API draws and
 * the app draws again.
 *
 * - `pitch` (Relâmpago and Ache o erro of T7): keys, names, isolated staff cards, written bars or a
 *   path, and 2 or 4 options; one right answer, nothing partial;
 * - `notePairs` (Pares): three names linked to the three of the same pitch;
 * - `pathSequence` (Monte a sequência): the arrivals of a path put in order from a bank of names;
 * - Ache no instrumento, Caminho das notas (`pitch_path`) and Ponha na pauta with signs are the
 *   `find` and `place` of earlier stages (`keyboard/questions.ts`); Ouça e responda is `listen`.
 */
import { type PitchedNote, type PrintedSign, type WrittenNote, pathStepsRight } from '@clube/theory';
import type { KeyboardView } from '../keyboard/questions';
import type { MeterScore } from '../rhythm/meter-questions';

/**
 * Two notes shown as names, in the order they are read: the second is in the next written octave
 * when its octave is higher (Si–Dó, "o Dó seguinte"). Octaves are never shown as numbers.
 */
export type PitchPair = readonly PitchedNote[];

/**
 * The two notes of a pair. A pair always has two (the drawing makes it so and the stored copy is
 * read with exactly two); it is an array, not a tuple, because the contract goes through Swagger,
 * which has no tuples.
 */
export function pairNotes(pair: PitchPair): readonly [PitchedNote, PitchedNote] {
  const [first, second] = pair;
  if (!first || !second || pair.length !== 2) throw new Error('a pair has two notes');
  return [first, second];
}

/** A name of T7: the letter and the sign shown after it ("Lá♭"; `natural`: "Lá♮", Lá bequadro). */
export interface NoteName {
  readonly letter: PitchedNote['note']['letter'];
  readonly sign: PrintedSign;
}

/** What a `pitch` question shows above the options. */
export type PitchVisual =
  /** A keyboard with keys lit (two for a distance, one for a name); `names` the names of the two, when told. */
  | { readonly type: 'keys'; readonly keyboard: KeyboardView; readonly names?: PitchPair }
  /** Two names only, no keyboard ("De Lá até Si"). */
  | { readonly type: 'names'; readonly pair: PitchPair }
  /** One or two isolated notes, each on its own small staff (no time signature, no bar: not a melody). */
  | { readonly type: 'staff'; readonly clef: 'treble' | 'bass'; readonly notes: readonly WrittenNote[] }
  /** Complete bars (T7.6): the signs as printed, the note asked about outlined (`score.marked`). */
  | { readonly type: 'measure'; readonly score: MeterScore }
  /**
   * A path of T7.10: the start, the steps (semitones, + going up) and the names of the arrivals; a
   * `null` is the name asked for.
   */
  | {
      readonly type: 'path';
      readonly start: PitchedNote;
      readonly steps: readonly number[];
      readonly names: readonly (PitchedNote | null)[];
    };
export type PitchVisualType = PitchVisual['type'];

/** Words that answer a question of T7, each with its own text. */
export const PITCH_WORDS = [
  'semitone',
  'tone',
  'same', // "Mesma altura"
  'more', // "Mais de um tom"
  'sharp',
  'flat',
  'natural',
  'noSign', // "Sem sinal"
  'raises', // "Sobe um semitom"
  'lowers', // "Desce um semitom"
  'lower', // "Mais grave"
  'higher', // "Mais agudo"
  'up', // "Sobe"
  'down', // "Desce"
  'chromatic',
  'diatonic',
] as const;
export type PitchWord = (typeof PITCH_WORDS)[number];

/** What an Ache o erro card says about what it shows: a name, a word (a size, a kind of semitone), or nothing. */
export type PitchClaim =
  | { readonly type: 'name'; readonly name: NoteName }
  | { readonly type: 'word'; readonly value: PitchWord }
  | { readonly type: 'none' };

/** An option of a `pitch` question. */
export type PitchOption =
  | { readonly kind: 'word'; readonly value: PitchWord }
  /** A name; `register` says "logo acima" or "logo abaixo" (Si♯ is the Dó right above the Si). */
  | { readonly kind: 'name'; readonly name: NoteName; readonly register?: 'above' | 'below' }
  /**
   * A keyboard card with keys lit; `names` the names of the two keys, when told (M3); `from` the
   * lit key a way starts on, drawn as an arrow to the other lit key (T6: "setas de percurso").
   */
  | { readonly kind: 'keys'; readonly keyboard: KeyboardView; readonly names?: PitchPair; readonly from?: number }
  /** A card with two names. */
  | { readonly kind: 'pair'; readonly pair: PitchPair }
  /** An Ache o erro card: what it shows and what it says about it. */
  | { readonly kind: 'card'; readonly visual: PitchVisual; readonly claim: PitchClaim };
export type PitchOptionKind = PitchOption['kind'];

/** What a `pitch` question asks; each has its own text (the families in brackets). */
export const PITCH_ASKS = [
  'largerKeys', // [D3] "Qual par de teclas está mais distante?"
  'smallerKeys', // [D3] "Qual par de teclas está mais perto?"
  'distance', // [T1, T3, T5, M1] "Tom ou semitom?"
  'whichPairTone', // [T2, M3, M6] "Qual par tem um tom?"
  'whichPairSemitone', // [T2, M3, M6] "Qual par tem um semitom?"
  'whichPairSame', // [M6] "Qual par tem a mesma altura?"
  'whichPairMore', // [M6] "Qual par tem mais de um tom?"
  'whichMoveTone', // [T6] "Partindo da tecla acesa, qual caminho tem um tom?"
  'whichMoveSemitone', // [T6] "... um semitom?"
  'signRaises', // [A1] "Qual sinal deixa o Ré um semitom mais agudo?" (`note`)
  'signLowers', // [A1] "... mais grave?"
  'whatSignDoes', // [A1] "O que o sustenido faz com o Ré?" (`note`, `sign`)
  'soundsVsNatural', // [A3] "O Fá♯ soa mais grave ou mais agudo que o Fá natural?" (`note`)
  'cancelSign', // [A4] "No mesmo compasso, depois do Si♭: qual sinal cancela o bemol?" (`note`)
  'cancelMove', // [A6] "De Fá♯ para Fá♮, o som sobe ou desce?" (`note`)
  'nameWithFlat', // [E1] "Qual é o nome desta tecla com bemol?"
  'nameWithSharp', // [E1] "... com sustenido?"
  'sameSoundAs', // [E4] "Qual tem o mesmo som de Mi♯?" (`note`)
  'writtenNote', // [P1] "Que nota está escrita?"
  'soundsHere', // [K1, K4, K7] "Que nota soa aqui?"
  'distanceClass', // [M4] "Qual é a distância entre as alturas?"
  'semitoneKind', // [C1] "Este semitom é cromático ou diatônico?"
  'whichChromatic', // [C2] "Qual destes semitons é cromático?"
  'whichDiatonic', // [C2] "... diatônico?"
  'missingNote', // [Q3] "Qual nota falta no caminho?"
  'wrongName', // [P3] "Qual cartão está com o nome escrito errado?"
  'wrongSounding', // [K2, K5, K8] "Em qual cartão o nome não é a nota que soa?"
  'wrongClass', // [M5, C3] "Qual cartão está classificado errado?"
  'wrongPath', // [Q6] "Qual caminho tem um passo errado?"
] as const;
export type PitchAsk = (typeof PITCH_ASKS)[number];

/**
 * Relâmpago (and Ache o erro) of T7: what is asked, what is shown, the options and the right one.
 * `note` and `sign` fill the text ("O Fá♯ soa...", "O que o sustenido faz com o Ré?").
 */
export interface PitchQuestion {
  readonly kind: 'pitch';
  readonly index: number;
  readonly ask: PitchAsk;
  readonly visual?: PitchVisual;
  readonly options: readonly PitchOption[];
  readonly correctIndex: number;
  readonly note?: PitchedNote;
  readonly sign?: PrintedSign;
  /** Ache o erro: four cards, one wrong; the game shown is Ache o erro. */
  readonly spot?: boolean;
}

/**
 * Pares of T7 (E2, E5): three names on the left linked to the three on the right with the same
 * pitch (Dó♯ ↔ Ré♭; Mi♯ ↔ Fá). Names only, no octave on screen: the pitches are kept for the
 * sound after the answer. ✓ 3 links, ~ 1, ✗ 0 (2 cannot be in a bijection of three).
 */
export interface NotePairsQuestion {
  readonly kind: 'notePairs';
  readonly index: number;
  readonly left: readonly PitchedNote[];
  readonly right: readonly PitchedNote[];
  /** For each name on the left, the position of its partner on the right. Secret until the answer. */
  readonly matches: readonly number[];
}

/**
 * Monte a sequência of T7.10 (Q2, Q5): from a fixed start, the arrival of each step (a tone or a
 * semitone, up or down) put in its place from a bank of names, one name per pitch and one more that
 * does not fit; no pitch twice. Each card goes to one place. ✓ every place, ~ at least half of them
 * (rounded up), ✗ the rest.
 */
export interface PathSequenceQuestion {
  readonly kind: 'pathSequence';
  readonly index: number;
  readonly start: PitchedNote;
  /** Semitones of each step, + going up: [2, 1] is "T↑ · ST↑". */
  readonly steps: readonly number[];
  readonly cards: readonly PitchedNote[];
  /** The card of each place, in order. Secret until the answer. */
  readonly answer: readonly number[];
}

/** Places of a Monte a sequência of T7 right in their place. */
export const pathSequenceRight = (question: PathSequenceQuestion, order: readonly number[]): number =>
  question.answer.filter((card, i) => order[i] === card).length;

/** ✓ every place, ~ at least half of them (rounded up), ✗ the rest (T7.10, Q2 and Q5). */
export function gradePathSequence(question: PathSequenceQuestion, order: readonly number[]) {
  const right = pathSequenceRight(question, order);
  const places = question.answer.length;
  return right === places ? 'correct' : right >= Math.ceil(places / 2) ? 'partial' : 'wrong';
}

/** Steps of a Caminho das notas right, each measured from the key chosen before (lit key first). */
export const pathStepsRightOf = (
  question: { readonly keyboard: KeyboardView; readonly prompt: { readonly type: string } },
  keys: readonly number[],
): number =>
  question.prompt.type === 'path' && 'steps' in question.prompt
    ? pathStepsRight(question.keyboard.lit[0]!, question.prompt.steps as readonly number[], keys).filter(Boolean).length
    : 0;

/**
 * Caminho das notas (`pitch_path`): ✓ the whole path; ~ at least half of the steps right (rounded up),
 * each measured from the key chosen before; ✗ the rest.
 */
export function gradePitchPath(start: number, steps: readonly number[], keys: readonly number[]) {
  const right = pathStepsRight(start, steps, keys).filter(Boolean).length;
  return right === steps.length ? 'correct' : right >= Math.ceil(steps.length / 2) ? 'partial' : 'wrong';
}
