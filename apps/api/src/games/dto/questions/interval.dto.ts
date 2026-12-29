/**
 * T10 · Intervalos: the question `noteInterval` (Relâmpago and Ache o erro), with the pieces it is
 * made of, and the prompts and cards other games gained. Each class has the shape of its type in
 * `@clube/games` (contract.check.ts).
 */
import { INTERVAL_ASKS, INTERVAL_WORDS, type IntervalAsk, type IntervalWord } from '@clube/games';
import { type Clef, INTERVAL_QUALITIES, type Quality, SCALE_MODES, type ScaleMode } from '@clube/theory';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CLEFS, KeyboardDto, MeterScoreDto, PitchDto, SpelledNameDto, UP_DOWN, oneOfBy } from './parts.dto.js';

const INDEX = { example: 0, description: 'Position in the round, from 0' };
const PAIR = {
  type: [PitchDto],
  minItems: 2,
  maxItems: 2,
  description: 'Two notes, in the order they are played (the octave is never shown as a number)',
} as const satisfies { type: [typeof PitchDto]; minItems: number; maxItems: number; description: string };

/** A class of interval: "3ª menor" is `{ number: 3, quality: 'minor' }`. */
export class IntervalClassDto {
  @ApiProperty({ example: 3, minimum: 1, maximum: 8 }) readonly number: number;
  @ApiProperty({ enum: INTERVAL_QUALITIES, example: 'minor' }) readonly quality: Quality;
}

// ---- what a question shows

export class IntervalNamesVisualDto {
  @ApiProperty({ enum: ['names'], description: 'Two names' }) readonly type: 'names';
  @ApiProperty(PAIR) readonly pair: readonly PitchDto[];
}
export class IntervalStaffVisualDto {
  @ApiProperty({ enum: ['staff'], description: 'Two whole notes on one staff, no bar' }) readonly type: 'staff';
  @ApiProperty({ enum: CLEFS }) readonly clef: Clef;
  @ApiProperty(PAIR) readonly pair: readonly PitchDto[];
  @ApiPropertyOptional({ description: 'Both in the same instant (a harmonic interval)' }) readonly together?: boolean;
}
export class IntervalPairsVisualDto {
  @ApiProperty({ enum: ['pairs'], description: 'Two pairs of names to compare' }) readonly type: 'pairs';
  @ApiProperty({
    type: 'array',
    items: { type: 'array', items: { $ref: '#/components/schemas/PitchDto' } },
    minItems: 2,
    maxItems: 2,
    description: 'The two pairs, both from the same note',
  })
  readonly pairs: readonly (readonly PitchDto[])[];
}
export class IntervalKeysVisualDto {
  @ApiProperty({ enum: ['keys'], description: 'Two keys of a keyboard' }) readonly type: 'keys';
  @ApiProperty({ type: KeyboardDto }) readonly keyboard: KeyboardDto;
  @ApiProperty({ example: 60, description: 'The key it starts on (MIDI)' }) readonly from: number;
  @ApiProperty({ example: 65, description: 'The key it arrives at (MIDI)' }) readonly to: number;
}
export class IntervalScaleVisualDto {
  @ApiProperty({ enum: ['scale'], description: 'A scale from tonic to tonic, two places marked' })
  readonly type: 'scale';
  @ApiProperty({ type: SpelledNameDto }) readonly tonic: SpelledNameDto;
  @ApiPropertyOptional({ enum: SCALE_MODES, description: 'T11: the mode of the scale; without it, major' })
  readonly mode?: ScaleMode;
  @ApiProperty({ type: [PitchDto] }) readonly notes: readonly PitchDto[];
  @ApiProperty({ example: 0, description: 'The place the interval starts on, from 0' }) readonly from: number;
  @ApiProperty({ example: 6, description: 'The place it arrives at, from 0' }) readonly to: number;
}
export class IntervalMeasureVisualDto {
  @ApiProperty({ enum: ['measure'], description: 'Whole bars, the two notes outlined together (`pair`)' })
  readonly type: 'measure';
  @ApiProperty({ type: MeterScoreDto }) readonly score: MeterScoreDto;
}
export class IntervalClassVisualDto {
  @ApiProperty({ enum: ['class'], description: 'A class alone' }) readonly type: 'class';
  @ApiProperty({ type: IntervalClassDto }) readonly interval: IntervalClassDto;
}
export class IntervalNumberVisualDto {
  @ApiProperty({ enum: ['number'], description: 'A number alone' }) readonly type: 'number';
  @ApiProperty({ example: 6 }) readonly value: number;
}
export class IntervalSemitonesVisualDto {
  @ApiProperty({ enum: ['semitones'], description: 'A distance alone' }) readonly type: 'semitones';
  @ApiProperty({ example: 7 }) readonly value: number;
}
export class IntervalOrderVisualDto {
  @ApiProperty({ enum: ['order'], description: 'A class to play from a note' }) readonly type: 'order';
  @ApiProperty({ type: PitchDto }) readonly from: PitchDto;
  @ApiProperty({ type: IntervalClassDto }) readonly interval: IntervalClassDto;
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
}
export class IntervalChangeVisualDto {
  @ApiProperty({ enum: ['change'], description: 'A pair whose arrival moves one semitone, its name kept' })
  readonly type: 'change';
  @ApiProperty(PAIR) readonly pair: readonly PitchDto[];
  @ApiProperty({ example: -1, description: '1 up or -1 down' }) readonly semitones: number;
}
export class IntervalRespellVisualDto {
  @ApiProperty({ enum: ['respell'], description: 'A pair whose arrival takes another name, its sound kept' })
  readonly type: 'respell';
  @ApiProperty(PAIR) readonly pair: readonly PitchDto[];
  @ApiProperty({ type: IntervalClassDto, description: 'The class to write' }) readonly interval: IntervalClassDto;
}
export const INTERVAL_VISUALS = {
  names: IntervalNamesVisualDto,
  staff: IntervalStaffVisualDto,
  pairs: IntervalPairsVisualDto,
  keys: IntervalKeysVisualDto,
  scale: IntervalScaleVisualDto,
  measure: IntervalMeasureVisualDto,
  class: IntervalClassVisualDto,
  number: IntervalNumberVisualDto,
  semitones: IntervalSemitonesVisualDto,
  order: IntervalOrderVisualDto,
  change: IntervalChangeVisualDto,
  respell: IntervalRespellVisualDto,
} as const;
export type IntervalVisualDto = InstanceType<(typeof INTERVAL_VISUALS)[keyof typeof INTERVAL_VISUALS]>;

