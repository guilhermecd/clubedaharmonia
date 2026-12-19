/**
 * Ouça e responda: the question hears one to three sounds and picks an answer. A sound is a
 * list of notes or noises with their time, length and force, so the app plays the same thing
 * the API drew. The answer is an option index, graded like Relâmpago.
 */
import { type Clef, type Letter, type PitchedNote, toScientificPitch } from '@clube/theory';
import type { KeyboardView } from '../keyboard/questions';

/** Pitched instruments the app has samples of. */
export const INSTRUMENTS = ['piano', 'flute', 'guitar', 'violin', 'voice', 'xylophone'] as const;
export type Instrument = (typeof INSTRUMENTS)[number];

/** Sounds without a note to sing (VCSL, CC0). */
export const NOISES = ['claps', 'guiro', 'shaker', 'ocean', 'ratchet', 'snare', 'bassdrum'] as const;
export type Noise = (typeof NOISES)[number];

/** One note or noise inside a sound. */
export interface SoundEvent {
  /** Seconds from the start of the sound. */
  readonly at: number;
  /** Seconds it lasts. */
  readonly duration: number;
  /** Force from 0 to 1 (only the volume: the samples have one layer). */
  readonly gain: number;
  /** A pitched note ("G4", "F#3") on an instrument... */
  readonly pitch?: string;
  readonly instrument?: Instrument;
  /** ...or a noise. */
  readonly noise?: Noise;
}

/** What one "Som" button plays. */
export interface Sound {
  readonly events: readonly SoundEvent[];
}

/** What the question asks, one text each. */
export type ListenPrompt =
  | 'singable' // T1.1 "Dá para cantar este som?"
  | 'whichNoise' // two sounds: "Qual dos dois é barulho?"
  | 'whichMusical' // two sounds: "Qual dos dois dá para cantar?"
  | 'onlyNoise' // three sounds: "Qual é o único barulho?"
  | 'lower' // T1.2 "Qual som é mais grave?"
  | 'higher' // "Qual som é mais agudo?"
  | 'secondPitch' // "O segundo é mais grave ou mais agudo que o primeiro?"
  | 'lowest' // T1.2 level 5, three sounds
  | 'middleOne' // "Qual é o do meio?"
  | 'highest'
  | 'region' // T1.2 level 6 "É grave, médio ou agudo?"
  | 'whichMiddle' // three sounds, one of each region: "Qual é o médio?"
  | 'direction' // T1.3 "O som subiu ou desceu?"
  | 'contour' // "Qual desenho mostra o caminho do som?"
  | 'path' // T1.3 level 4 "Que caminho o som fez?"
  | 'shorter' // T1.4
  | 'longer'
  | 'secondLength' // "O segundo dura menos ou mais que o primeiro?"
  | 'shortest' // T1.4 level 4, three sounds
  | 'longest'
  | 'louder' // T1.5
  | 'softer'
  | 'secondForce' // "O segundo é mais forte ou mais fraco que o primeiro?"
  | 'dynamicsChange' // T1.5 level 3 "Ficou mais forte ou mais fraco?"
  | 'whichGrew' // two sounds: "Qual foi ficando mais forte?"
  | 'whichFaded' // "Qual foi ficando mais fraco?"
  | 'instrument' // T1.6
  | 'whichInstrument' // two sounds: "Qual dos dois é o violão?" (`instrument`)
  | 'sameInstrument' // "Os dois sons são do mesmo instrumento?"
  | 'whatChanged' // T1.7
  | 'melodyDirection' // T2.7 "A melodia subiu ou desceu?"
  | 'whichMelody' // T2.7 level 3 "Qual foi a melodia?"
  | 'staffMelody' // T3.7 "Qual pauta mostra esta melodia?"
  | 'staffNote' // T3.7 level 2, after the Dó central
  | 'clefMelody' // T4.8 AP: "Qual pauta mostra esta melodia?", staves on either clef
  | 'soundOfStaff' // T4.8 PA: "Qual som é a melodia desta pauta?"
  | 'secondToWritten' // T4.8 AR: the written note sounds, then a hidden one
  | 'lastNote' // T3 v2.0 AF: the first note written, the melody heard: "Qual é a última nota?"
  | 'nextNote' // T3 v2.0 AR: "Qual pauta mostra as duas notas que você ouviu?"
  | 'whichNames' // T2 v2.0 A1: "Começa no Ré. Qual sequência você ouviu?"
  | 'lastName' // T2 v2.0 A2: "Começa no Fá. Qual foi a última nota?"
  | 'missingName' // T2 v2.0 A3: "Começa no Mi. Ouça e escolha o nome que falta."
  | 'lastKey'; // T2 v2.0 A5: "Ouça a melodia. Qual tecla é a última?"

