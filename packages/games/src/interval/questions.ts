/**
 * T10 · Intervalos: the kind of question T10 adds (sheet `docs/trilha/T10-intervalos/FICHA.md`).
 * The music (number, distance, quality, inversion) is in `@clube/theory` (`written-interval.ts`);
 * here only the shapes the API draws and the app draws again.
 *
 * - `noteInterval` (Relâmpago, or Ache o erro with `spot`): two written notes, a class, a number or a
 *   distance, and 2 to 4 options; one right answer, nothing partial.
 *   Not named `interval`: that was a kind of version 1.0, still in stored rounds.
 * - The other games of T10 are the kinds of earlier stages with new prompts: `find` (a distance, a
 *   class, a heard arrival), `place` (a class or a number from a fixed note), `scaleSequence`
 *   (counting the names), `keyPairs` (classes, distances and inversions) and `listen`.
 *
 * Octaves are never shown as numbers: the screen says "subindo", "na mesma oitava" or draws the
 * staff. A pair shown by its names alone starts always in octave 4, so two questions that look the
 * same to the student are the same question.
 */
import type { Clef, IntervalClass, PitchedNote, ScaleMode } from '@clube/theory';
import type { KeyboardView } from '../keyboard/questions';
import type { NoteName, PitchPair } from '../pitch/questions';
import type { MeterScore } from '../rhythm/meter-questions';

/** What a `noteInterval` question shows above the options (or a card of Ache o erro shows). */
export type IntervalVisual =
  /** Two names in the order they are played ("Dó ↑ Mi♭"). */
  | { readonly type: 'names'; readonly pair: PitchPair }
  /**
   * Two whole notes on one staff, no time signature and no bar: one after the other, or in the same
   * instant (`together`). Each sign is the note's own.
   */
  | { readonly type: 'staff'; readonly clef: Clef; readonly pair: PitchPair; readonly together?: boolean }
  /** Two pairs by their names, to compare; both start on the same note. */
  | { readonly type: 'pairs'; readonly pairs: readonly PitchPair[] }
  /** Two keys of a keyboard, where it starts and where it arrives (the same key: a repeated note). */
  | { readonly type: 'keys'; readonly keyboard: KeyboardView; readonly from: number; readonly to: number }
  /**
   * The eight names of a major scale from tonic to tonic, going up, and the places (from 0) where the
   * interval asked about starts and arrives.
   */
  | {
      readonly type: 'scale';
      readonly tonic: NoteName;
      /** T11: without it, major. */
      readonly mode?: ScaleMode;
      readonly notes: readonly PitchedNote[];
      readonly from: number;
      readonly to: number;
    }
  /** Whole bars under a key signature; the two notes asked about are outlined together (`pair`). */
  | { readonly type: 'measure'; readonly score: MeterScore }
  /** A class alone ("7ª menor"), to invert. */
  | { readonly type: 'class'; readonly interval: IntervalClass }
  /** A number alone ("uma 6ª"), to invert. */
  | { readonly type: 'number'; readonly value: number }
  /** A distance alone ("7 semitons"), to say in tones. */
  | { readonly type: 'semitones'; readonly value: number }
  /** A class to play from a note, up or down ("de Sol, 5ª diminuta abaixo"). */
  | {
      readonly type: 'order';
      readonly from: PitchedNote;
      readonly interval: IntervalClass;
      readonly direction: 'up' | 'down';
    }
  /** A pair and its arrival moved one semitone (1 or -1) without changing its name. */
  | { readonly type: 'change'; readonly pair: PitchPair; readonly semitones: number }
  /** A pair whose arrival keeps its sound and takes another name, to make `interval`. */
  | { readonly type: 'respell'; readonly pair: PitchPair; readonly interval: IntervalClass };

/** The answers in words; each has its own text. */
export const INTERVAL_WORDS = [
  'melodic', // "Melódico"
  'harmonic', // "Harmônico"
  'rises', // "Sobe"
  'falls', // "Desce"
  'stays', // "Fica na mesma altura"
  'ascending', // "Ascendente"
  'descending', // "Descendente"
  'noDirection', // "Simultâneo, sem direção"
  'sameNumber', // "Mesmo número"
  'otherNumber', // "Números diferentes"
  'sameDistance', // "Mesma distância"
  'otherDistance', // "Distâncias diferentes"
  'sameSound', // "Mesmo som"
  'otherSound', // "Sons diferentes"
] as const;
export type IntervalWord = (typeof INTERVAL_WORDS)[number];

/** What a card of Ache o erro says about what it shows. */
export type IntervalClaim =
  /** "é uma 5ª" */
  | { readonly type: 'number'; readonly value: number }
  /** "= 3ª menor"; in IN32 the wrong one names a family that does not exist ("2ª justa"). */
  | { readonly type: 'class'; readonly interval: IntervalClass }
  /** "pedido: 3ª menor": the pair is what someone wrote for the request. */
  | { readonly type: 'asked'; readonly interval: IntervalClass }
  /** "5ª justa, invertida, vira 4ª justa" */
  | { readonly type: 'inversion'; readonly from: IntervalClass; readonly to: IntervalClass }
  /**
   * What a heard distance allows to say of the spelling: "6 semitons ouvidos provam 4ª aumentada"
   * (`proves`, never true) or "podem ser".
   */
  | {
      readonly type: 'heard';
      readonly semitones: number;
      readonly interval: IntervalClass;
      readonly proves: boolean;
    };

