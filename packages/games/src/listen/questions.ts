/**
 * Ouça e responda: the question hears one to three sounds and picks an answer. A sound is a
 * list of notes or noises with their time, length and force, so the app plays the same thing
 * the API drew. The answer is an option index, graded like Relâmpago.
 */
import {
  type Clef,
  type Figure,
  type Letter,
  type PitchedNote,
  type RhythmGroup,
  type TimeSignature,
  meterSignature,
  rhythmSignature,
  toScientificPitch,
} from '@clube/theory';
import type { KeyboardView } from '../keyboard/questions';
import type { MeterScore, PulseDiagram } from '../rhythm/meter-questions';
import type { KeyStaff } from '../keysig/questions';
import type { NoteName } from '../pitch/questions';
import { type ChordSymbol, chordSymbolKey, type HeardChord } from '../chord/questions';

/** Pitched instruments the app has samples of. */
export const INSTRUMENTS = ['piano', 'flute', 'guitar', 'violin', 'voice', 'xylophone'] as const;
export type Instrument = (typeof INSTRUMENTS)[number];

/** Sounds without a note to sing (VCSL, CC0). */
export const NOISES = ['claps', 'guiro', 'shaker', 'ocean', 'ratchet', 'snare', 'bassdrum'] as const;
export type Noise = (typeof NOISES)[number];

/**
 * T1 v2.0: sounds the app makes itself (no sample): a tone of one of these waves, or a noise
 * without a note (white, pink or brown: three colours of noise). Frequency (`pitch`), duration, level and envelope are set apart, each by its own
 * field, so a question changes only the one it asks about.
 */
export const SYNTH_WAVES = ['sine', 'triangle', 'square', 'sawtooth', 'noise', 'pinkNoise', 'brownNoise'] as const;
export type SynthWave = (typeof SYNTH_WAVES)[number];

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
  /** T1 v2.0: ...or a sound the app makes (a tone at `pitch`, or a noise without a note). */
  readonly synth?: SynthWave;
  /**
   * T1 v2.0: the level relative to the app's comfortable reference, in dB (0 or less; `gain` is the
   * same level as a factor). A relative gain only, never a sound pressure (dB SPL), which depends on
   * the device and is not calibrated.
   */
  readonly levelDb?: number;
  /**
   * T1 v2.0: the level it ends on (dB, relative), reached in a straight line in dB over its
   * duration: a sound that grows or fades. Without it, the level stays.
   */
  readonly endLevelDb?: number;
}

/** True for the generated noises (no note). */
export const isNoiseWave = (wave: SynthWave | undefined): boolean =>
  wave === 'noise' || wave === 'pinkNoise' || wave === 'brownNoise';

/** A relative level in dB as a factor of the reference (0 dB = 1). */
export const gainOfDb = (db: number): number => 10 ** (db / 20);

/** What one "Som" button plays. */
export interface Sound {
  readonly events: readonly SoundEvent[];
  /**
   * T10: seconds the whole sound takes on the screen, when it goes on in silence after its last event
   * (two notes together last as long as two in a row: the length never tells which it is).
   */
  readonly length?: number;
}

