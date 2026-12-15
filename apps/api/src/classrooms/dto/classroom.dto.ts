import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Length, Max, Min } from 'class-validator';

export class CreateClassroomDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  schoolId: string;

  @ApiProperty({ example: 'Teoria 1 · terça 18h' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 80)
  name: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 7, default: 7, description: 'Keys allowed: up to N accidentals' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(7)
  maxAccidentals?: number;
}

export class ClassroomDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  schoolId: string;

  @ApiProperty({ example: 'Teoria 1 · terça 18h' })
  name: string;

  @ApiProperty({ example: 'K7MPQ3', description: 'Students type it to join' })
  inviteCode: string;

  @ApiProperty({ minimum: 0, maximum: 7 })
  maxAccidentals: number;
}

/** The task of a class in one line: "T2 até 20/12". */
export class ClassroomAssignmentDto {
  @ApiProperty({ example: 'T2', description: 'Trail stage' })
  stage: string;

  @ApiProperty({ example: '2026-12-20', description: 'Last day (São Paulo), YYYY-MM-DD' })
  dueDate: string;

  @ApiProperty({ description: 'The last day has passed' })
  overdue: boolean;
}

/** A classroom in the list of classrooms. */
export class ClassroomListItemDto extends ClassroomDto {
  @ApiProperty()
  createdAt: Date;

  @ApiProperty({ type: Number, nullable: true, example: 18, description: 'Students in the class; null for students' })
  studentCount: number | null;

  @ApiProperty({
    type: ClassroomAssignmentDto,
    nullable: true,
    description:
      'The newest task due today or later, or up to 7 days ago (as on the class page); null when there is none, and for students',
  })
  currentAssignment: ClassroomAssignmentDto | null;
}

export class ClassroomStudentDto {
  @ApiProperty({ format: 'uuid' })
  studentId: string;

  @ApiProperty({ example: 'Lia' })
  nickname: string;

  @ApiProperty()
  joinedAt: Date;

  @ApiProperty({ type: Date, nullable: true, description: 'Last answer in this class; null: has not played yet' })
  lastActivityAt: Date | null;
}

export class NewPinDto {
  @ApiProperty({ example: '0427', description: 'Give it to the student; it is not shown again' })
  pin: string;
}
