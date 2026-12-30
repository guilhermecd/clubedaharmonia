/**
 * T9 · Armaduras de clave: writing a key signature (`keySignature`) and Pares of key signatures
 * (`keyPairs`), with the cards they are made of. Each class has the shape of its type in
 * `@clube/games` (contract.check.ts).
 */
import {
  KEY_FUNCTIONS,
  KEY_PAIRS_ASKS,
  KEY_SIGNATURE_ASKS,
  type KeyFunction,
  type KeyPairsAsk,
  type KeySignatureAsk,
  type SymbolContext,
} from '@clube/games';
import { type Clef, SCALE_MODES, type ScaleMode } from '@clube/theory';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SYMBOL_CONTEXT } from './chord.dto.js';
import { IntervalClassDto } from './interval.dto.js';
import { ChordSymbolDto, CLEFS, KeySignSymbolDto, KeyStaffDto, SpelledNameDto, oneOfBy } from './parts.dto.js';

const INDEX = { example: 0, description: 'Position in the round, from 0' };

/** A key signature as drawn on a clef. */
export class DrawnKeyDto {
  @ApiProperty({ enum: CLEFS }) readonly clef: Clef;
  @ApiProperty({ type: [KeySignSymbolDto] }) readonly signs: readonly KeySignSymbolDto[];
}

/**
 * Ponha na pauta of T9: the student writes a key signature sign by sign (nothing tells how many),
 * or confirms it empty; the answer is `{ keySigns }`, the signs written after `given`.
 */
export class KeySignatureQuestionDto {
  @ApiProperty({ enum: ['keySignature'] }) readonly kind: 'keySignature';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ enum: KEY_SIGNATURE_ASKS, description: 'build, complete or convert' }) readonly ask: KeySignatureAsk;
  @ApiProperty({ enum: CLEFS, description: 'The clef to write on' }) readonly clef: Clef;
  @ApiPropertyOptional({ type: SpelledNameDto, description: 'The scale whose key signature is asked' })
  readonly scale?: SpelledNameDto;
  @ApiPropertyOptional({ enum: SCALE_MODES, description: 'T11: the mode of the scale; without it, major' })
  readonly mode?: ScaleMode;
  @ApiPropertyOptional({ type: DrawnKeyDto, description: 'convert: the key signature on the other clef' })
  readonly source?: DrawnKeyDto;
  @ApiPropertyOptional({ type: [KeySignSymbolDto], description: 'complete: the first sign, written and fixed' })
  readonly given?: readonly KeySignSymbolDto[];
}

export class KeyCardKeyDto {
  @ApiProperty({ enum: ['key'] }) readonly kind: 'key';
  @ApiProperty({ enum: CLEFS }) readonly clef: Clef;
  @ApiProperty({ type: [KeySignSymbolDto] }) readonly signs: readonly KeySignSymbolDto[];
}
export class KeyCardCountDto {
  @ApiProperty({ enum: ['count'] }) readonly kind: 'count';
  @ApiProperty({ example: 2, description: 'A number of signs' }) readonly value: number;
}
export class KeyCardScaleDto {
  @ApiProperty({ enum: ['scale'] }) readonly kind: 'scale';
  @ApiProperty({ type: SpelledNameDto, description: 'A scale by its tonic' }) readonly tonic: SpelledNameDto;
  @ApiPropertyOptional({ enum: SCALE_MODES, description: 'T11: the mode of the scale; without it, major' })
  readonly mode?: ScaleMode;
}
export class KeyCardMarkDto {
  @ApiProperty({ enum: ['mark'] }) readonly kind: 'mark';
  @ApiProperty({ example: 2, description: 'A number written on the staff above' }) readonly value: number;
}
export class KeyCardFunctionDto {
  @ApiProperty({ enum: ['function'] }) readonly kind: 'function';
  @ApiProperty({ enum: KEY_FUNCTIONS }) readonly value: KeyFunction;
}
export class KeyCardIntervalDto {
  @ApiProperty({ enum: ['interval'] }) readonly kind: 'interval';
  @ApiProperty({ type: IntervalClassDto, description: 'T10: a class of interval' }) readonly interval: IntervalClassDto;
}
export class KeyCardSemitonesDto {
  @ApiProperty({ enum: ['semitones'] }) readonly kind: 'semitones';
  @ApiProperty({ example: 5, description: 'T10: a distance' }) readonly value: number;
}
export class KeyCardNameDto {
  @ApiProperty({ enum: ['name'] }) readonly kind: 'name';
  @ApiProperty({ type: SpelledNameDto, description: 'T12: the name of a note' }) readonly name: SpelledNameDto;
}
export class KeyCardLetterDto {
  @ApiProperty({ enum: ['letter'] }) readonly kind: 'letter';
  @ApiProperty({ type: SpelledNameDto, description: 'T12: its letter' }) readonly name: SpelledNameDto;
}
export class KeyCardSymbolDto {
  @ApiProperty({ enum: ['symbol'] }) readonly kind: 'symbol';
  @ApiProperty({ type: ChordSymbolDto, description: 'T12: a chord symbol' }) readonly symbol: ChordSymbolDto;
}
export const KEY_CARDS = {
  key: KeyCardKeyDto,
  count: KeyCardCountDto,
  scale: KeyCardScaleDto,
  mark: KeyCardMarkDto,
  function: KeyCardFunctionDto,
  interval: KeyCardIntervalDto,
  semitones: KeyCardSemitonesDto,
  name: KeyCardNameDto,
  letter: KeyCardLetterDto,
  symbol: KeyCardSymbolDto,
} as const;
export type KeyCardDto = InstanceType<(typeof KEY_CARDS)[keyof typeof KEY_CARDS]>;

/** Pares of T9: three cards linked to three (`{ pairs }`). */
export class KeyPairsQuestionDto {
  @ApiProperty({ enum: ['keyPairs'] }) readonly kind: 'keyPairs';
  @ApiProperty(INDEX) readonly index: number;
  @ApiProperty({ enum: KEY_PAIRS_ASKS }) readonly ask: KeyPairsAsk;
  @ApiProperty({ type: 'array', items: oneOfBy('kind', KEY_CARDS) }) readonly left: readonly KeyCardDto[];
  @ApiProperty({ type: 'array', items: oneOfBy('kind', KEY_CARDS) }) readonly right: readonly KeyCardDto[];
  @ApiPropertyOptional({ type: KeyStaffDto, description: 'AC03: the staff the numbers are on' })
  readonly staff?: KeyStaffDto;
  @ApiPropertyOptional(SYMBOL_CONTEXT) readonly context?: SymbolContext;
}

/** Every class of T9, for Swagger to document. */
export const KEYSIG_MODELS = [DrawnKeyDto, ...Object.values(KEY_CARDS)];
