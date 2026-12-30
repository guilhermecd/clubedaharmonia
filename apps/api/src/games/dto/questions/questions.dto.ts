/**
 * A question as the device gets it: one class for each kind, never its answer. Each class has
 * the shape of its public type in `@clube/games` (`contract.check.ts`), and the round lists them
 * as `oneOf` by `kind` (`question-unions.ts`). A new kind adds its class here and its line in
 * `QUESTION_DTOS`.
 */
import {
  INSTRUMENTS,
  type Instrument,
  KEY_ANSWERS,
  KEY_ASKS,
  type KeyAnswer,
  type KeyAsk,
  LISTEN_PROMPTS,
  type ListenPrompt,
  MOVES,
  type Move,
  SOUND_SEQUENCE_ASKS,
  STAFF_ANSWERS,
  STAFF_TEXT_ASKS,
  type SoundSequenceAsk,
  type StaffAnswer,
  type StaffTextAsk,
} from '@clube/games';
import { type Clef, LETTERS, type Letter, PRINTED_SIGNS, type PrintedSign } from '@clube/theory';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  CLEFS,
  KeySignSymbolDto,
  KeyStaffDto,
  KeyboardDto,
  LISTEN_OPTIONS,
  type ListenOptionDto,
  PairCardDto,
  MeterScoreDto,
  PitchDto,
  RhythmGroupDto,
  SoundDto,
  SpotCardDto,
  TimeSignatureDto,
  UP_DOWN,
  oneOfBy,
  SpelledNameDto,
} from './parts.dto.js';
import {
  type FindPromptDto,
  NAME_STIMULI,
  type NameStimulusDto,
  PLACE_PROMPTS,
  type PlacePromptDto,
  findPromptSchema,
} from './prompts.dto.js';
import {
  FillQuestionDto,
  MeterQuestionDto,
  RhythmPairsQuestionDto,
  RhythmQuestionDto,
  RhythmSequenceQuestionDto,
  RhythmSpotQuestionDto,
} from './rhythm.dto.js';
import { NotePairsQuestionDto, PathSequenceQuestionDto, PitchQuestionDto } from './pitch.dto.js';
import { ScaleSequenceQuestionDto } from './scale.dto.js';
import { IntervalQuestionDto } from './interval.dto.js';
import { ChordQuestionDto, HeardChordDto } from './chord.dto.js';
import { KeyPairsQuestionDto, KeySignatureQuestionDto } from './keysig.dto.js';

const INDEX = { example: 0, description: 'Position in the round, from 0' };
const CLEF = { enum: CLEFS, description: 'Clef of the staff; treble when missing' };

/** Ache no instrumento: tap a key, a group, or every key with a name. */
export class FindQuestionDto {
  @ApiProperty({ enum: ['find'] }) readonly kind: 'find';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ type: KeyboardDto, description: 'The keyboard to tap' }) readonly keyboard: KeyboardDto;
  @ApiProperty({ ...findPromptSchema(), description: 'What to tap' }) readonly prompt: FindPromptDto;
  @ApiProperty({ example: 1, description: 'Taps that answer the question (2 or 3 for "todos os Dós")' })
  readonly taps: number;
  @ApiPropertyOptional({ description: 'T3 v2.0: a tap chooses a key in silence; "Pronto" sends it' })
  readonly confirm?: boolean;
  @ApiPropertyOptional({ description: 'T2 v2.0: the note asked for is natural (a black key is wrong)' })
  readonly naturalOnly?: boolean;
  @ApiPropertyOptional({ description: 'T2 v2.0 (G1): each group of black keys has a bigger area to tap' })
  readonly groupArea?: boolean;
  @ApiPropertyOptional({ description: 'T2 v2.0 (R3): select every key asked for, then "Pronto"' })
  readonly multiSelect?: boolean;
  @ApiPropertyOptional({ description: 'T10 (IN72): the sound is heard to its end before the key is sent' })
  readonly mustHear?: boolean;
  @ApiPropertyOptional({ description: 'T10 (IN72): with the sound of the app on' }) readonly soundRequired?: boolean;
}

/** A keyboard to look at, not to tap, with 2 answers. */
export class KeyChoiceQuestionDto {
  @ApiProperty({ enum: ['keyChoice'] }) readonly kind: 'keyChoice';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ enum: KEY_ASKS }) readonly ask: KeyAsk;
  @ApiProperty({ type: KeyboardDto }) readonly keyboard: KeyboardDto;
  @ApiPropertyOptional({ enum: LETTERS, description: 'The note asked about (all but countBlacks)' })
  readonly letter?: Letter;
  @ApiProperty({ enum: KEY_ANSWERS, isArray: true }) readonly options: readonly KeyAnswer[];
}