/** What the question asks, one text each. */
export const LISTEN_PROMPTS = [
  'singable', // T1.1 "Dá para cantar este som?"
  'whichNoise', // two sounds: "Qual dos dois é barulho?"
  'whichMusical', // two sounds: "Qual dos dois dá para cantar?"
  'onlyNoise', // three sounds: "Qual é o único barulho?"
  'lower', // T1.2 "Qual som é mais grave?"
  'higher', // "Qual som é mais agudo?"
  'secondPitch', // "O segundo é mais grave ou mais agudo que o primeiro?"
  'lowest', // T1.2 level 5, three sounds
  'middleOne', // "Qual é o do meio?"
  'highest',
  'region', // T1.2 level 6 "É grave, médio ou agudo?"
  'whichMiddle', // three sounds, one of each region: "Qual é o médio?"
  'direction', // T1.3 "O som subiu ou desceu?"
  'contour', // "Qual desenho mostra o caminho do som?"
  'path', // T1.3 level 4 "Que caminho o som fez?"
  'shorter', // T1.4
  'longer',
  'secondLength', // "O segundo dura menos ou mais que o primeiro?"
  'shortest', // T1.4 level 4, three sounds
  'longest',
  'louder', // T1.5
  'softer',
  'secondForce', // "O segundo é mais forte ou mais fraco que o primeiro?"
  'dynamicsChange', // T1.5 level 3 "Ficou mais forte ou mais fraco?"
  'whichGrew', // two sounds: "Qual foi ficando mais forte?"
  'whichFaded', // "Qual foi ficando mais fraco?"
  'instrument', // T1.6
  'whichInstrument', // two sounds: "Qual dos dois é o violão?" (`instrument`)
  'sameInstrument', // "Os dois sons são do mesmo instrumento?"
  'whatChanged', // T1.7
  'staffMelody', // T3.7 "Qual pauta mostra esta melodia?"
  'staffNote', // T3.7 level 2, after the Dó central
  'clefMelody', // T4.8 AP: "Qual pauta mostra esta melodia?", staves on either clef
  'soundOfStaff', // T4.8 PA: "Qual som é a melodia desta pauta?"
  'secondToWritten', // T4.8 AR: the written note sounds, then a hidden one
  'lastNote', // T3 v2.0 AF: the first note written, the melody heard: "Qual é a última nota?"
  'nextNote', // T3 v2.0 AR: "Qual pauta mostra as duas notas que você ouviu?"
  'whichNames', // T2 v2.0 A1: "Começa no Ré. Qual sequência você ouviu?"
  'lastName', // T2 v2.0 A2: "Começa no Fá. Qual foi a última nota?"
  'missingName', // T2 v2.0 A3: "Começa no Mi. Ouça e escolha o nome que falta."
  'lastKey', // T2 v2.0 A5: "Ouça a melodia. Qual tecla é a última?"
  // T1 v2.0 (sheet 2.0, families in brackets)
  't1HasPitch', // [CL] "Você percebe uma nota bem definida neste som?"
  't1WhichWithPitch', // [CP] "Qual dos dois sons tem uma nota definida?"
  't1WhichWithoutPitch', // [CP] "...nenhuma nota claramente definida?"
  't1OnlyWithPitch', // [CT] "Qual dos três sons é o único com nota bem definida?"
  't1OnlyWithoutPitch', // [CT] "...o único sem nota bem definida?"
  't1Lower', // [AG] "Qual som é mais grave?"
  't1Higher', // [AA] "Qual som é mais agudo?"
  't1SecondPitch', // [AR] "O segundo som é mais grave ou mais agudo?"
  't1Lowest', // [ATG] "Qual é o mais grave dos três?"
  't1Highest', // [ATA] "Qual é o mais agudo dos três?"
  't1Middle', // [ATM] "Qual tem altura entre a dos outros dois?"
  't1Direction', // [DV] "O som subiu ou desceu?"
  't1PathTwo', // [DG] "Qual desenho representa o caminho?"
  't1PathThree', // [DM] "Qual desenho mostra a sequência?"
  't1Compare', // [DI] "O segundo som ficou mais grave, igual ou mais agudo?"
  't1PathAll', // [DC] "Qual desenho mostra todos os movimentos?"
  't1Shorter', // [TC] "Qual som dura menos?"
  't1Longer', // [TL] "Qual som dura mais?"
  't1SecondLength', // [TR] "O segundo som durou menos ou mais?"
  't1CompareLength', // [TI] "O segundo som durou menos, igual ou mais?"
  't1LengthBars', // [TD] "Qual desenho combina com a duração dos sons?"
  't1Shortest', // [TTM] "Qual dos três sons dura menos?"
  't1Longest', // [TTX] "Qual dos três sons dura mais?"
  't1MiddleLength', // [TTI] "Qual dura mais que um e menos que o outro?"
  't1Louder', // [IF] "Qual som é mais forte?"
  't1Softer', // [IW] "Qual som é mais fraco?"
  't1SecondLoudness', // [IR] "O segundo som é mais forte ou mais fraco?"
  't1CompareLoudness', // [II] "O segundo som é mais fraco, igual ou mais forte?"
  't1Swell', // [IE] "O som ficou mais forte, mais fraco ou continuou igual?"
  't1WhichInstrument', // [B2, B4] "Que instrumento você ouviu?"
  't1SameAsReference', // [BR] "Qual som é do mesmo instrumento que a referência?"
  't1OtherInstrument', // [BD] "Qual som é de um instrumento diferente dos outros dois?"
  't1OtherTimbre', // [BT] "Qual dos três sons tem uma característica de timbre diferente?"
  't1MadeBy', // [BC] "Qual dos dois sons foi feito pelo [instrumento]?"
  't1WhatChanged', // [X1] "O que mudou de um som para o outro?"
  't1TwoChanged', // [X2] "Quais duas características mudaram?"
  // T5 (sheet 2.0, families in brackets); a beat is a semínima, 80 BPM, 4 clicks before
  't5CountBeats', // [PC] "Quantos tempos durou o som?"
  't5WhichLasts', // [PI] "Qual trecho dura 3 tempos?" (`beats`)
  't5CompareLength', // [PR] "O segundo trecho durou menos, o mesmo ou mais que o primeiro?"
  't5Regular', // [REG] "Qual tem a pulsação regular?"
  't5WhichFigure', // [AI] "Que figura tem a duração deste som?"
  't5WhichSound', // [AS] "Qual som tem a duração desta figura?" (`rhythm`)
  't5WhichLine', // [AL] "Qual linha rítmica você ouviu?"
  't5SoundOfLine', // [LA] "Qual som é esta linha rítmica?" (`rhythm`)
  // T6 (sheet 2.1, families in brackets); 80 BPM, 2 neutral clicks before the metric ones
  't6LoudestBeat', // [A1] "Qual batida foi mais forte?"
  't6Louder', // [A2] "Qual som foi mais forte?"
  't6Softer', // [A2] "Qual foi mais fraco?"
  't6AccentEvery', // [A4] "De quantas em quantas batidas volta o tempo mais forte?"
  't6WhichDiagram', // [A5, O3] "Qual desenho combina com o que ouviu?"
  't6CountingBy', // [O1] "A música está contando de quantos em quantos tempos?"
  't6WhichMeter', // [O2] "Qual som está em 3/4?" (`meter`)
  't6TiedSound', // [L2] "Qual som corresponde às notas ligadas?" (`score`)
  't6TwoAttacks', // [L2] "Qual som tem dois ataques?" (`score`)
  't6NoReattack', // [L2] "Qual continuou sem tocar de novo?" (`score`)
  't6NoAttackAtBar', // [L5] "Em qual o som continua na troca de compasso, sem novo ataque?" (`score`)
  't6DottedSound', // [P4] "Qual som corresponde a esta figura pontuada?" (`score`)
  't6SilentBeat', // [O4] "Em qual tempo do segundo compasso houve silêncio?" (`meter`)
  't6WhichNotation', // [O5] "Qual escrita mostra o ritmo que você ouviu?" (`meter`)
  // T7 (sheet 2.0, families in brackets); each sound is two piano notes, one after the other
  't7SmallerLeap', // [D1] "Qual caminho foi menor?"
  't7LargerLeap', // [D1] "Qual caminho foi maior?"
  't7WhichLeap', // [D2] "Qual desenho mostra o caminho deste som?"
  't7LessChange', // [L1] "Qual mudou menos de altura?"
  't7MoreChange', // [L1] "Qual mudou mais de altura?"
  't7WhichTone', // [L2, L5, L8] "Qual é o tom?"
  't7WhichSemitone', // [L2, L5, L8] "Qual é o semitom?"
  't7SameSize', // [L3, L6, L9] "Qual tem a mesma distância que a referência?"
  't7ToneOrSemitone', // [L4, L7] "Tom ou semitom?"
  // T8 (sheet v1.1 candidate, families in brackets); piano, 400 ms a note, a note every 500 ms
  't8SameStructure', // [EM47] reference first: "Qual sequência tem o mesmo padrão da referência?"
  't8DifferentStructure', // [EM48] reference first: "Qual sequência tem um padrão diferente da referência?"
  't8SameSegment', // [EM49] reference first: "Qual trecho tem o mesmo padrão da referência?"
  't8WhichSteps', // [EM50] "Qual desenho de passos combina com o que você ouviu?"
  't8WhichKeys', // [EM51] the start, then the path: "Qual teclado mostra as notas que você ouviu?"
  't8WhichStaff', // [EM52] the start, then the path: "Qual pauta mostra as notas que você ouviu?"
  't8IsMajorUp', // [EM53] "Este caminho subindo é uma escala maior?"
  't8IsMajorDown', // [EM54] "Este caminho descendo é uma escala maior?"
  't8WhichMajor', // [EM55] three sounds, no model: "Qual dos três é a escala maior?"
  // T9 (sheet v1.1, "Escuta"): every sound heard to its end with the sound on before answering
  't9SameOrDifferent', // [AC56] "Os dois trechos soam iguais ou diferentes?"
  't9MatchReference', // [AC57] the first sound is the model: "Qual soa igual ao modelo?"
  't9WhichStaff', // [AC59] "Qual pauta mostra o que você ouviu?"
  't9WhichKey', // [AC60] "Com qual armadura a pauta soa assim?"
  't9WhichSign', // [AC61] "Que sinal a nota marcada precisa para soar assim?"
  't9CheckPlay', // [AC62] "A execução seguiu a partitura?"
  't9WhichPlay', // [AC63] "Qual execução segue a partitura?"
  // T10 (sheet 1.0, families in brackets): piano, 500 ms a note, an attack every 650 ms; distances in
  // semitones, never a spelling; every sound heard to its end with the sound on before answering
  't10Presentation', // [IN01] "As duas notas soaram uma depois da outra ou juntas?"
  't10WhichTimeline', // [IN03] "Qual desenho mostra o que você ouviu?"
  't10Movement', // [IN04] "Da primeira para a segunda nota, o som subiu, desceu ou ficou igual?"
  't10Wider', // [IN58, IN64, IN68] "Qual par tem a maior distância?"
  't10Narrower', // [IN64, IN68] "Qual par tem a menor distância?"
  't10SameDistance', // [IN59, IN63, IN66] reference first: "Qual tem a mesma distância do modelo?"
  't10Widest', // [IN60] three sounds: "Qual dos três tem a maior distância?"
  't10Distance', // [IN61, IN62, IN65, IN67, IN69, IN71] "Quantos semitons há entre as duas notas?"
  't10WhichDistance', // [IN70] "Qual par tem 3 semitons?" (`semitones`)
  't10BetweenAttacks', // [IN79] "Qual a distância entre a 2ª e a 3ª nota?" (`between`)
  // T11 (sheet v1.1, families in brackets): scales by ear, each sound heard to its end
  'whichMinorThird', // [EMN01] "Qual escala tem a terça menor?"
  'whichLeadingTone', // [EMN23, EMN39] "Em qual o grau 7 fica a um semitom da tônica?"
  'whichMinorScale', // [EMN36] "Qual é a escala menor?"
  'whichMajorScale', // [EMN36] "Qual é a escala maior?"
  'scaleOfRun', // [EMN37] "Qual lista mostra a escala que você ouviu?"
  'scaleMode', // [EMN38] "Esta escala é maior ou menor?"
  'whichHarmonicForm', // [EMN39] "Qual é a menor harmônica?"
  'minorForm', // [EMN40] "Que forma da escala menor você ouviu?" (`scale`)
  'scaleThereAndBack', // [EMN41] "Qual caminho mostra a ida e a volta que você ouviu?" (`scale`)
  'nearerToTonic', // [EMN42] the tonic first: "Em qual a penúltima nota fica mais perto da tônica?" (`scale`)
  'fartherFromTonic', // [EMN42] the same, "mais longe" (`scale`)
  // T12: chords by ear (families in brackets); a symbol, a root or a state told is in `chord`
  'soundsAndTime', // [TR01] "Qual desenho mostra o que você ouviu?" (two or three notes, together or not)
  'sameQuality', // [TR15, TR56] reference first: "Qual acorde tem a mesma qualidade do modelo?"
  'whichMinorTriad', // [TR19] "Qual dos dois acordes é menor?"
  'whichLowerFifth', // [TR25] reference first: "Em qual acorde a quinta desceu?"
  'whichHigherFifth', // [TR31] reference first: "Em qual acorde a quinta subiu?"
  'triadQuality', // [TR55] "Qual é a qualidade deste acorde?"
  'triadThirds', // [TR57] "Quais terças formam este acorde?"
  'triadKeys', // [TR59] "Qual teclado mostra o acorde que você ouviu?"
  'whatMoved', // [TR60] "O que mudou do primeiro para o segundo acorde?"
  'bassPart', // [TR61] the root first: "Qual nota do acorde está no baixo?" (`chord`)
  'whichInversion', // [TR62] the root first: "Qual som está na 2ª inversão?" (`chord`)
  'triadState', // [TR63] the root first: "Em que estado está o acorde?" (`chord`)
  'chordOfBar', // [TR67] "Qual é a cifra do 2º compasso?" (`chord`)
] as const;
export type ListenPrompt = (typeof LISTEN_PROMPTS)[number];

