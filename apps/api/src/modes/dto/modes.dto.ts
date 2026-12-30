import { PRACTICE_GAMES, STAGE_IDS } from '@clube/games';
import { LETTERS, type Letter, PRINTED_SIGNS, type PrintedSign } from '@clube/theory';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, Matches, ValidateIf } from 'class-validator';
import { SUBSTAGE_PATTERN } from '../../trail/dto/trail.dto.js';
import { questionSchema } from '../../games/dto/questions/question-unions.js';
import type { QuestionDto } from '../../games/dto/questions/questions.dto.js';
import { PlacedNoteDto } from '../../games/dto/answer.dto.js';
import { KeySignSymbolDto } from '../../games/dto/questions/parts.dto.js';

const STAGES = [...STAGE_IDS];
const GAMES = [...PRACTICE_GAMES];

/** Why a game of Treino livre cannot be chosen. */
export const PRACTICE_BLOCKED = ['notInStage', 'notOpenYet'] as const;

export class PracticeGameDto {
  @ApiProperty({ enum: GAMES })
  game: string;

  @ApiProperty()
  available: boolean;

  @ApiProperty({
    enum: PRACTICE_BLOCKED,
    nullable: true,
    type: String,
    description: 'notInStage: the stage has no part with this game; notOpenYet: none of them is open yet',
  })
  blocked: (typeof PRACTICE_BLOCKED)[number] | null;
}

export class PracticeStageDto {
  @ApiProperty({ enum: STAGES })
  stage: string;

  @ApiProperty({ description: 'The student has opened at least one part of it' })
  open: boolean;

  @ApiProperty({ type: [PracticeGameDto] })
  games: PracticeGameDto[];

  @ApiProperty({
    type: [String],
    example: ['T1.1', 'T1.2'],
    description: 'The parts of the stage the student has opened and the app can play, to train one alone',
  })
  parts: string[];
}

export class PracticeOptionsDto {
  @ApiProperty({ type: [PracticeStageDto] })
  stages: PracticeStageDto[];
}

export class StartPracticeDto {
  @ApiProperty({ enum: STAGES, example: 'T2' })
  @IsIn(STAGES)
  stage: string;

  @ApiPropertyOptional({
    enum: GAMES,
    example: 'find',
    description: 'The game, for a round of the whole stage; not with substage (a part plays its own games)',
  })
  @ValidateIf((dto: StartPracticeDto) => dto.substage === undefined || dto.game !== undefined)
  @IsIn(GAMES)
  game?: string;

  @ApiPropertyOptional({
    example: 'T1.6',
    description:
      'One part of the stage, open to the student, to train alone, at every level reached (all for a part done)',
  })
  @IsOptional()
  @Matches(SUBSTAGE_PATTERN)
  substage?: string;
}

export class ChallengePlayedDto {
  @ApiProperty()
  correctCount: number;

  @ApiProperty({ example: 10 })
  total: number;

  @ApiProperty({ description: 'False when the round was left before the end' })
  finished: boolean;

  @ApiProperty({ nullable: true, type: Number })
  durationSeconds: number | null;

  @ApiProperty({
    description: 'Left before the end and can be taken up again today (`GET /games/sessions/resumable`)',
  })
  canResume: boolean;
}

export class DailyChallengeDto {
  @ApiProperty({ example: '2026-12-14', description: 'Day in São Paulo' })
  date: string;

  @ApiProperty({ nullable: true, type: String, example: 'T2.5', description: 'Null when there is no part to ask yet' })
  substage: string | null;

  @ApiProperty({ nullable: true, type: String, example: 'lightning' })
  game: string | null;

  @ApiProperty({ example: 10 })
  questionCount: number;

  @ApiProperty({ description: 'Classmates who finished it today (not counting the student)' })
  classmatesPlayed: number;

  @ApiProperty({ type: ChallengePlayedDto, nullable: true, description: "The student's try today, if any" })
  played: ChallengePlayedDto | null;
}