/** Text answers, each with its own words on the screen. */
export const TEXT_ANSWERS = [
  // "Dá" and "Não dá" (T1.1)
  'yes',
  'no',
  // "Sim" and "Não" (T1.6)
  'isSame',
  'isOther',
  'sound1',
  'sound2',
  'sound3',
  'low',
  'middle',
  'high',
  'secondLower',
  'secondHigher',
  // T4.8 AR: "Igual", between "Mais grave" and "Mais agudo"
  'equal',
  'up',
  'down',
  'same',
  'upDown',
  'downUp',
  'lastsLess',
  'lastsMore',
  'louder',
  'softer',
  'pitch',
  'duration',
  'dynamics',
  'timbre',
] as const;
export type TextAnswer = (typeof TEXT_ANSWERS)[number];

/** The way a sound goes, as arrows on the buttons. */
export type ArrowWay = 'up' | 'down' | 'same' | 'upDown' | 'downUp';

/** An answer option: words, arrows, an instrument (figure and name), a line drawing, note names, or a staff. */
export type ListenOption =
  | { readonly kind: 'text'; readonly value: TextAnswer }
  | { readonly kind: 'arrow'; readonly value: ArrowWay }
  | { readonly kind: 'instrument'; readonly value: Instrument }
  /** Heights of the notes, from 0 (lowest): [0, 2, 1] goes up and comes down. */
  | { readonly kind: 'contour'; readonly value: readonly number[] }
  | { readonly kind: 'names'; readonly value: readonly Letter[] }
  /** A small staff with 1 to 4 notes, on the treble clef unless `clefSign` says (T4.8). */
  | { readonly kind: 'staff'; readonly value: readonly PitchedNote[]; readonly clefSign?: Clef }
  /** T2 v2.0 (A5): a key of the question's keyboard (MIDI number), numbered under it from the left. */
  | { readonly kind: 'key'; readonly value: number };

/** Ouça e responda. */
export interface ListenQuestion {
  readonly kind: 'listen';
  readonly index: number;
  readonly prompt: ListenPrompt;
  /** One to three sounds; one sound is a single "Ouvir" button. */
  readonly sounds: readonly Sound[];
  readonly options: readonly ListenOption[];
  readonly correctIndex: number;
  /** T1.6 `whichInstrument`: the instrument asked for. */
  readonly instrument?: Instrument;
  /** T2.7 level 3: the first note, given by name ("Começa no Dó"). */
  readonly startLetter?: Letter;
  /**
   * T2.7: the melody as white keys (MIDI numbers), to light them on the keyboard after a wrong
   * answer. It only tells what the sound already tells.
   */
  readonly melodyKeys?: readonly number[];
  /**
   * T4.8: the staff of the question. PA: the melody to find among the sounds, never played before
   * the answer. AR: the written note, then the one heard after it, hidden until the answer.
   */
  readonly written?: readonly PitchedNote[];
  /** Clef of `written`. */
  readonly clefSign?: Clef;
  /** Notes of `written` shown before the answer (AR: 1, the reference); all when absent. */
  readonly shown?: number;
  /**
   * T3 v2.0: the answers wait until the sound has played once to its end, so a sound that did
   * not play never becomes a mistake of the student.
   */
  readonly mustHear?: boolean;
  /** T3 v2.0: after any answer, right or wrong, the melody plays again with its notes lit. */
  readonly replayAfterAnswer?: boolean;
  /**
   * T2 v2.0 (A3): the names of the melody with the hidden one as null ("Mi, Fá, ___, Fá"). Every
   * option fills it into a melody of neighbours or repeated notes.
   */
  readonly gapNames?: readonly (Letter | null)[];
  /**
   * T2 v2.0 (A5): the keyboard of the question, the first note's key lit; the options are keys of
   * it, chosen in silence and sent with "Pronto". After the answer, the melody's keys
   * (`melodyKeys`) light on it.
   */
  readonly keyboard?: KeyboardView;
}

/** Key of an option, to compare options and keep answers from repeating. */
export function optionKey(option: ListenOption): string {
  if (option.kind === 'staff') {
    return `staff:${option.clefSign ?? 'treble'}:${option.value.map(toScientificPitch).join(',')}`;
  }
  return `${option.kind}:${Array.isArray(option.value) ? option.value.join(',') : String(option.value)}`;
}