/** Text answers, each with its own words on the screen. */
export const TEXT_ANSWERS = [
  // "Dá" and "Não dá" (T1.1)
  'yes',
  'no',
  // T1 v2.0 (CL): "Tem uma nota definida" and "Sem nota definida"
  'withPitch',
  'withoutPitch',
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
  // T1 v2.0: "Durou menos" and "Durou mais" (TR, TI)
  'lastedLess',
  'lastedMore',
  // T1 v2.0 (IE): "Ficou mais forte", "Ficou mais fraco", "Continuou igual"
  'gotLouder',
  'gotSofter',
  'stayedSame',
  // T1 v2.0 (X1, X2): the properties by their names ("Altura", "Duração", "Intensidade", "Timbre")
  'propPitch',
  'propDuration',
  'propIntensity',
  'propTimbre',
  'pitch',
  'duration',
  'dynamics',
  'timbre',
  // T7 (L4, L7): "Semitom" and "Tom", in this order (the smaller first)
  'semitone',
  'tone',
  // T8 (EM53, EM54): "É escala maior" and "Não é escala maior"
  'major',
  'notMajor',
  // T9 (AC56): "Soam iguais" is `same`; "Soam diferentes"
  'different',
  // T9 (AC62): "Seguiu a partitura" and "Não seguiu a partitura"
  'rightPlay',
  'wrongPlay',
  // T9 (AC61): the sign before the marked note ("Sem sinal", "♮", "♯", "♭")
  'signNone',
  'signNatural',
  'signSharp',
  'signFlat',
  // T10 (IN01): "Melódico: uma depois da outra" and "Harmônico: juntas"
  'melodic',
  'harmonic',
  // T11 (EMN38): "Maior" and "Menor"
  'modeMajor',
  'modeMinor',
  // T11 (EMN40): "Natural", "Harmônica" and "Melódica clássica"
  'formNatural',
  'formHarmonic',
  'formMelodic',
  // T12: the parts and the states of a triad, its qualities, and what moves from one to another
  'partRoot',
  'partThird',
  'partFifth',
  'stateRoot',
  'stateFirst',
  'stateSecond',
  'triadMajor',
  'triadMinor',
  'triadDim',
  'triadAug',
  'thirdDown',
  'thirdUp',
  'fifthDown',
  'fifthUp',
] as const;
export type TextAnswer = (typeof TEXT_ANSWERS)[number];

