import { STAGE_IDS } from '@clube/games';
import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
} from 'class-validator';
import { ReviewItemDto } from '../../modes/dto/modes.dto.js';

const STAGES = [...STAGE_IDS];
const SUBSTAGE_PATTERN = /^T\d{1,2}\.\d{1,2}$/;

// ---- Passar tarefa

export class AssignmentDraftQueryDto {
  @ApiProperty({ enum: STAGES, example: 'T2' })
  @IsIn(STAGES)
  stage: string;
}

export class DraftPartDto {
  @ApiProperty({ example: 'T2.3' })
  substage: string;

  @ApiProperty({ description: 'Its sounds are in the app: it can be part of a task' })
  ready: boolean;

  @ApiProperty({ description: 'Every student of the class finished it (left unchecked by default)' })
  doneByAll: boolean;

  @ApiProperty({ example: 4, description: 'Fewest rounds to finish it, from the sheet' })
  rounds: number;
}

export class DraftStudentDto {
  @ApiProperty({ format: 'uuid' })
  studentId: string;

  @ApiProperty({ example: 'Lia' })
  nickname: string;

  @ApiProperty({ description: 'Has an open part in this stage already' })
  reachedStage: boolean;
}

export class EstimateDto {
  @ApiProperty({ example: 6 })
  parts: number;

  @ApiProperty({ example: 22, description: 'Fewest rounds to finish the parts' })
  rounds: number;

  @ApiProperty({ example: 35 })
  minMinutes: number;

  @ApiProperty({ example: 45 })
  maxMinutes: number;
}

export class AssignmentDraftDto {
  @ApiProperty({ enum: STAGES })
  stage: string;

  @ApiProperty({ type: [DraftPartDto] })
  parts: DraftPartDto[];

  @ApiProperty({ type: [DraftStudentDto], description: 'Students of the class, to choose some' })
  students: DraftStudentDto[];
}

export class CreateAssignmentDto {
  @ApiProperty({ enum: STAGES, example: 'T2' })
  @IsIn(STAGES)
  stage: string;

  @ApiProperty({ type: [String], example: ['T2.3', 'T2.4'], description: 'Parts of the stage to finish' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @Matches(SUBSTAGE_PATTERN, { each: true })
  substages: string[];

  @ApiProperty({ example: '2026-12-18', description: 'Due day (São Paulo), today or later' })
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  dueDate: string;

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    description: 'Students it is for; leave out for the whole class',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @IsUUID('4', { each: true })
  studentIds?: string[];

  @ApiProperty({ description: 'Open the first part for the students who have not reached the stage' })
  @IsBoolean()
  openStage: boolean;
}

export const ASSIGNMENT_STATUSES = ['done', 'inProgress', 'notStarted'] as const;
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number];

export class AssignmentStudentDto {
  @ApiProperty({ format: 'uuid' })
  studentId: string;

  @ApiProperty({ example: 'Lia' })
  nickname: string;

  @ApiProperty({ enum: ASSIGNMENT_STATUSES })
  status: AssignmentStatus;

  @ApiProperty({ example: 2, description: 'Parts of the task finished' })
  doneParts: number;
}

export class AssignmentDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: STAGES })
  stage: string;

  @ApiProperty({ type: [String], description: 'Parts to finish, in trail order' })
  substages: string[];

  @ApiProperty({ example: '2026-12-18' })
  dueDate: string;

  @ApiProperty({ description: 'The due day has passed' })
  overdue: boolean;

  @ApiProperty({ description: 'For the whole class (false: chosen students)' })
  allStudents: boolean;

  @ApiProperty({ type: EstimateDto })
  estimate: EstimateDto;

  @ApiProperty({ example: 9 })
  doneCount: number;

  @ApiProperty({ example: 3 })
  inProgressCount: number;

  @ApiProperty({ example: 3 })
  notStartedCount: number;

  @ApiProperty({ type: [AssignmentStudentDto], description: 'Each student it is for' })
  students: AssignmentStudentDto[];
}

/** A task in the list of the class's tasks. */
export class AssignmentListItemDto extends PickType(AssignmentDto, [
  'id',
  'stage',
  'substages',
  'dueDate',
  'overdue',
  'allStudents',
  'doneCount',
] as const) {
  @ApiProperty({ example: 15, description: 'Students it is for, of those in the class now' })
  studentCount: number;

  @ApiProperty({ description: 'When the teacher gave it' })
  createdAt: Date;
}

export class CreatedAssignmentDto extends AssignmentDto {
  @ApiProperty({ example: 2, description: 'Students for whom the first part was opened now' })
  opened: number;
}

export class CurrentAssignmentDto {
  @ApiProperty({
    type: AssignmentDto,
    nullable: true,
    description: 'Newest task due today or later, or due in the last 7 days; null without one',
  })
  assignment: AssignmentDto | null;
}

// ---- Trilha da turma

export const CLASS_CELL_STATES = ['done', 'current', 'openedByTeacher', 'open', 'locked', 'comingSoon'] as const;
export type ClassCellState = (typeof CLASS_CELL_STATES)[number];

export class ClassTrailCellDto {
  @ApiProperty({ enum: STAGES })
  stage: string;

  @ApiProperty({
    enum: CLASS_CELL_STATES,
    description:
      'done; current (where the student is); openedByTeacher; open (opened by the trail, not current); locked; comingSoon (not in the app yet)',
  })
  state: ClassCellState;