/** Relâmpago without a staff: 4 names. */
export class NameQuestionDto {
  @ApiProperty({ enum: ['name'] }) readonly kind: 'name';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ ...oneOfBy('type', NAME_STIMULI), description: 'What the question shows' })
  readonly stimulus: NameStimulusDto;
  @ApiProperty({ enum: LETTERS, isArray: true, description: 'Four names, neighbours of the right one' })
  readonly options: readonly Letter[];
}

/** Relâmpago on the staff: 4 names. */
export class StaffQuestionDto {
  @ApiProperty({ enum: ['staff'] }) readonly kind: 'staff';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ type: PitchDto, description: 'The note drawn on the staff' }) readonly note: PitchDto;
  @ApiPropertyOptional(CLEF) readonly clefSign?: Clef;
  @ApiPropertyOptional({ enum: ['above', 'below'], description: 'T4 v2.0 (VIZ): the name of the place above or below' })
  readonly neighbour?: 'above' | 'below';
  @ApiProperty({ enum: LETTERS, isArray: true }) readonly options: readonly Letter[];
}

/** Relâmpago on the staff with words as answers. */
export class StaffTextQuestionDto {
  @ApiProperty({ enum: ['staffText'] }) readonly kind: 'staffText';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ enum: STAFF_TEXT_ASKS }) readonly ask: StaffTextAsk;
  @ApiProperty({ description: 'False when no clef is drawn (T3.1, or the clef is the question)' })
  readonly clef: boolean;
  @ApiPropertyOptional(CLEF) readonly clefSign?: Clef;
  @ApiProperty({ type: [PitchDto], description: 'One note, or two side by side' }) readonly notes: readonly PitchDto[];
  @ApiPropertyOptional({ enum: STAFF_ANSWERS, description: 'noteAt: the line or space asked for' })
  readonly place?: StaffAnswer;
  @ApiPropertyOptional({
    enum: LETTERS,
    description: 'whichNote, isNote: the note asked for; whichClef: the name under it',
  })
  readonly letter?: Letter;
  @ApiPropertyOptional({ description: 'T3 v2.0: nothing sounds, not even after the answer' }) readonly silent?: boolean;
  @ApiPropertyOptional({ type: KeyboardDto, description: 'keyOrder: the keyboard both options draw' })
  readonly keyboard?: KeyboardDto;
  @ApiPropertyOptional({ enum: ['lower', 'higher'], description: 'whichRegister: the one asked for' })
  readonly register?: 'lower' | 'higher';
  @ApiProperty({ enum: STAFF_ANSWERS, isArray: true, description: 'The words that answer it' })
  readonly options: readonly StaffAnswer[];
}