// ---- what an Ache o erro card says

export class NumberIntervalClaimDto {
  @ApiProperty({ enum: ['number'] }) readonly type: 'number';
  @ApiProperty({ example: 5 }) readonly value: number;
}
export class ClassIntervalClaimDto {
  @ApiProperty({ enum: ['class'] }) readonly type: 'class';
  @ApiProperty({ type: IntervalClassDto }) readonly interval: IntervalClassDto;
}
export class AskedIntervalClaimDto {
  @ApiProperty({ enum: ['asked'], description: 'The request the pair was written for' }) readonly type: 'asked';
  @ApiProperty({ type: IntervalClassDto }) readonly interval: IntervalClassDto;
}
export class InversionIntervalClaimDto {
  @ApiProperty({ enum: ['inversion'] }) readonly type: 'inversion';
  @ApiProperty({ type: IntervalClassDto }) readonly from: IntervalClassDto;
  @ApiProperty({ type: IntervalClassDto }) readonly to: IntervalClassDto;
}
export class HeardIntervalClaimDto {
  @ApiProperty({ enum: ['heard'], description: 'What a heard distance says of the spelling' }) readonly type: 'heard';
  @ApiProperty({ example: 6 }) readonly semitones: number;
  @ApiProperty({ type: IntervalClassDto }) readonly interval: IntervalClassDto;
  @ApiProperty({ description: '"proves it is" or "may be"' }) readonly proves: boolean;
}
export const INTERVAL_CLAIMS = {
  number: NumberIntervalClaimDto,
  class: ClassIntervalClaimDto,
  asked: AskedIntervalClaimDto,
  inversion: InversionIntervalClaimDto,
  heard: HeardIntervalClaimDto,
} as const;
export type IntervalClaimDto = InstanceType<(typeof INTERVAL_CLAIMS)[keyof typeof INTERVAL_CLAIMS]>;

// ---- the options