  @ApiProperty({ nullable: true, type: String, example: 'T2.3', description: 'Current part, in the current stage' })
  substage: string | null;

  @ApiProperty({ description: 'A teacher opened something in this stage by hand' })
  openedByTeacher: boolean;
}

export class ClassTrailStudentDto {
  @ApiProperty({ format: 'uuid' })
  studentId: string;

  @ApiProperty({ example: 'Lia' })
  nickname: string;

  @ApiProperty({ type: [ClassTrailCellDto], description: 'T1 to T12' })
  stages: ClassTrailCellDto[];

  @ApiProperty({ nullable: true, type: String, example: 'T2.4', description: 'Next part the teacher can open' })
  nextSubstage: string | null;
}

class ClassCountsDto {
  @ApiProperty({ description: 'Students who finished it' })
  doneCount: number;

  @ApiProperty({ description: 'Students who played it and have not finished' })
  inProgressCount: number;

  @ApiProperty({ description: 'Students who have not played it' })
  notStartedCount: number;
}

export class ClassTrailPartDto extends ClassCountsDto {
  @ApiProperty({ example: 'T2.3' })
  substage: string;

  @ApiProperty({ description: 'The part is in the app and can be released' })
  ready: boolean;

  @ApiProperty({ description: 'Released by the teacher to the whole class' })
  released: boolean;
}

export class ClassTrailStageDto extends ClassCountsDto {
  @ApiProperty({ enum: STAGES })
  stage: string;

  @ApiProperty({ type: [ClassTrailPartDto], description: 'Empty: the stage is not in the app yet' })
  parts: ClassTrailPartDto[];
}

export class ClassTrailDto {
  @ApiProperty({ type: [ClassTrailStageDto], description: 'T1 to T12, for the class as a whole' })
  stages: ClassTrailStageDto[];

  @ApiProperty({ type: [ClassTrailStudentDto] })
  students: ClassTrailStudentDto[];
}

// ---- Relatório do aluno

export const ROUND_RESULTS = ['passed', 'repeat', 'practice'] as const;
export type RoundResult = (typeof ROUND_RESULTS)[number];

export class StudentRoundDto {
  @ApiProperty({ description: 'When it finished' })
  at: Date;

  @ApiProperty({ enum: ['trail', 'free_practice', 'daily_challenge', 'review', 'assignment'] })
  mode: string;

  @ApiProperty({ nullable: true, type: String, example: 'T2.3' })
  substage: string | null;

  @ApiProperty({ nullable: true, type: Number, example: 2 })
  level: number | null;

  @ApiProperty({ nullable: true, type: String, example: 'T1', description: 'Stage of a practice round' })
  stage: string | null;

  @ApiProperty({ example: 8 })
  correct: number;

  @ApiProperty({ example: 10 })
  total: number;

  @ApiProperty({
    enum: ROUND_RESULTS,
    description: 'Trail: passed (8 or more) or repeat; any other round: practice',
  })
  result: RoundResult;
}

export class StudentPlaceDto {
  @ApiProperty({ example: 'T2.3' })
  substage: string;

  @ApiProperty({ example: 2 })
  level: number;
}

export class StudentTaskDto {
  @ApiProperty({ enum: STAGES })
  stage: string;

  @ApiProperty({ example: 2 })
  doneParts: number;

  @ApiProperty({ example: 6 })
  totalParts: number;

  @ApiProperty({ example: '2026-12-18' })
  dueDate: string;
}

export class StudentReportDto {
  @ApiProperty({ format: 'uuid' })
  studentId: string;

  @ApiProperty({ example: 'Lia', description: 'Only the nickname: the app stores no names of students' })
  nickname: string;

  @ApiProperty({ example: 'Teoria 1 · sábado 9h' })
  classroomName: string;

  @ApiProperty({ type: StudentPlaceDto, nullable: true, description: 'Current part and level' })
  place: StudentPlaceDto | null;

  @ApiProperty({ type: StudentTaskDto, nullable: true, description: 'The running task for this student' })
  task: StudentTaskDto | null;

  @ApiProperty({ example: 5, description: 'Days this week (Monday to Sunday) with a round' })
  daysThisWeek: number;

  @ApiProperty({ example: 22, description: 'Minutes this week' })
  minutesThisWeek: number;

  @ApiProperty({ example: 6, description: 'Errors on the Revisão list' })
  reviewCount: number;

  @ApiProperty({ type: [ReviewItemDto], description: 'Most missed subjects (up to 3)' })
  mostMissed: ReviewItemDto[];

  @ApiProperty({ type: [StudentRoundDto], description: 'Last finished rounds in this class (up to 10)' })
  rounds: StudentRoundDto[];

  @ApiProperty({ nullable: true, type: String, example: 'T2.4', description: 'Next part the teacher can open' })
  nextSubstage: string | null;
}

// ---- Hoje

export class ClassTodayDto {
  @ApiProperty({ example: '2026-12-14', description: 'Today in São Paulo' })
  date: string;

  @ApiProperty({ nullable: true, type: String, example: 'T1.3', description: "Part of today's challenge" })
  challengeSubstage: string | null;

  @ApiProperty({ example: 10, description: "Students who finished today's challenge" })
  challengePlayed: number;

  @ApiProperty({ example: 15 })
  enrolledCount: number;
}
