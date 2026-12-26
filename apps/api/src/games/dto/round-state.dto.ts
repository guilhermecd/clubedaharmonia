import { PRACTICE_GAMES, STAGE_IDS } from '@clube/games';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Min } from 'class-validator';
import { SUBSTAGE_PATTERN } from '../../trail/dto/trail.dto.js';
import { StoredAnswerDto } from '../../modes/dto/modes.dto.js';
import { AnswerResultDto } from './answer.dto.js';
import { MixedQuestionDto } from './mixed-round.dto.js';

/** The flows a round can be taken up again in (`trial`: a teacher trying a level). */
export const ROUND_FLOWS = ['trail', 'trial', 'free_practice', 'review', 'daily_challenge'] as const;
export type RoundFlow = (typeof ROUND_FLOWS)[number];

/** Whether a round goes on: `closed` cannot take answers any more (it counts as abandoned). */
export const ROUND_STATUSES = ['open', 'finished', 'closed'] as const;
export type RoundStatus = (typeof ROUND_STATUSES)[number];

export class ResumableRoundQueryDto {
  @ApiProperty({
    enum: ROUND_FLOWS,
    description:
      'trail (give substage), trial (teacher; give substage and level), free_practice (give stage and game, or the substage of a round of one part), review, daily_challenge',
  })
  @IsIn(ROUND_FLOWS)
  flow: RoundFlow;

  @ApiPropertyOptional({ example: 'T2.3' })
  @IsOptional()
  @IsString()
  @Matches(SUBSTAGE_PATTERN)
  substage?: string;

  @ApiPropertyOptional({ example: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  level?: number;

  @ApiPropertyOptional({ enum: [...STAGE_IDS], example: 'T2' })
  @IsOptional()
  @IsIn([...STAGE_IDS])
  stage?: string;

  @ApiPropertyOptional({ enum: [...PRACTICE_GAMES], example: 'find' })
  @IsOptional()
  @IsIn([...PRACTICE_GAMES])
  game?: string;
}

/** An answer recorded in a round, with its grade. */
export class RecordedAnswerDto {
  @ApiProperty({ minimum: 0, maximum: 9 })
  position: number;

  @ApiProperty({ type: StoredAnswerDto, description: 'The answer as it was sent' })
  answer: StoredAnswerDto;

  @ApiProperty({
    type: AnswerResultDto,
    description: 'The grade as recorded; never the trail outcome (the round moved the trail once, when graded)',
  })
  grade: AnswerResultDto;
}

/** A round as the API keeps it: its questions without the answers, and the answers recorded. */
export class RoundStateDto {
  @ApiProperty({ format: 'uuid' })
  sessionId: string;

  @ApiProperty({ enum: ROUND_FLOWS })
  flow: RoundFlow;

  @ApiProperty({
    enum: ROUND_STATUSES,
    description: 'open: answers go on from `answers.length`; finished; closed: no more answers (counts as abandoned)',
  })
  status: RoundStatus;

  @ApiProperty({ nullable: true, type: Number, description: 'Trail and trial rounds: the level played' })
  level: number | null;

  @ApiProperty({ type: [MixedQuestionDto], description: 'The questions, without their answers, each with its part' })
  questions: MixedQuestionDto[];

  @ApiProperty({ type: [RecordedAnswerDto], description: 'The answers recorded, in order (0, 1, ...)' })
  answers: RecordedAnswerDto[];
}

export class ResumableRoundDto {
  @ApiProperty({
    type: RoundStateDto,
    nullable: true,
    description: 'The round of this flow that can be taken up again, or null (open a new one)',
  })
  round: RoundStateDto | null;
}
