import { STAGE_IDS, TRAIL_GAMES, type TrailGame, VARIANT_NAMES, type VariantName } from '@clube/games';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { questionSchema } from '../../games/dto/questions/question-unions.js';
import type { QuestionDto } from '../../games/dto/questions/questions.dto.js';

export * from './trail-outcome.dto.js';

const STAGES = [...STAGE_IDS];

/** The stages open in this environment: what the app may show and the API lets play. */
export class StageAvailabilityDto {
  @ApiProperty({
    enum: STAGES,
    isArray: true,
    example: ['T1', 'T2', 'T3', 'T4'],
    description:
      'Stages open here, in trail order; the others are "em breve". Production: only those authorized; homologação: every stage built',
  })
  stages: string[];
}
export const SUBSTAGE_PATTERN = /^T\d{1,2}\.\d{1,2}$/;

/** State of a stage on the student's map. */
export const STAGE_STATES = ['done', 'open', 'locked', 'comingSoon'] as const;
export type StageState = (typeof STAGE_STATES)[number];

/** State of a part inside a stage. `comingSoon`: its sounds are not in the app yet. */
export const SUBSTAGE_STATES = ['done', 'open', 'locked', 'comingSoon'] as const;
export type SubstageState = (typeof SUBSTAGE_STATES)[number];

export class TrailStageDto {
  @ApiProperty({ enum: STAGES, example: 'T2' })
  stage: string;

  @ApiProperty({ enum: ['A', 'B', 'C'], description: 'A sound and notes, B duration, C pitch' })
  block: string;

  @ApiProperty({ enum: STAGE_STATES })
  state: StageState;

  @ApiProperty({ description: 'Parts of the stage (0 for stages coming soon)' })
  substageCount: number;

  @ApiProperty({ description: 'Parts already finished' })
  doneCount: number;

  @ApiProperty({ nullable: true, type: Number, description: 'Number (from 1) of the part being played, if open' })
  currentNumber: number | null;

  @ApiProperty({ description: 'A teacher opened something in this stage by hand' })
  openedByTeacher: boolean;
}

export class TrailPositionDto {
  @ApiProperty({ example: 'T2' })
  stage: string;

  @ApiProperty({ description: 'Position of the stage in phase 1, from 1', example: 2 })
  stageNumber: number;

  @ApiProperty({ example: 'T2.3' })
  substage: string;

  @ApiProperty({ example: 3, description: 'Position of the part in the stage, from 1' })
  substageNumber: number;

  @ApiProperty({ example: 8 })
  substageCount: number;

  @ApiProperty({ example: 2 })
  doneCount: number;
}

/** The teacher's task for the student, as the start screen shows it ("Tarefa"). */
export class StudentAssignmentDto {
  @ApiProperty({ enum: STAGES, example: 'T2' })
  stage: string;

  @ApiProperty({ type: [String], example: ['T2.3', 'T2.4'], description: 'Parts to finish, in trail order' })
  substages: string[];

  @ApiProperty({ example: '2026-12-18', description: 'Due day (São Paulo)' })
  dueDate: string;

  @ApiProperty({ nullable: true, type: String, example: 'Ana', description: 'Name of the teacher who gave it' })
  teacherName: string | null;

  @ApiProperty({ example: 2, description: 'Parts of the task already finished' })
  doneCount: number;
}

export class TrailDto {
  @ApiProperty({ type: [TrailStageDto], description: 'The 12 stages of phase 1, in order' })
  stages: TrailStageDto[];

  @ApiProperty({
    type: StudentAssignmentDto,
    nullable: true,
    description: "The teacher's running task for this student, newest first; null without one",
  })
  assignment: StudentAssignmentDto | null;

  @ApiProperty({
    type: TrailPositionDto,
    nullable: true,
    description: 'First open stage and its current part; null when nothing is open',
  })
  current: TrailPositionDto | null;
}

export class SubstageDto {
  @ApiProperty({ example: 'T2.3' })
  substage: string;

  @ApiProperty({ example: 3, description: 'Position in the stage, from 1' })
  number: number;

  @ApiProperty({ enum: TRAIL_GAMES })
  game: TrailGame;

  @ApiProperty({ enum: SUBSTAGE_STATES })
  state: SubstageState;

  @ApiProperty({ example: 3 })
  levels: number;

  @ApiProperty({ example: 2, description: 'Level being played (the last one once done)' })
  level: number;

  @ApiProperty({ description: 'Good rounds on the last level so far' })
  goodRounds: number;

  @ApiProperty({ example: 2, description: 'Good rounds the last level needs (3 on the closing review)' })
  roundsNeeded: number;

  @ApiProperty({ description: 'The part has an example card' })
  hasCard: boolean;

  @ApiProperty({ description: 'The student has already seen the card' })
  cardSeen: boolean;

  @ApiProperty({ description: 'The game of this part is already in the app' })
  playable: boolean;