/** The way a sound goes, as arrows on the buttons. */
export const ARROW_WAYS = ['up', 'down', 'same', 'upDown', 'downUp'] as const;
export type ArrowWay = (typeof ARROW_WAYS)[number];

/** An answer option: words, arrows, an instrument (figure and name), a line drawing, note names, or a staff. */
export type ListenOption =
  | { readonly kind: 'text'; readonly value: TextAnswer }
  | { readonly kind: 'arrow'; readonly value: ArrowWay }
  | { readonly kind: 'instrument'; readonly value: Instrument }
  /** Heights of the notes, from 0 (lowest): [0, 2, 1] goes up and comes down. */
  | { readonly kind: 'contour'; readonly value: readonly number[] }
  /** T1 v2.0 (TD): bars from the same start, as long as the sounds, in the order heard (seconds). */
  | { readonly kind: 'bars'; readonly value: readonly number[] }
  | { readonly kind: 'names'; readonly value: readonly Letter[] }
  /** A small staff with 1 to 4 notes, on the treble clef unless `clefSign` says (T4.8). */
  | { readonly kind: 'staff'; readonly value: readonly PitchedNote[]; readonly clefSign?: Clef }
  /** T2 v2.0 (A5): a key of the question's keyboard (MIDI number), numbered under it from the left. */
  | { readonly kind: 'key'; readonly value: number }
  /** T5 (PC): a number of beats ("2 tempos"). */
  | { readonly kind: 'beats'; readonly value: number }
  /** T5 (AI): a figure drawn. */
  | { readonly kind: 'figure'; readonly value: Figure }
  /** T5 (AL): a rhythm line drawn, without a staff. */
  | { readonly kind: 'rhythm'; readonly value: readonly RhythmGroup[] }
  /** T6 (A1, A4, O4): a plain number (a beat, a count). */
  | { readonly kind: 'number'; readonly value: number }
  /** T6 (A5, O3): a pulse diagram, drawn still. */
  | { readonly kind: 'pulses'; readonly value: PulseDiagram }
  /** T6 (O1): a time signature with the name of its kind ("2/4 · binário"). */
  | { readonly kind: 'meter'; readonly value: TimeSignature }
  /** T6 (O5): a written bar. */
  | { readonly kind: 'score'; readonly value: MeterScore }
  /**
   * T7 (D2): a still drawing of two dots, the second higher (`up`) or lower, a short or a long way
   * from the first. No note names.
   */
  | { readonly kind: 'leap'; readonly value: 'short' | 'long'; readonly direction: 'up' | 'down' }
  /** T8 (EM50): a still diagram of steps, 1 a semitone and 2 a tone, in the order heard. */
  | { readonly kind: 'steps'; readonly value: readonly number[] }
  /** T8 (EM51): a still keyboard with the keys of a path lit (no order, no names). */
  | { readonly kind: 'keys'; readonly value: KeyboardView }
  /** T9 (AC59): a staff with its key signature and the notes written. */
  | { readonly kind: 'keyStaff'; readonly value: KeyStaff }
  /** T9 (AC60): a key signature alone, on the clef of the question's staff. */
  | { readonly kind: 'keySignature'; readonly value: KeyStaff }
  /** T10: a distance ("5 semitons"); never a class, since the ear does not tell the spelling. */
  | { readonly kind: 'semitones'; readonly value: number }
  /** T10 (IN03): a still drawing of two notes in time, one after the other or together. No names. */
  | { readonly kind: 'timeline'; readonly value: 'sequence' | 'together' }
  /** T11 (EMN37, EMN41): names in a row, each with its sign, in the order heard. */
  | { readonly kind: 'run'; readonly value: readonly PitchedNote[] }
  /** T12 (TR01): points in time, how high each one is, together or one by one; no names. */
  | { readonly kind: 'attacks'; readonly value: readonly number[]; readonly together: boolean }
  /** T12 (TR57): the two thirds of a chord from the root up, in semitones ("4 + 3"). */
  | { readonly kind: 'thirds'; readonly value: readonly number[] }
  /** T12 (TR67): a chord symbol. */
  | { readonly kind: 'symbol'; readonly value: ChordSymbol };