/** An option of a `noteInterval` question. */
export type IntervalOption =
  | { readonly kind: 'word'; readonly value: IntervalWord }
  /** "3ª" */
  | { readonly kind: 'number'; readonly value: number }
  /** "5 semitons" */
  | { readonly kind: 'semitones'; readonly value: number }
  /** The same distance in tones: 7 is "3 tons e 1 semitom". */
  | { readonly kind: 'tones'; readonly value: number }
  /** "3ª, 3 semitons" */
  | { readonly kind: 'size'; readonly number: number; readonly semitones: number }
  /** "3ª menor"; T11 (EMN20) with its distance: "2ª aumentada, 3 semitons" */
  | { readonly kind: 'class'; readonly interval: IntervalClass; readonly semitones?: number }
  /** "4ª que não é justa" */
  | { readonly kind: 'notPerfect'; readonly number: number }
  /** "6 semitons abaixo" */
  | { readonly kind: 'way'; readonly semitones: number; readonly direction: 'up' | 'down' }
  | { readonly kind: 'name'; readonly name: NoteName }
  /** Two notes: by their names, or on a small staff (`clef`) when the register is the question. */
  | { readonly kind: 'pair'; readonly pair: PitchPair; readonly clef?: Clef }
  /** A card of Ache o erro; without a visual, the claim says everything. */
  | { readonly kind: 'card'; readonly visual?: IntervalVisual; readonly claim: IntervalClaim };
export type IntervalOptionKind = IntervalOption['kind'];

/** What a `noteInterval` question asks; each has its own text (the families in brackets). */
export const INTERVAL_ASKS = [
  'presentation', // [IN02] "Este intervalo é melódico ou harmônico?"
  'movement', // [IN05] "Da primeira para a segunda nota, o que acontece?"
  'timeDirection', // [IN06] "Qual é a direção deste intervalo?"
  'number', // [IN07, IN10] "Qual é o número deste intervalo?"
  'whichNumber', // [IN09] "Qual par forma uma 4ª?" (`number`)
  'wrongNumber', // [IN11] "Em qual cartão a contagem está errada?"
  'semitones', // [IN13] "Quantos semitons há da partida até a chegada?"
  'inTones', // [IN15] "7 semitons são…"
  'compareNumber', // [IN16] "Os dois pares têm o mesmo número?"
  'compareDistance', // [IN17] "... a mesma distância?"
  'numberAndDistance', // [IN18] "Qual é o número e a distância?"
  'class', // [IN19, IN25, IN28, IN31, IN34, IN37, IN40] "Qual é este intervalo?"
  'whichClass', // [IN20, IN26] "Qual par é uma 4ª justa?" (`interval`)
  'perfectOrNot', // [IN23] "Este intervalo é justo?"
  'wrongClass', // [IN27, IN42] "Qual cartão está classificado errado?"
  'wrongFamily', // [IN32] "Qual cartão usa um nome que não existe?"
  'fromTonic', // [IN29, IN74] "Da tônica até o grau 7, qual intervalo?" (`degree`)
  'changedClass', // [IN36] "Que intervalo vira?"
  'compareSound', // [IN38] "No teclado, as duas chegadas soam iguais?"
  'wrongInference', // [IN39] "Qual cartão afirma algo que não dá para saber?"
  'distanceToPlay', // [IN45] "Quantos semitons, e para que lado?"
  'wrongSpelling', // [IN48] "Em qual cartão a escrita não atende ao pedido?"
  'respell', // [IN50] "Que nome a chegada recebe?"
  'wrongCorrection', // [IN51] "Qual correção não resolve o pedido?"
  'whichInversion', // [IN52] "Qual é a inversão deste intervalo?"
  'invertedNumber', // [IN53] "Uma 6ª invertida vira…"
  'invertedClass', // [IN55] "Uma 7ª menor invertida vira…"
  'wrongInversion', // [IN57] "Qual cartão inverte errado?"
  'inScale', // [IN73] "Entre as notas marcadas da escala, qual intervalo?"
  'inContext', // [IN76, IN77] "Entre as notas marcadas, qual intervalo?"
  'wrongAnalysis', // [IN78] "Qual análise está errada?"
  // T11
  'classAndDistance', // [EMN20] "Do grau 6 ao 7, qual intervalo e qual distância?" (`degree`, `toDegree`)
] as const;
export type IntervalAsk = (typeof INTERVAL_ASKS)[number];

/** Relâmpago and Ache o erro of T10. */
export interface IntervalQuestion {
  readonly kind: 'noteInterval';
  readonly index: number;
  readonly ask: IntervalAsk;
  readonly visual?: IntervalVisual;
  readonly options: readonly IntervalOption[];
  readonly correctIndex: number;
  /** The number asked for (IN09). */
  readonly number?: number;
  /** The class asked for (IN20, IN26). */
  readonly interval?: IntervalClass;
  /** The degree of the scale the tonic goes to (IN29, IN74). */
  readonly degree?: number;
  /** T11 (EMN20): the degree the interval goes to. */
  readonly toDegree?: number;
  /** Ache o erro: four cards, one wrong. */
  readonly spot?: boolean;
}

/** The key of a class: "3:minor". */
export const classKey = (c: IntervalClass): string => `${c.number}:${c.quality}`;

/** The key of an option, to compare two of the same question. */
export function intervalOptionKey(option: IntervalOption): string {
  switch (option.kind) {
    case 'word':
    case 'number':
    case 'semitones':
    case 'tones':
      return `${option.kind}:${option.value}`;
    case 'size':
      return `size:${option.number}:${option.semitones}`;
    case 'class':
      return `class:${classKey(option.interval)}${option.semitones === undefined ? '' : `:${option.semitones}`}`;
    case 'notPerfect':
      return `notPerfect:${option.number}`;
    case 'way':
      return `way:${option.semitones}:${option.direction}`;
    case 'name':
      return `name:${option.name.letter}:${option.name.sign}`;
    case 'pair':
    case 'card':
      return JSON.stringify(option);
  }
}