  @ApiProperty({ description: 'A teacher opened this part by hand' })
  openedByTeacher: boolean;
}

export class StageDetailDto {
  @ApiProperty({ example: 'T2' })
  stage: string;

  @ApiProperty({ example: 2 })
  stageNumber: number;

  @ApiProperty({ enum: STAGE_STATES })
  state: StageState;

  @ApiProperty({ type: [SubstageDto] })
  substages: SubstageDto[];
}

export class StartTrailRoundDto {
  @ApiProperty({ example: 'T3.1', description: 'Part to play; the API picks the level' })
  @IsString()
  @Matches(SUBSTAGE_PATTERN)
  substage: string;

  @ApiPropertyOptional({ description: 'The student has just seen the example card' })
  @IsOptional()
  @IsBoolean()
  cardSeen?: boolean;
}

export class StartTrialRoundDto {
  @ApiProperty({ example: 'T2.3', description: 'Part to try' })
  @IsString()
  @Matches(SUBSTAGE_PATTERN)
  substage: string;

  @ApiProperty({ example: 1, minimum: 1, description: 'Level to try, from 1 to the last of the part' })
  @IsInt()
  @Min(1)
  level: number;

  @ApiPropertyOptional({
    example: 12345,
    minimum: 1,
    maximum: 2147483647,
    description:
      'Fixed seed, to play a known round again (tests and checks). Only where every built stage is open (STAGE_AVAILABILITY=implemented: homologação, development); never in production nor on student rounds',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  seed?: number;

  @ApiPropertyOptional({
    enum: VARIANT_NAMES,
    example: 'B',
    description:
      'A level played in variants (T5-O19: A, B, C): the one to try. Without it, A. Only chooses the recipe; no good round is recorded',
  })
  @IsOptional()
  @IsIn(VARIANT_NAMES)
  variant?: VariantName;
}

/**
 * A trail round as the device sees it: no right answers and no seed (with the seed, the shared
 * game rules would give the answers away). Each answer is graded by the API.
 */
export class TrailRoundDto {
  @ApiProperty({ format: 'uuid', description: 'Game session: send the answers to /games/sessions/{id}/answers' })
  sessionId: string;

  @ApiProperty({ example: 'T3' })
  stage: string;

  @ApiProperty({ example: 'T3.1' })
  substage: string;

  @ApiProperty({ enum: TRAIL_GAMES })
  game: TrailGame;

  @ApiProperty({ example: 1 })
  level: number;

  @ApiProperty({ example: 1 })
  levels: number;

  @ApiProperty({ type: 'array', items: questionSchema(), description: 'The 10 questions, without their answers' })
  questions: readonly QuestionDto[];
}

export class UnlockTrailDto {
  @ApiPropertyOptional({ enum: STAGES, description: 'Open a whole stage (its first part). Give this or substage' })
  @IsOptional()
  @IsIn(STAGES)
  stage?: string;

  @ApiPropertyOptional({ example: 'T2.3', description: 'Open one part. Give this or stage' })
  @IsOptional()
  @IsString()
  @Matches(SUBSTAGE_PATTERN)
  substage?: string;

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    description: 'Students to open it for; leave out to open it for the whole class',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @IsUUID('4', { each: true })
  studentIds?: string[];
}

export class ReleaseTrailDto {
  @ApiProperty({ type: [String], example: ['T2.1', 'T2.2'], description: 'Parts to release or close, in one go' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @IsString({ each: true })
  @Matches(SUBSTAGE_PATTERN, { each: true })
  substages: string[];

  @ApiProperty({ description: 'true: open to the whole class; false: close' })
  @IsBoolean()
  released: boolean;
}

export class ReleasedPartsDto {
  @ApiProperty({ type: [String], description: 'Every part released to the class now, in trail order' })
  substages: string[];
}

export class UnlockResultDto {
  @ApiProperty({ description: 'Students for whom the part was opened now (already open ones are not counted)' })
  opened: number;
}

/** A stamp: a part the student finished by the trail rule, in the current class. */
export class StampDto {
  @ApiProperty({ example: 'T2' })
  stage: string;

  @ApiProperty({ example: 'T2.3' })
  substage: string;

  @ApiProperty({ example: '2026-12-12', description: 'Day the part was finished (São Paulo)' })
  earnedOn: string;
}

/** The special sticker of a stage: every ready part of it finished by the trail rule. */
export class StageStampDto {
  @ApiProperty({ example: 'T2' })
  stage: string;

  @ApiProperty({ example: '2026-12-12', description: 'Day the last part of the stage was finished (São Paulo)' })
  earnedOn: string;
}

/** The student's stamps, in trail order: only the ones they have. */
export class StampsDto {
  @ApiProperty({ type: [StampDto], description: 'One per part finished by the trail rule' })
  stamps: StampDto[];

  @ApiProperty({ type: [StageStampDto], description: 'One per stage done, read from its parts (nothing saved apart)' })
  stages: StageStampDto[];
}
