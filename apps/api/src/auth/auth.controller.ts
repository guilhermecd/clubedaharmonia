import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../common/auth/decorators.js';
import { RateLimitGuard, REGISTER_LIMIT } from '../common/rate-limit.js';
import { AuthService } from './auth.service.js';
import {
  AuthResponseDto,
  RegisterTeacherDto,
  StudentJoinDto,
  StudentLoginDto,
  TeacherLoginDto,
} from './dto/auth.dto.js';

@ApiTags('auth')
@Public()
@UseGuards(RateLimitGuard)
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('teachers/register')
  @Throttle({ default: REGISTER_LIMIT })
  @ApiOperation({ summary: 'Creates a teacher account' })
  @ApiCreatedResponse({ type: AuthResponseDto })
  @ApiConflictResponse({ description: 'Email already registered' })
  registerTeacher(@Body() dto: RegisterTeacherDto): Promise<AuthResponseDto> {
    return this.auth.registerTeacher(dto);
  }

  @Post('teachers/login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Teacher logs in with email and password' })
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiUnauthorizedResponse({ description: 'Wrong email or password' })
  @ApiTooManyRequestsResponse({ description: 'Account locked after too many wrong attempts' })
  loginTeacher(@Body() dto: TeacherLoginDto): Promise<AuthResponseDto> {
    return this.auth.loginTeacher(dto);
  }

  @Post('students/join')
  @ApiOperation({ summary: 'Student joins a class with its invite code, choosing a nickname and a PIN' })
  @ApiCreatedResponse({ type: AuthResponseDto })
  @ApiNotFoundResponse({ description: 'Invite code not found' })
  @ApiConflictResponse({ description: 'Nickname already taken in this class' })
  joinClassroom(@Body() dto: StudentJoinDto): Promise<AuthResponseDto> {
    return this.auth.joinClassroom(dto);
  }

  @Post('students/login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Student logs in with invite code, nickname and PIN' })
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiUnauthorizedResponse({ description: 'Wrong invite code, nickname or PIN' })
  @ApiTooManyRequestsResponse({ description: 'Account locked after too many wrong attempts' })
  loginStudent(@Body() dto: StudentLoginDto): Promise<AuthResponseDto> {
    return this.auth.loginStudent(dto);
  }
}
