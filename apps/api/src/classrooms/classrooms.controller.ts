import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '../common/auth/auth-user.js';
import { CurrentUser, Roles } from '../common/auth/decorators.js';
import { ClassroomsService } from './classrooms.service.js';
import {
  ClassroomDto,
  ClassroomListItemDto,
  ClassroomStudentDto,
  CreateClassroomDto,
  NewPinDto,
} from './dto/classroom.dto.js';

@ApiTags('classrooms')
@ApiBearerAuth()
@Controller('classrooms')
export class ClassroomsController {
  constructor(private readonly classrooms: ClassroomsService) {}

  @Post()
  @Roles('teacher')
  @ApiOperation({ summary: 'Opens a classroom in a school where the teacher works' })
  @ApiCreatedResponse({ type: ClassroomDto })
  @ApiForbiddenResponse({ description: 'Only teachers' })
  @ApiNotFoundResponse({ description: 'School not found (or the teacher does not work there)' })
  createClassroom(@CurrentUser() user: AuthUser, @Body() dto: CreateClassroomDto): Promise<ClassroomDto> {
    return this.classrooms.create(user, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Teachers: classrooms they manage. Students: classrooms they are in' })
  @ApiOkResponse({ type: ClassroomListItemDto, isArray: true })
  listMyClassrooms(@CurrentUser() user: AuthUser): Promise<ClassroomListItemDto[]> {
    return this.classrooms.listMine(user);
  }

  @Get(':classroomId')
  @Roles('teacher')
  @ApiOperation({ summary: 'One classroom the teacher manages' })
  @ApiOkResponse({ type: ClassroomDto })
  @ApiNotFoundResponse({ description: 'Classroom not found (or not managed by this teacher)' })
  getClassroom(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
  ): Promise<ClassroomDto> {
    return this.classrooms.getManaged(user, classroomId);
  }

  @Get(':classroomId/students')
  @Roles('teacher')
  @ApiOperation({ summary: 'Students of a classroom the teacher manages' })
  @ApiOkResponse({ type: ClassroomStudentDto, isArray: true })
  @ApiNotFoundResponse({ description: 'Classroom not found (or not managed by this teacher)' })
  listClassroomStudents(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
  ): Promise<ClassroomStudentDto[]> {
    return this.classrooms.listStudents(user, classroomId);
  }

  @Post(':classroomId/students/:studentId/reset-pin')
  @Roles('teacher')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Gives a student a new PIN and unlocks the account' })
  @ApiOkResponse({ type: NewPinDto })
  @ApiNotFoundResponse({ description: 'Classroom or student not found' })
  resetStudentPin(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Param('studentId', ParseUUIDPipe) studentId: string,
  ): Promise<NewPinDto> {
    return this.classrooms.resetPin(user, classroomId, studentId);
  }
}