export class WordIntervalOptionDto {
  @ApiProperty({ enum: ['word'] }) readonly kind: 'word';
  @ApiProperty({ enum: INTERVAL_WORDS }) readonly value: IntervalWord;
}
export class NumberIntervalOptionDto {
  @ApiProperty({ enum: ['number'] }) readonly kind: 'number';
  @ApiProperty({ example: 3 }) readonly value: number;
}
export class SemitonesIntervalOptionDto {
  @ApiProperty({ enum: ['semitones'] }) readonly kind: 'semitones';
  @ApiProperty({ example: 5 }) readonly value: number;
}
export class TonesIntervalOptionDto {
  @ApiProperty({ enum: ['tones'] }) readonly kind: 'tones';
  @ApiProperty({ example: 7, description: 'Semitones, shown as tones and semitones' }) readonly value: number;
}
export class SizeIntervalOptionDto {
  @ApiProperty({ enum: ['size'] }) readonly kind: 'size';
  @ApiProperty({ example: 3 }) readonly number: number;
  @ApiProperty({ example: 3 }) readonly semitones: number;
}
export class ClassIntervalOptionDto {
  @ApiProperty({ enum: ['class'] }) readonly kind: 'class';
  @ApiProperty({ type: IntervalClassDto }) readonly interval: IntervalClassDto;
  @ApiPropertyOptional({ example: 3, description: 'T11: the class told with its distance' })
  readonly semitones?: number;
}
export class NotPerfectIntervalOptionDto {
  @ApiProperty({ enum: ['notPerfect'], description: 'The number, but not perfect' }) readonly kind: 'notPerfect';
  @ApiProperty({ example: 4 }) readonly number: number;
}
export class WayIntervalOptionDto {
  @ApiProperty({ enum: ['way'] }) readonly kind: 'way';
  @ApiProperty({ example: 6 }) readonly semitones: number;
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
}
export class NameIntervalOptionDto {
  @ApiProperty({ enum: ['name'] }) readonly kind: 'name';
  @ApiProperty({ type: SpelledNameDto }) readonly name: SpelledNameDto;
}
export class PairIntervalOptionDto {
  @ApiProperty({ enum: ['pair'] }) readonly kind: 'pair';
  @ApiProperty(PAIR) readonly pair: readonly PitchDto[];
  @ApiPropertyOptional({ enum: CLEFS, description: 'On a small staff of this clef; without it, by names' })
  readonly clef?: Clef;
}
export class CardIntervalOptionDto {
  @ApiProperty({ enum: ['card'] }) readonly kind: 'card';
  @ApiPropertyOptional(oneOfBy('type', INTERVAL_VISUALS)) readonly visual?: IntervalVisualDto;
  @ApiProperty(oneOfBy('type', INTERVAL_CLAIMS)) readonly claim: IntervalClaimDto;
}
export const INTERVAL_OPTIONS = {
  word: WordIntervalOptionDto,
  number: NumberIntervalOptionDto,
  semitones: SemitonesIntervalOptionDto,
  tones: TonesIntervalOptionDto,
  size: SizeIntervalOptionDto,
  class: ClassIntervalOptionDto,
  notPerfect: NotPerfectIntervalOptionDto,
  way: WayIntervalOptionDto,
  name: NameIntervalOptionDto,
  pair: PairIntervalOptionDto,
  card: CardIntervalOptionDto,
} as const;
export type IntervalOptionDto = InstanceType<(typeof INTERVAL_OPTIONS)[keyof typeof INTERVAL_OPTIONS]>;

/** Relâmpago and Ache o erro of T10: what is asked, what is shown and 2 to 4 options. */
export class IntervalQuestionDto {
  @ApiProperty({ enum: ['noteInterval'] }) readonly kind: 'noteInterval';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ enum: INTERVAL_ASKS, description: 'What the question asks' }) readonly ask: IntervalAsk;
  @ApiPropertyOptional({ ...oneOfBy('type', INTERVAL_VISUALS), description: 'What is shown above the options' })
  readonly visual?: IntervalVisualDto;
  @ApiProperty({ type: 'array', items: oneOfBy('kind', INTERVAL_OPTIONS) })
  readonly options: readonly IntervalOptionDto[];
  @ApiPropertyOptional({ example: 4, description: 'The number asked for (IN09)' }) readonly number?: number;
  @ApiPropertyOptional({ type: IntervalClassDto, description: 'The class asked for (IN20, IN26)' })
  readonly interval?: IntervalClassDto;
  @ApiPropertyOptional({ example: 7, description: 'The degree the tonic goes to (IN29, IN74)' })
  readonly degree?: number;
  @ApiPropertyOptional({ example: 7, description: 'T11: the degree the interval goes to' }) readonly toDegree?: number;
  @ApiPropertyOptional({ description: 'Ache o erro: four cards, one wrong' }) readonly spot?: boolean;
}

/** Every class of T10, for Swagger to document. */
export const INTERVAL_MODELS = [
  IntervalClassDto,
  ...Object.values(INTERVAL_VISUALS),
  ...Object.values(INTERVAL_CLAIMS),
  ...Object.values(INTERVAL_OPTIONS),
];
