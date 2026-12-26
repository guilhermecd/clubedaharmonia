/**
 * T7 · Tom e semitom: the questions `pitch` (Relâmpago and Ache o erro), `notePairs` (Pares) and
 * `pathSequence` (Monte a sequência), with the pieces they are made of. Each class has the shape
 * of its type in `@clube/games` (contract.check.ts).
 */
import { PITCH_ASKS, PITCH_WORDS, type PitchAsk, type PitchWord } from '@clube/games';
import { LETTERS, type Letter, PRINTED_SIGNS, type PrintedSign } from '@clube/theory';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { KeyboardDto, MeterScoreDto, PitchDto, oneOfBy } from './parts.dto.js';

const INDEX = { example: 0, description: 'Position in the round, from 0' };
const SIGN = { enum: PRINTED_SIGNS, description: 'The sign printed after the letter: none, ♯, ♭ or ♮' };
const PAIR = {
  type: [PitchDto],
  minItems: 2,
  maxItems: 2,
  description: 'Two notes, in the order they are read',
} as const satisfies { type: [typeof PitchDto]; minItems: number; maxItems: number; description: string };

/** A note as it is written on a staff: its place (letter and octave) and the sign printed before it. */
export class WrittenNoteDto {
  @ApiProperty({ enum: LETTERS }) readonly letter: Letter;
  @ApiProperty({ example: 4, description: 'Octave of the written place (Dó central = 4)' }) readonly octave: number;
  @ApiProperty(SIGN) readonly sign: PrintedSign;
  @ApiPropertyOptional({ description: 'Tied from the note before it: the same sound goes on' })
  readonly tiedFromPrevious?: boolean;
}

/** A name of T7: the letter and the sign shown after it ("Lá♭"). */
export class SpelledNameDto {
  @ApiProperty({ enum: LETTERS }) readonly letter: Letter;
  @ApiProperty(SIGN) readonly sign: PrintedSign;
}

// ---- what a question shows

export class KeysVisualDto {
  @ApiProperty({ enum: ['keys'], description: 'A keyboard with keys lit' }) readonly type: 'keys';
  @ApiProperty({ type: KeyboardDto }) readonly keyboard: KeyboardDto;
  @ApiPropertyOptional({ ...PAIR, description: 'The names of the two lit keys, when told' })
  readonly names?: readonly PitchDto[];
}
export class NamesVisualDto {
  @ApiProperty({ enum: ['names'], description: 'Two names, no keyboard' }) readonly type: 'names';
  @ApiProperty(PAIR) readonly pair: readonly PitchDto[];
}
export class StaffVisualDto {
  @ApiProperty({ enum: ['staff'], description: 'Isolated notes, each on its own small staff' }) readonly type: 'staff';
  @ApiProperty({ enum: ['treble', 'bass'] }) readonly clef: 'treble' | 'bass';
  @ApiProperty({ type: [WrittenNoteDto] }) readonly notes: readonly WrittenNoteDto[];
}
export class MeasureVisualDto {
  @ApiProperty({ enum: ['measure'], description: 'Whole bars, the note asked about outlined' })
  readonly type: 'measure';
  @ApiProperty({ type: MeterScoreDto }) readonly score: MeterScoreDto;
}
export class PathVisualDto {
  @ApiProperty({ enum: ['path'], description: 'A path of tones and semitones from a start' }) readonly type: 'path';
  @ApiProperty({ type: PitchDto }) readonly start: PitchDto;
  @ApiProperty({ type: [Number], example: [2, -1], description: 'Semitones of each step, + going up' })
  readonly steps: readonly number[];
  @ApiProperty({
    type: 'array',
    items: { allOf: [{ $ref: '#/components/schemas/PitchDto' }], nullable: true },
    description: 'The arrival of each step; null is the one asked for',
  })
  readonly names: readonly (PitchDto | null)[];
}
export const PITCH_VISUALS = {
  keys: KeysVisualDto,
  names: NamesVisualDto,
  staff: StaffVisualDto,
  measure: MeasureVisualDto,
  path: PathVisualDto,
} as const;
export type PitchVisualDto = InstanceType<(typeof PITCH_VISUALS)[keyof typeof PITCH_VISUALS]>;

// ---- what an Ache o erro card says

export class NameClaimDto {
  @ApiProperty({ enum: ['name'] }) readonly type: 'name';
  @ApiProperty({ type: SpelledNameDto }) readonly name: SpelledNameDto;
}
export class WordClaimDto {
  @ApiProperty({ enum: ['word'] }) readonly type: 'word';
  @ApiProperty({ enum: PITCH_WORDS }) readonly value: PitchWord;
}
export class NoClaimDto {
  @ApiProperty({ enum: ['none'] }) readonly type: 'none';
}
export const PITCH_CLAIMS = { name: NameClaimDto, word: WordClaimDto, none: NoClaimDto } as const;
export type PitchClaimDto = InstanceType<(typeof PITCH_CLAIMS)[keyof typeof PITCH_CLAIMS]>;