/** Ouça e responda. */
export interface ListenQuestion {
  readonly kind: 'listen';
  readonly index: number;
  readonly prompt: ListenPrompt;
  /** One to three sounds (four with a reference); one sound is a single "Ouvir" button. */
  readonly sounds: readonly Sound[];
  readonly options: readonly ListenOption[];
  readonly correctIndex: number;
  /** T1.6 `whichInstrument` (and T1 v2.0 BC): the instrument asked for. */
  readonly instrument?: Instrument;
  /**
   * T1 v2.0 (BR): the first sound is the reference, heard before the two to compare; the options
   * ("Som 1", "Som 2") are the sounds after it.
   */
  readonly reference?: boolean;
  /** T11: the tonic of the scale heard, when the question tells it. */
  readonly scale?: NoteName;
  /**
   * T1 v2.0 (O19): a melody of the bank kept for transfer, never heard on the card nor in O17 and
   * O18 ("mesmo com outro trecho").
   */
  readonly transfer?: boolean;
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
  /**
   * T1 v2.0: the sound must really sound. With the app's sound off nothing counts as heard: the
   * answers stay closed and the student is asked to turn it on (no evidence of listening without
   * sound, and no penalty).
   */
  readonly soundRequired?: boolean;
  /**
   * T1 v2.0: every sound takes the same time on the screen (the longest one's), lit all that time,
   * and the answers open after all of them: neither the light nor the wait tells a length.
   */
  readonly evenTiming?: boolean;
  /**
   * T1 v2.0: an option is chosen first (it can be changed) and sent with "Pronto" ("selecionar uma
   * opção e confirmar"); choosing never plays anything.
   */
  readonly confirm?: boolean;
  /**
   * T1 v2.0 (X2): how many options to choose (exactly that many, sent with "Pronto"); the answer is
   * `{ optionIndexes }`. Without it, one option.
   */
  readonly choose?: number;
  /** T1 v2.0 (O21, O22): the part whose skill this review item takes up again (set by the API). */
  readonly reviewOf?: string;
  /** T1 v2.0 (X2): the right options, in any order (never sent to the screen); `correctIndex` is the first. */
  readonly correctSet?: readonly number[];
  /** T10 (IN70): the distance asked for, in semitones. */
  readonly semitones?: number;
  /** T10 (IN79): the attack (from 1) the distance starts on; it goes to the next one. */
  readonly between?: number;
  /** T12: what is told of the chord heard: its root, its quality, the state or the bar asked for. */
  readonly chord?: HeardChord;
  /** T5 (PI): the length asked for, in beats. */
  readonly beats?: number;
  /** T5 (AS, LA): the figure or the line written, to find among the sounds. */
  readonly rhythm?: readonly RhythmGroup[];
  /** T6 (L2, L5, P4): what is written, to find among the sounds. */
  readonly score?: MeterScore;
  /** T6 (O2, O4, O5): the time signature given (the sound never has to tell it). */
  readonly meter?: TimeSignature;
  /**
   * T9 (AC60–AC63): what is written, read with the sound: isolated notes under a key signature
   * (AC60: the notes with no key signature yet; AC61: one note marked, with no sign).
   */
  readonly keyStaff?: KeyStaff;
}

