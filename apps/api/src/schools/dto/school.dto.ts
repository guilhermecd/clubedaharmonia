import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';
import { SchoolRole } from '../../generated/prisma/enums.js';

export class CreateSchoolDto {
  @ApiProperty({ example: 'Escola de Música Harmonia' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 120)
  name: string;
}

export class SchoolDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Escola de Música Harmonia' })
  name: string;

  @ApiProperty({ enum: SchoolRole, enumName: 'SchoolRole', description: 'Role of the logged-in user in this school' })
  role: SchoolRole;
}