// ---- the options

export class WordPitchOptionDto {
  @ApiProperty({ enum: ['word'] }) readonly kind: 'word';
  @ApiProperty({ enum: PITCH_WORDS }) readonly value: PitchWord;
}
export class NamePitchOptionDto {
  @ApiProperty({ enum: ['name'] }) readonly kind: 'name';
  @ApiProperty({ type: SpelledNameDto }) readonly name: SpelledNameDto;
  @ApiPropertyOptional({ enum: ['above', 'below'], description: '"logo acima" or "logo abaixo" (Si♯, Dó♭)' })
  readonly register?: 'above' | 'below';
}
export class KeysPitchOptionDto {
  @ApiProperty({ enum: ['keys'] }) readonly kind: 'keys';
  @ApiProperty({ type: KeyboardDto }) readonly keyboard: KeyboardDto;
  @ApiPropertyOptional({ ...PAIR, description: 'The names of the two lit keys, when told' })
  readonly names?: readonly PitchDto[];
  @ApiPropertyOptional({
    description: 'T6: the lit key the way starts on (MIDI), drawn as an arrow to the other lit key',
  })
  readonly from?: number;
}
export class PairPitchOptionDto {
  @ApiProperty({ enum: ['pair'] }) readonly kind: 'pair';
  @ApiProperty(PAIR) readonly pair: readonly PitchDto[];
}
export class CardPitchOptionDto {
  @ApiProperty({ enum: ['card'] }) readonly kind: 'card';
  @ApiProperty({ ...oneOfBy('type', PITCH_VISUALS), description: 'What the card shows' })
  readonly visual: PitchVisualDto;
  @ApiProperty({ ...oneOfBy('type', PITCH_CLAIMS), description: 'What the card says about it' })
  readonly claim: PitchClaimDto;
}
export const PITCH_OPTIONS = {
  word: WordPitchOptionDto,
  name: NamePitchOptionDto,
  keys: KeysPitchOptionDto,
  pair: PairPitchOptionDto,
  card: CardPitchOptionDto,
} as const;
export type PitchOptionDto = InstanceType<(typeof PITCH_OPTIONS)[keyof typeof PITCH_OPTIONS]>;

// ---- the questions

/** Relâmpago and Ache o erro of T7: what is asked, what is shown and 2 or 4 options. */
export class PitchQuestionDto {
  @ApiProperty({ enum: ['pitch'] }) readonly kind: 'pitch';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ enum: PITCH_ASKS, description: 'What the question asks' }) readonly ask: PitchAsk;
  @ApiPropertyOptional({ ...oneOfBy('type', PITCH_VISUALS), description: 'What is shown above the options' })
  readonly visual?: PitchVisualDto;
  @ApiProperty({ type: 'array', items: oneOfBy('kind', PITCH_OPTIONS) }) readonly options: readonly PitchOptionDto[];
  @ApiPropertyOptional({ type: PitchDto, description: 'The note the question names ("O Fá♯ soa...")' })
  readonly note?: PitchDto;
  @ApiPropertyOptional(SIGN) readonly sign?: PrintedSign;
  @ApiPropertyOptional({ description: 'Ache o erro: four cards, one wrong' }) readonly spot?: boolean;
}

/** Pares of T7: three names linked to the three of the same pitch. */
export class NotePairsQuestionDto {
  @ApiProperty({ enum: ['notePairs'] }) readonly kind: 'notePairs';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ type: [PitchDto] }) readonly left: readonly PitchDto[];
  @ApiProperty({ type: [PitchDto] }) readonly right: readonly PitchDto[];
}

/** Monte a sequência of T7.10: the arrival of each step from a bank of names. */
export class PathSequenceQuestionDto {
  @ApiProperty({ enum: ['pathSequence'] }) readonly kind: 'pathSequence';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ type: PitchDto }) readonly start: PitchDto;
  @ApiProperty({ type: [Number], example: [2, 1], description: 'Semitones of each step, + going up' })
  readonly steps: readonly number[];
  @ApiProperty({ type: [PitchDto], description: 'One name per arrival and one more' })
  readonly cards: readonly PitchDto[];
}

/** Every class of T7, for Swagger to document. */
export const PITCH_MODELS = [
  WrittenNoteDto,
  SpelledNameDto,
  ...Object.values(PITCH_VISUALS),
  ...Object.values(PITCH_CLAIMS),
  ...Object.values(PITCH_OPTIONS),
];
