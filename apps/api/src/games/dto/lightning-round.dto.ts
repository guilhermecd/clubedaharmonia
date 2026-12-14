import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { TrailOutcomeDto } from '../../trail/dto/trail-outcome.dto.js';

/** Stages the Lightning game can play for now. */
export const LIGHTNING_STAGES = ['T3'] as const;
export type LightningStage = (typeof LIGHTNING_STAGES)[number];

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

export class CreateLightningRoundDto {
  @ApiProperty({
    enum: LIGHTNING_STAGES,
    example: 'T3',
    description: 'Stage of the trail (T3: read a note on the treble clef)',
  })
  @IsIn(LIGHTNING_STAGES)
  stage: LightningStage;
}

export class NoteDto {
  @ApiProperty({ enum: LETTERS, example: 'A' })
  letter: string;

  @ApiProperty({ minimum: -2, maximum: 2, example: 0, description: '-1 = flat, 0 = natural, 1 = sharp' })
  accidental: number;
}

export class PitchedNoteDto extends NoteDto {
  @ApiProperty({ example: 4, description: 'Scientific pitch octave: middle C is C4' })
  octave: number;
}

export class LightningQuestionDto {
  @ApiProperty({ example: 0, description: 'Position in the round, from 0' })
  index: number;

  @ApiProperty({ type: PitchedNoteDto, description: 'Note drawn on the staff' })
  note: PitchedNoteDto;

  @ApiProperty({ type: [NoteDto], description: 'Four note names in scale order' })
  options: NoteDto[];
}

/**
 * A round as the device sees it: no right answers and no seed (with the seed, the shared
 * game rules would give the answers away). Each answer is graded by the API.
 */
export class LightningRoundDto {
  @ApiProperty({ format: 'uuid', description: 'Game session: send the answers to /games/sessions/{id}/answers' })
  sessionId: string;

  @ApiProperty({ example: 'T3', enum: LIGHTNING_STAGES })
  stage: LightningStage;

  @ApiProperty({ type: [LightningQuestionDto] })
  questions: LightningQuestionDto[];
}

export class SubmitAnswerDto {
  @ApiProperty({ minimum: 0, maximum: 9, example: 0, description: 'Question being answered, from 0, in order' })
  @IsInt()
  @Min(0)
  @Max(9)
  position: number;

  @ApiPropertyOptional({
    minimum: 0,
    maximum: 3,
    example: 2,
    description: 'Questions with options (staff, name): the option the student chose',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(3)
  optionIndex?: number;

  @ApiPropertyOptional({
    type: [Number],
    example: [60, 72],
    description: 'Keyboard questions (find): the keys tapped, in order (MIDI numbers)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(3)
  @IsInt({ each: true })
  @Min(21, { each: true })
  @Max(108, { each: true })
  keys?: number[];

  @ApiProperty({ required: false, minimum: 0, example: 2400, description: 'Time to answer, in milliseconds' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(3_600_000)
  timeMs?: number;
}

export class AnswerResultDto {
  @ApiProperty({ description: 'True only for ✓; a partial answer (~) does not count as right' })
  isCorrect: boolean;

  @ApiProperty({ enum: ['correct', 'partial', 'wrong'], description: '✓, ~ (some of the keys asked for) or ✗' })
  result: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 3, description: 'Questions with options: the right option' })
  correctIndex?: number;

  @ApiPropertyOptional({
    type: [Number],
    description: 'Keyboard questions: the right keys (a group question: the group to find)',
  })
  correctKeys?: number[];

  @ApiProperty({ description: 'True after the last answer: the round is closed' })
  finished: boolean;

  @ApiProperty({ minimum: 0, maximum: 10, description: 'Right answers so far in this round' })
  correctCount: number;

  @ApiProperty({
    type: TrailOutcomeDto,
    required: false,
    description: 'Only after the last answer of a trail round: what the round did in the trail',
  })
  trail?: TrailOutcomeDto;
}