/** Ouça e responda. */
export class ListenQuestionDto {
  @ApiProperty({ enum: ['listen'] }) readonly kind: 'listen';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ enum: LISTEN_PROMPTS, description: 'What the question asks' }) readonly prompt: ListenPrompt;
  @ApiProperty({ type: [SoundDto], description: 'One to three sounds' }) readonly sounds: readonly SoundDto[];
  @ApiProperty({ type: 'array', items: oneOfBy('kind', LISTEN_OPTIONS), description: 'The answers' })
  readonly options: readonly ListenOptionDto[];
  @ApiPropertyOptional({ enum: INSTRUMENTS, description: 'whichInstrument: the instrument asked for' })
  readonly instrument?: Instrument;
  @ApiPropertyOptional({ description: 'T1 v2.0 (BR): the first sound is the reference' }) readonly reference?: boolean;
  @ApiPropertyOptional({ type: SpelledNameDto, description: 'T11: the tonic of the scale heard, when told' })
  readonly scale?: SpelledNameDto;
  @ApiPropertyOptional({ description: 'T1 v2.0 (O19): a melody kept for transfer' }) readonly transfer?: boolean;
  @ApiPropertyOptional({ enum: LETTERS, description: 'T2.7: the first note, given by name' })
  readonly startLetter?: Letter;
  @ApiPropertyOptional({
    type: [Number],
    description: 'T2.7: the melody as white keys (MIDI), lit after a wrong answer; it tells what the sound tells',
  })
  readonly melodyKeys?: readonly number[];
  @ApiPropertyOptional({ type: [PitchDto], description: 'T4.8: the staff of the question' })
  readonly written?: readonly PitchDto[];
  @ApiPropertyOptional({ enum: CLEFS, description: 'Clef of written' }) readonly clefSign?: Clef;
  @ApiPropertyOptional({ example: 1, description: 'Notes of written shown before the answer; all when missing' })
  readonly shown?: number;
  @ApiPropertyOptional({ description: 'T3 v2.0: the answers wait until the sound played to its end' })
  readonly mustHear?: boolean;
  @ApiPropertyOptional({ description: 'T3 v2.0: after the answer, the melody plays again with its notes lit' })
  readonly replayAfterAnswer?: boolean;
  @ApiPropertyOptional({
    type: 'array',
    items: { type: 'string', enum: [...LETTERS], nullable: true },
    description: 'T2 v2.0 (A3): the names of the melody, null the hidden one',
  })
  readonly gapNames?: readonly (Letter | null)[];
  @ApiPropertyOptional({ type: KeyboardDto, description: 'T2 v2.0 (A5): the keyboard of the question' })
  readonly keyboard?: KeyboardDto;
  @ApiPropertyOptional({ description: 'T1 v2.0: counts only with the app sound on' }) readonly soundRequired?: boolean;
  @ApiPropertyOptional({ description: 'T1 v2.0: every sound takes the same time on screen' })
  readonly evenTiming?: boolean;
  @ApiPropertyOptional({ description: 'T1 v2.0: choose, then "Pronto"' }) readonly confirm?: boolean;
  @ApiPropertyOptional({ example: 2, description: 'T1 v2.0 (X2): how many options to choose' })
  readonly choose?: number;
  @ApiPropertyOptional({ example: 'T1.3', description: 'T1 v2.0 (O21, O22): the part this review item takes up again' })
  readonly reviewOf?: string;
  @ApiPropertyOptional({ example: 2, description: 'T5 (PI): the number of beats asked for' }) readonly beats?: number;
  @ApiPropertyOptional({
    type: [RhythmGroupDto],
    description: 'T5 (AS, LA): the figure or line written, whose sound is asked for',
  })
  readonly rhythm?: readonly RhythmGroupDto[];
  @ApiPropertyOptional({ type: MeterScoreDto, description: 'T6: the bars or notes written, heard as asked' })
  readonly score?: MeterScoreDto;
  @ApiPropertyOptional({
    type: TimeSignatureDto,
    description: 'T6: the time signature given (never asked of the sound)',
  })
  readonly meter?: TimeSignatureDto;
  @ApiPropertyOptional({
    type: KeyStaffDto,
    description: 'T9: the staff shown (AC60: the notes; AC61–AC63: the score)',
  })
  readonly keyStaff?: KeyStaffDto;
  @ApiPropertyOptional({ example: 3, description: 'T10 (IN70): the distance asked for' }) readonly semitones?: number;
  @ApiPropertyOptional({ example: 2, description: 'T10 (IN79): from this attack (from 1) to the next one' })
  readonly between?: number;
  @ApiPropertyOptional({ type: HeardChordDto, description: 'T12: what is told of the chord heard, never the answer' })
  readonly chord?: HeardChordDto;
}

/** Ache o erro: 4 cards, one with the wrong name. */
export class SpotQuestionDto {
  @ApiProperty({ enum: ['spot'] }) readonly kind: 'spot';
  @ApiProperty(INDEX) readonly index: number;
  @ApiPropertyOptional(CLEF) readonly clefSign?: Clef;
  @ApiProperty({ type: [SpotCardDto], description: 'The 4 cards; which one is wrong is not said' })
  readonly options: readonly SpotCardDto[];
}

/** "Qual pauta mostra a mesma nota?": a note on one clef, 2 small staves on the other. */
export class SameNoteQuestionDto {
  @ApiProperty({ enum: ['sameNote'] }) readonly kind: 'sameNote';
  @ApiProperty(INDEX) readonly index: number;
  @ApiPropertyOptional({ enum: CLEFS, description: 'Clef of the note; the 2 staves are on the other one' })
  readonly clefSign?: Clef;
  @ApiProperty({ type: PitchDto }) readonly note: PitchDto;
  @ApiProperty({ type: [PitchDto], description: 'The 2 small staves' }) readonly options: readonly PitchDto[];
}

