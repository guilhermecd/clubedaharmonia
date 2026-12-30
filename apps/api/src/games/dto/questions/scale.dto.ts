/**
 * T8 · Escala maior: Monte a sequência of names and of steps (`scaleSequence`), with the pieces it
 * is made of. Each class has the shape of its type in `@clube/games` (contract.check.ts).
 */
import { MOTIF_ORDERS, type MotifRule, SCALE_SEQUENCE_ASKS, type ScaleSequenceAsk } from '@clube/games';
import { type Clef, type Inversion, INVERSIONS, SCALE_MODES, type ScaleMode } from '@clube/theory';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ChordSymbolDto, CLEFS, KeyStaffDto, MeterScoreDto, PitchDto, UP_DOWN, oneOfBy } from './parts.dto.js';
import { SpelledNameDto, WrittenNoteDto } from './pitch.dto.js';

export class NameScaleItemDto {
  @ApiProperty({ enum: ['name'] }) readonly kind: 'name';
  @ApiProperty({ type: PitchDto, description: 'A name; its octave is for the sound (and the register of EM61)' })
  readonly note: PitchDto;
}
export class StepScaleItemDto {
  @ApiProperty({ enum: ['step'] }) readonly kind: 'step';
  @ApiProperty({ example: 2, description: '1 semitone, 2 a tone' }) readonly value: number;
}
export const SCALE_ITEMS = { name: NameScaleItemDto, step: StepScaleItemDto } as const;
export type ScaleItemDto = InstanceType<(typeof SCALE_ITEMS)[keyof typeof SCALE_ITEMS]>;

/** The notes to read in EM42, on a staff without names. */
export class ScaleStaffDto {
  @ApiProperty({ enum: CLEFS }) readonly clef: Clef;
  @ApiProperty({ type: [WrittenNoteDto] }) readonly notes: readonly WrittenNoteDto[];
}

/** T11 (EMN44): the conditions of a motif; every way that keeps them is right. */
export class MotifRuleDto {
  @ApiProperty({ example: 1, description: 'The degree of the given first note (8: the upper tonic)' })
  readonly from: number;
  @ApiProperty({
    type: 'array',
    items: { type: 'array', items: { type: 'number' } },
    example: [[2, 3], [3, 4], [5]],
    description: 'The degrees each empty place may have',
  })
  readonly places: readonly (readonly number[])[];
  @ApiProperty({ enum: MOTIF_ORDERS, description: 'How each place goes from the one before' })
  readonly order: MotifRule['order'];
}

/** Monte a sequência of T8: places in a row, some given, the others filled from a bank (`{ order }`). */
export class ScaleSequenceQuestionDto {
  @ApiProperty({ enum: ['scaleSequence'] }) readonly kind: 'scaleSequence';
  @ApiProperty({ example: 0, description: 'Position in the round, from 0' }) readonly index: number;
  @ApiProperty({ enum: SCALE_SEQUENCE_ASKS, description: 'What the question asks' }) readonly ask: ScaleSequenceAsk;
  @ApiPropertyOptional({ type: SpelledNameDto, description: 'The tonic of the scale' }) readonly scale?: SpelledNameDto;
  @ApiPropertyOptional({ enum: SCALE_MODES, description: 'T11: the mode of the scale; without it, major' })
  readonly mode?: ScaleMode;
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
  @ApiPropertyOptional({ example: 3, description: 'T11 (EMN29): the place of the top; after it the row goes down' })
  readonly turnsAt?: number;
  @ApiPropertyOptional({ type: MotifRuleDto, description: 'T11 (EMN44): the conditions of the empty places' })
  readonly motif?: MotifRuleDto;
  @ApiProperty({
    type: 'array',
    items: { ...oneOfBy('kind', SCALE_ITEMS), nullable: true },
    description: 'The places in order: a given item, or null to fill',
  })
  readonly slots: readonly (ScaleItemDto | null)[];
  @ApiProperty({ type: 'array', items: oneOfBy('kind', SCALE_ITEMS), description: 'The items to fill them with' })
  readonly bank: readonly ScaleItemDto[];
  @ApiProperty({ description: 'Each bank item may go to many places' }) readonly reusable: boolean;
  @ApiPropertyOptional({ description: 'EM25: the letter and the sign are chosen apart' }) readonly spelling?: boolean;
  @ApiPropertyOptional({ type: ScaleStaffDto, description: 'EM42: the written notes to read' })
  readonly staff?: ScaleStaffDto;
  @ApiPropertyOptional({ type: KeyStaffDto, description: 'T9 (AC28, AC40): a key signature and the notes to read' })
  readonly keyStaff?: KeyStaffDto;
  @ApiPropertyOptional({ type: MeterScoreDto, description: 'T9 (AC50): a bar to read' })
  readonly score?: MeterScoreDto;
  @ApiPropertyOptional({ type: [PitchDto], minItems: 2, maxItems: 2, description: 'T10 (IN08): from one to the other' })
  readonly pair?: readonly PitchDto[];
  @ApiPropertyOptional({ type: ChordSymbolDto, description: 'T12: the symbol of the triad to build' })
  readonly chord?: ChordSymbolDto;
  @ApiPropertyOptional({ enum: INVERSIONS, type: Number, description: 'T12 (TR50): the state asked for' })
  readonly inversion?: Inversion;
  @ApiPropertyOptional({ type: [Number], description: 'T12 (TR40): the bank item each empty place starts with' })
  readonly filled?: readonly number[];
}

/** Every class of T8, for Swagger to document. */
export const SCALE_MODELS = [...Object.values(SCALE_ITEMS), ScaleStaffDto, MotifRuleDto];
