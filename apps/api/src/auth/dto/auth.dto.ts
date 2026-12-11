import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, Matches, MaxLength, MinLength } from 'class-validator';
import { UserDto } from '../../users/dto/user.dto.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class RegisterTeacherDto {
  @ApiProperty({ example: 'Renan Souza' })
  @Transform(trim)
  @IsString()
  @Length(2, 100)
  name: string;

  @ApiProperty({ example: 'renan@escola.com.br' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  @MaxLength(254)
  email: string;

  @ApiProperty({ minLength: 8, example: 'uma senha longa' })
  @IsString()
  @MinLength(8)
  @MaxLength(200)
  password: string;
}

export class TeacherLoginDto {
  @ApiProperty({ example: 'renan@escola.com.br' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  @MaxLength(200)
  password: string;
}

export class StudentJoinDto {
  @ApiProperty({ example: 'K7MPQ3', description: 'Class invite code; case and spaces are ignored' })
  @IsString()
  @Length(4, 20)
  inviteCode: string;

  @ApiProperty({ example: 'Lia', minLength: 2, maxLength: 30 })
  @Transform(trim)
  @IsString()
  @Length(2, 30)
  nickname: string;

  @ApiProperty({ example: '0427', description: '4 digits chosen by the student' })
  @IsString()
  @Matches(/^\d{4}$/, { message: 'pin must have exactly 4 digits' })
  pin: string;
}

/** Same fields as joining: invite code, nickname and PIN. */
export class StudentLoginDto extends StudentJoinDto {}

export class AuthResponseDto {
  @ApiProperty({ description: 'Send as "Authorization: Bearer <token>"' })
  accessToken: string;

  @ApiProperty({ type: UserDto })
  user: UserDto;
}
