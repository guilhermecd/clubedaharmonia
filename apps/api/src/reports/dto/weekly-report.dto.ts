import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PitchedNoteDto } from '../../games/dto/answer.dto.js';

/** A note read on the staff, with its clef. */
export class ReportNoteDto extends PitchedNoteDto {
  @ApiPropertyOptional({ enum: ['treble', 'bass'], description: 'Treble when missing' })
  clef?: string;
}

export class HardNoteDto {
  @ApiProperty({ type: ReportNoteDto })
  note: ReportNoteDto;

  @ApiProperty({ description: 'Answers to this note this week (at least 5)' })
  answers: number;

  @ApiProperty()
  wrong: number;

  @ApiProperty({ minimum: 0, maximum: 100, example: 41 })
  errorPercent: number;
}

export class StudentWeekDto {
  @ApiProperty({ format: 'uuid' })
  studentId: string;

  @ApiProperty({ example: 'Lia', description: 'The only personal data in the report' })
  nickname: string;

  @ApiProperty({ type: [Boolean], description: 'Monday to Sunday: true on days with at least one answer' })
  daysPlayed: boolean[];

  @ApiProperty({ description: 'Rounds finished this week (left ones do not count)' })
  completedRounds: number;

  @ApiProperty({ type: Number, nullable: true, example: 85, description: 'Null without answers this week' })
  correctPercent: number | null;

  @ApiProperty({ type: ReportNoteDto, nullable: true, description: 'Note with the most wrong answers this week' })
  weakestNote: ReportNoteDto | null;

  @ApiProperty({ type: String, format: 'date', nullable: true, description: 'Last day played, any week (São Paulo)' })
  lastPlayedOn: string | null;

  @ApiProperty({ type: Number, nullable: true, description: '0 = today, 1 = yesterday...' })
  lastPlayedDaysAgo: number | null;
}

/** The week of a class, Monday to Sunday in São Paulo time. Teacher trial rounds never count. */
export class WeeklyReportDto {
  @ApiProperty({ format: 'date', example: '2026-12-14' })
  weekStart: string;

  @ApiProperty({ format: 'date', example: '2026-12-20' })
  weekEnd: string;

  @ApiProperty({ example: 15 })
  enrolledCount: number;

  @ApiProperty({ example: 12, description: 'Students with at least one answer this week' })
  studiedCount: number;

  @ApiProperty({ type: Number, nullable: true, example: 14, description: 'Average minutes among those who studied' })
  averageMinutes: number | null;

  @ApiProperty({ description: 'False while nobody in the class ever answered' })
  hasAnyAnswer: boolean;

  @ApiProperty({ type: [HardNoteDto], description: 'Up to 3 notes with the highest error rate' })
  hardestNotes: HardNoteDto[];

  @ApiProperty({ type: [StudentWeekDto], description: 'Who did not play first, then lowest accuracy first' })
  students: StudentWeekDto[];
}
