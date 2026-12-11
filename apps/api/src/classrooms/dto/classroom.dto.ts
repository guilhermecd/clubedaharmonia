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

export class ClassroomStudentDto {
  @ApiProperty({ format: 'uuid' })
  studentId: string;

  @ApiProperty({ example: 'Lia' })
  nickname: string;

  @ApiProperty()
  joinedAt: Date;
}

export class NewPinDto {
  @ApiProperty({ example: '0427', description: 'Give it to the student; it is not shown again' })
  pin: string;
}
