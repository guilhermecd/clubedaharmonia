/**
 * Ouça e responda: the question hears one to three sounds and picks an answer. A sound is a
 * list of notes or noises with their time, length and force, so the app plays the same thing
 * the API drew. The answer is an option index, graded like Relâmpago.
 */
import { type Letter, type PitchedNote, toScientificPitch } from '@clube/theory';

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
  | 'higher' // T1.2 "Qual som é mais agudo?"
  | 'lower' // T1.2 "Qual som é mais grave?"
  | 'highest' // T1.2 level 5
  | 'region' // T1.2 level 6 "É grave, médio ou agudo?"
  | 'direction' // T1.3 "O som subiu ou desceu?"
  | 'contour' // T1.3 level 4 "Qual desenho mostra o caminho do som?"
  | 'longer' // T1.4
  | 'longest' // T1.4 level 4
  | 'louder' // T1.5
  | 'dynamicsChange' // T1.5 level 3 "Ficou mais forte ou mais fraco?"
  | 'instrument' // T1.6
  | 'whatChanged' // T1.7
  | 'melodyDirection' // T2.7 "A melodia subiu ou desceu?"
  | 'whichMelody' // T2.7 level 3 "Qual foi a melodia?"
  | 'staffMelody' // T3.7 "Qual pauta mostra esta melodia?"
  | 'staffNote'; // T3.7 level 2, after the Dó central

/** Text answers, each with its own words on the screen. */
export const TEXT_ANSWERS = [
  'yes',
  'no',
  'sound1',
  'sound2',
  'sound3',
  'low',
  'middle',
  'high',
  'up',
  'down',
  'same',
  'upDown',
  'downUp',
  'louder',
  'softer',
  'pitch',
  'duration',
  'dynamics',
  'timbre',
] as const;
export type TextAnswer = (typeof TEXT_ANSWERS)[number];

/** An answer option: words, an instrument (figure and name), a line drawing, note names, or a staff. */
export type ListenOption =
  | { readonly kind: 'text'; readonly value: TextAnswer }
  | { readonly kind: 'instrument'; readonly value: Instrument }
  /** Heights of the notes, from 0 (lowest): [0, 2, 1] goes up and comes down. */
  | { readonly kind: 'contour'; readonly value: readonly number[] }
  | { readonly kind: 'names'; readonly value: readonly Letter[] }
  /** A small treble staff with 1 to 4 notes. */
  | { readonly kind: 'staff'; readonly value: readonly PitchedNote[] };

/** Ouça e responda. */
export interface ListenQuestion {
  readonly kind: 'listen';
  readonly index: number;
  readonly prompt: ListenPrompt;
  /** One to three sounds; one sound is a single "Ouvir" button. */
  readonly sounds: readonly Sound[];
  readonly options: readonly ListenOption[];
  readonly correctIndex: number;
  /** T2.7 level 3: the first note, given by name ("Começa no Dó"). */
  readonly startLetter?: Letter;
  /**
   * T2.7: the melody as white keys (MIDI numbers), to light them on the keyboard after a wrong
   * answer. It only tells what the sound already tells.
   */
  readonly melodyKeys?: readonly number[];
}

/** Key of an option, to compare options and keep answers from repeating. */
export function optionKey(option: ListenOption): string {
  if (option.kind === 'staff') return `staff:${option.value.map(toScientificPitch).join(',')}`;
  return `${option.kind}:${Array.isArray(option.value) ? option.value.join(',') : String(option.value)}`;
}