/** Ponha na pauta: the student moves a note up and down the staff. */
/** T7 (P4 with ♮): the note written before, at its place, with its sign. */
export class PlaceContextDto {
  @ApiProperty({ example: 3 }) readonly step: number;
  @ApiProperty({ enum: PRINTED_SIGNS }) readonly sign: PrintedSign;
  @ApiPropertyOptional({ description: 'T11: a bar line after it, which ends its sign' }) readonly bar?: boolean;
}

export class PlaceQuestionDto {
  @ApiProperty({ enum: ['place'] }) readonly kind: 'place';
  @ApiProperty(INDEX) readonly index: number;
  @ApiPropertyOptional(CLEF) readonly clefSign?: Clef;
  @ApiProperty({ ...oneOfBy('type', PLACE_PROMPTS), description: 'What to write' }) readonly prompt: PlacePromptDto;
  @ApiProperty({
    example: 2,
    description: 'Where the note starts (never a right place), in steps above the bottom line',
  })
  readonly start: number;
  @ApiProperty({ example: -4 }) readonly minStep: number;
  @ApiProperty({ example: 12 }) readonly maxStep: number;
  @ApiPropertyOptional({ description: 'T7: the sign is chosen apart and sent with the place (`step`, `sign`)' })
  readonly signs?: boolean;
  @ApiPropertyOptional({ type: PlaceContextDto, description: 'T7: a note written before it in the same bar' })
  readonly context?: PlaceContextDto;
  @ApiPropertyOptional({
    type: [KeySignSymbolDto],
    description: 'T9: the key signature after the clef (its signs are not written again)',
  })
  readonly key?: readonly KeySignSymbolDto[];
  @ApiPropertyOptional({ description: 'T9 (AC44): only the exact place is right' }) readonly exact?: boolean;
}

/** Pares: link each of 3 notes to its name, or to the same note on the other clef. */
export class PairsQuestionDto {
  @ApiProperty({ enum: ['pairs'] }) readonly kind: 'pairs';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ type: [PairCardDto] }) readonly cards: readonly PairCardDto[];
  @ApiProperty({ enum: LETTERS, isArray: true, description: 'The 3 names, in another order; empty with partners' })
  readonly names: readonly Letter[];
  @ApiPropertyOptional({ type: [PairCardDto], description: 'The same 3 notes on the other clef' })
  readonly partners?: readonly PairCardDto[];
}

/** Monte a sequência on the staff: the names of the notes, in order. */
export class StaffSequenceQuestionDto {
  @ApiProperty({ enum: ['sequence'] }) readonly kind: 'sequence';
  @ApiProperty(INDEX) readonly index: number;
  @ApiPropertyOptional(CLEF) readonly clefSign?: Clef;
  @ApiProperty({ type: [PitchDto], description: 'The notes to name, in order' }) readonly notes: readonly PitchDto[];
  @ApiProperty({ enum: LETTERS, isArray: true, description: 'The names to choose from; one does not fit' })
  readonly cards: readonly Letter[];
  @ApiPropertyOptional({ description: 'T3 v2.0 (SN): each card can be used many times' })
  readonly reusableCards?: boolean;
}

/** T2 v2.0 (V5): names only, no staff; the first name given. */
export class NamesSequenceQuestionDto {
  @ApiProperty({ enum: ['sequence'] }) readonly kind: 'sequence';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ enum: LETTERS, description: 'The first name, given and fixed' }) readonly given: Letter;
  @ApiProperty({ enum: UP_DOWN, description: 'The way the names go' }) readonly direction: 'up' | 'down';
  @ApiProperty({ example: 4, description: 'Places, the given one included (the notes would tell the answer)' })
  readonly places: number;
  @ApiProperty({ enum: LETTERS, isArray: true }) readonly cards: readonly Letter[];
}

/** T2 v2.0 (A4): the melody heard from the given first name, rebuilt with the 7 names. */
export class HeardSequenceQuestionDto {
  @ApiProperty({ enum: ['sequence'] }) readonly kind: 'sequence';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ enum: LETTERS, description: 'The first name, given' }) readonly given: Letter;
  @ApiProperty({ type: SoundDto, description: 'The melody to hear' }) readonly heard: SoundDto;
  @ApiProperty({ example: 5, description: 'Places, the given one included' }) readonly places: number;
  @ApiProperty({ enum: LETTERS, isArray: true, description: 'The bank of the 7 names' })
  readonly cards: readonly Letter[];
  @ApiPropertyOptional() readonly reusableCards?: boolean;
  @ApiPropertyOptional({ description: 'Counts only with the app sound on' }) readonly soundRequired?: boolean;
}