/**
 * An answer as stored: the option chosen, the keys tapped, the place on the staff, the pairs
 * linked, the names in order, the cards or arrows in order (T1) or the options chosen together
 * (T1, X2). One of them, as `TrailAnswer` of `@clube/games`; flat, like the answer sent.
 */
export class StoredAnswerDto {
  @ApiPropertyOptional()
  readonly optionIndex?: number;

  @ApiPropertyOptional({ type: [Number] })
  readonly keys?: readonly number[];

  @ApiPropertyOptional()
  readonly step?: number;

  @ApiPropertyOptional({ enum: PRINTED_SIGNS, description: 'T7 (P4): the sign written with the place' })
  readonly sign?: PrintedSign;

  @ApiPropertyOptional({ type: [Number] })
  readonly pairs?: readonly number[];

  @ApiPropertyOptional({ enum: LETTERS, isArray: true })
  readonly names?: readonly Letter[];

  @ApiPropertyOptional({ type: [Number], description: 'T1 v2.0: the card or arrow in each place' })
  readonly order?: readonly number[];

  @ApiPropertyOptional({ type: [Number], description: 'T1 v2.0 (X2), T9 (AC05): the options chosen together' })
  readonly optionIndexes?: readonly number[];

  @ApiPropertyOptional({ type: [Number], description: 'T9 (AC45): the place of each note written, in order' })
  readonly steps?: readonly number[];

  @ApiPropertyOptional({ type: [KeySignSymbolDto], description: 'T9: the signs of a key signature written' })
  readonly keySigns?: readonly KeySignSymbolDto[];

  @ApiPropertyOptional({ type: [PlacedNoteDto], description: 'T12: the notes of a chord written, in any order' })
  readonly notes?: readonly PlacedNoteDto[];
}

export class ReviewItemDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'T2' })
  stage: string;

  @ApiProperty({ example: 'T2.3' })
  substage: string;

  @ApiProperty({ enum: ['trail', 'free_practice', 'daily_challenge', 'review', 'assignment'] })
  source: string;

  @ApiProperty({ ...questionSchema(), description: 'The question missed, as it was asked' })
  question: QuestionDto;

  @ApiProperty({ type: StoredAnswerDto, description: 'The right answer (the subject to train)' })
  rightAnswer: StoredAnswerDto;

  @ApiProperty({ type: StoredAnswerDto, description: 'The last wrong answer' })
  lastAnswer: StoredAnswerDto;

  @ApiProperty({ example: 2 })
  misses: number;

  @ApiProperty({ example: 1, description: 'Right answers in the Revisão (2 take it off)' })
  hits: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 3,
    description:
      'Ouça e responda: the subject is the part at this level (the right answer changes at every draw); null when the subject is a note',
  })
  level: number | null;

  @ApiProperty({
    type: [String],
    nullable: true,
    example: ['piano', 'voice'],
    description: 'T1.6: the two instruments mixed up; null otherwise',
  })
  pair: string[] | null;
}

export class StartReviewDto {
  @ApiPropertyOptional({ description: 'true: leaves out the errors that need sound (the sound of the app is off)' })
  @IsOptional()
  @IsBoolean()
  withoutSound?: boolean;
}

export class ReviewListDto {
  @ApiProperty({ type: [ReviewItemDto], description: 'Errors still to train, most missed first' })
  items: ReviewItemDto[];
}

export class StudentSummaryDto {
  @ApiProperty({
    type: [Boolean],
    minItems: 7,
    maxItems: 7,
    example: [true, false, true, false, false, false, false],
    description:
      'This week, Monday to Sunday (São Paulo days): true on a day with at least one finished round, of any path and grade',
  })
  weekDays: boolean[];

  @ApiProperty({ example: 6, description: 'Errors on the Revisão list' })
  reviewCount: number;
}
