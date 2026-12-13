import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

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

  @ApiProperty({ minimum: 0, maximum: 3, description: 'Index of the right option' })
  correctIndex: number;
}

export class LightningRoundDto {
  @ApiProperty({ example: 'T3', enum: LIGHTNING_STAGES })
  stage: LightningStage;

  @ApiProperty({ example: 123456789, description: 'Seed that redraws exactly this round' })
  seed: number;

  @ApiProperty({ type: [LightningQuestionDto] })
  questions: LightningQuestionDto[];
}