/** T4 v2.0 · Monte a sequência no teclado: a melody on the staff, its keys tapped in order. */
export class KeySequenceQuestionDto {
  @ApiProperty({ enum: ['keySequence'] }) readonly kind: 'keySequence';
  @ApiProperty(INDEX) readonly index: number;
  @ApiPropertyOptional(CLEF) readonly clefSign?: Clef;
  @ApiProperty({ type: [PitchDto], description: 'The notes to play, in order' }) readonly notes: readonly PitchDto[];
  @ApiProperty({ type: KeyboardDto }) readonly keyboard: KeyboardDto;
  @ApiPropertyOptional({ description: 'T3 v2.0: the keys make no sound before "Pronto"' })
  readonly silentTaps?: boolean;
}

/** T1 v2.0 (CC): two sentences about sounds, one right. */
export class StatementQuestionDto {
  @ApiProperty({ enum: ['statement'] }) readonly kind: 'statement';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ type: [String], description: 'Ids of the two sentences (their words are in packages/i18n)' })
  readonly options: readonly string[];
}

/** T1 v2.0, Monte a sequência with sounds: cards to order, or arrows for the path of a melody. */
export class SoundSequenceQuestionDto {
  @ApiPropertyOptional({ example: 'T1.3', description: 'T1 v2.0 (O21, O22): the part this review item takes up again' })
  readonly reviewOf?: string;
  @ApiProperty({ enum: ['soundSequence'] }) readonly kind: 'soundSequence';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ enum: SOUND_SEQUENCE_ASKS }) readonly ask: SoundSequenceAsk;
  @ApiProperty({ type: [SoundDto], description: 'One sound per card (order), or the melody (path)' })
  readonly sounds: readonly SoundDto[];
  @ApiPropertyOptional({ enum: MOVES, isArray: true, description: 'path: the arrows of the bank' })
  readonly arrows?: readonly Move[];
  @ApiProperty({ example: 3, description: 'How many places there are to fill' }) readonly places: number;
  @ApiPropertyOptional() readonly mustHear?: boolean;
  @ApiPropertyOptional() readonly soundRequired?: boolean;
  @ApiPropertyOptional() readonly evenTiming?: boolean;
}

/** The three shapes of Monte a sequência, registered as one schema (`question-unions.ts`). */
export const SEQUENCE_QUESTION = {
  name: 'SequenceQuestionDto',
  models: [StaffSequenceQuestionDto, NamesSequenceQuestionDto, HeardSequenceQuestionDto],
} as const;

/** Every kind of question and its class; `sequence` is the union of its three shapes. */
export const QUESTION_DTOS = {
  find: FindQuestionDto,
  keyChoice: KeyChoiceQuestionDto,
  name: NameQuestionDto,
  staff: StaffQuestionDto,
  staffText: StaffTextQuestionDto,
  listen: ListenQuestionDto,
  spot: SpotQuestionDto,
  sameNote: SameNoteQuestionDto,
  place: PlaceQuestionDto,
  pairs: PairsQuestionDto,
  keySequence: KeySequenceQuestionDto,
  statement: StatementQuestionDto,
  soundSequence: SoundSequenceQuestionDto,
  rhythm: RhythmQuestionDto,
  rhythmSpot: RhythmSpotQuestionDto,
  rhythmPairs: RhythmPairsQuestionDto,
  fill: FillQuestionDto,
  rhythmSequence: RhythmSequenceQuestionDto,
  meter: MeterQuestionDto,
  pitch: PitchQuestionDto,
  notePairs: NotePairsQuestionDto,
  pathSequence: PathSequenceQuestionDto,
  scaleSequence: ScaleSequenceQuestionDto,
  keySignature: KeySignatureQuestionDto,
  keyPairs: KeyPairsQuestionDto,
  noteInterval: IntervalQuestionDto,
  chord: ChordQuestionDto,
} as const;

/** A question as the device gets it. */
export type QuestionDto =
  | InstanceType<(typeof QUESTION_DTOS)[keyof typeof QUESTION_DTOS]>
  | StaffSequenceQuestionDto
  | NamesSequenceQuestionDto
  | HeardSequenceQuestionDto;