/** Key of an option, to compare options and keep answers from repeating. */
export function optionKey(option: ListenOption): string {
  if (option.kind === 'staff') {
    return `staff:${option.clefSign ?? 'treble'}:${option.value.map(toScientificPitch).join(',')}`;
  }
  // T5: a line is what it sounds like
  if (option.kind === 'rhythm') return `rhythm:${rhythmSignature(option.value)}`;
  // T6: a bar is what it sounds like; a diagram, its marks; a time signature, its numbers
  if (option.kind === 'score') return `score:${meterSignature(option.value.notes)}`;
  if (option.kind === 'pulses') return `pulses:${option.value.marks.join(',')}`;
  if (option.kind === 'meter') return `meter:${option.value.beats}/${option.value.unit}`;
  // T8: a keyboard is the keys it lights
  if (option.kind === 'keys') return `keys:${option.value.lit.join(',')}`;
  // T9: a staff is its key signature and notes; a key signature, its signs
  if (option.kind === 'keyStaff' || option.kind === 'keySignature') {
    const { signs, notes } = option.value;
    return `${option.kind}:${signs.map((s) => `${s.sign}${s.step}`).join(',')}:${notes.map((n) => `${n.letter}${n.octave}${n.sign}`).join(',')}`;
  }
  if (option.kind === 'attacks') return `attacks:${option.together ? 'together' : 'row'}:${option.value.join(',')}`;
  if (option.kind === 'symbol') return `symbol:${chordSymbolKey(option.value)}`;
  // T11: names in a row are their sounds and spellings
  if (option.kind === 'run') return `run:${option.value.map(toScientificPitch).join(',')}`;
  return `${option.kind}:${Array.isArray(option.value) ? option.value.join(',') : String(option.value)}`;
}
