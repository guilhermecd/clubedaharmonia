/**
 * T8 · Escala maior: Monte a sequência of names and of steps (`scaleSequence`), with the pieces it
 * is made of. Each class has the shape of its type in `@clube/games` (contract.check.ts).
 */
import { SCALE_SEQUENCE_ASKS, type ScaleSequenceAsk } from '@clube/games';
import { type Clef } from '@clube/theory';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CLEFS, KeyStaffDto, MeterScoreDto, PitchDto, UP_DOWN, oneOfBy } from './parts.dto.js';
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

/** Monte a sequência of T8: places in a row, some given, the others filled from a bank (`{ order }`). */
export class ScaleSequenceQuestionDto {
  @ApiProperty({ enum: ['scaleSequence'] }) readonly kind: 'scaleSequence';
  @ApiProperty({ example: 0, description: 'Position in the round, from 0' }) readonly index: number;
  @ApiProperty({ enum: SCALE_SEQUENCE_ASKS, description: 'What the question asks' }) readonly ask: ScaleSequenceAsk;
  @ApiPropertyOptional({ type: SpelledNameDto, description: 'The tonic of the scale' }) readonly scale?: SpelledNameDto;
  @ApiProperty({ enum: UP_DOWN }) readonly direction: 'up' | 'down';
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
}

/** Every class of T8, for Swagger to document. */
export const SCALE_MODELS = [...Object.values(SCALE_ITEMS), ScaleStaffDto];
