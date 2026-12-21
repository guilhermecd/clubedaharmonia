import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AuthUser } from '../common/auth/auth-user.js';
import { CurrentUser, Roles } from '../common/auth/decorators.js';
import {
  AssignmentDraftDto,
  AssignmentListItemDto,
  AssignmentDraftQueryDto,
  ClassTodayDto,
  ClassTrailDto,
  CreateAssignmentDto,
  CreatedAssignmentDto,
  CurrentAssignmentDto,
  StudentReportDto,
} from './dto/teaching.dto.js';
import { DailyChallengeService } from '../modes/daily-challenge.service.js';
import { AssignmentsService } from './assignments.service.js';
import { ClassTrailService } from './class-trail.service.js';
import { StudentReportService } from './student-report.service.js';

/** The teacher and the class's trail. Every route: only the class's teacher (or its school). */
@ApiTags('teaching')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Not logged in' })
@ApiForbiddenResponse({ description: 'Only teachers' })
@ApiNotFoundResponse({ description: 'Classroom not found (or not managed by this teacher)' })
@Roles('teacher')
@Controller('classrooms/:classroomId')
export class TeachingController {
  constructor(
    private readonly assignments: AssignmentsService,
    private readonly classTrail: ClassTrailService,
    private readonly reports: StudentReportService,
    private readonly challenge: DailyChallengeService,
  ) {}

  @Get('assignments/draft')
  @ApiOperation({ summary: 'The parts of a stage for the task form, and the students to choose' })
  @ApiOkResponse({ type: AssignmentDraftDto })
  getAssignmentDraft(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: AssignmentDraftQueryDto,
  ): Promise<AssignmentDraftDto> {
    return this.assignments.draft(user, classroomId, query.stage);
  }

  @Post('assignments')
  @ApiOperation({ summary: 'Gives a task: parts of a stage, until a day, for the class or some students' })
  @ApiOkResponse({ type: CreatedAssignmentDto })
  @ApiBadRequestResponse({ description: 'A part outside the stage or not ready, or a past due day' })
  createAssignment(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Body() body: CreateAssignmentDto,
  ): Promise<CreatedAssignmentDto> {
    return this.assignments.createAssignment(user, classroomId, body);
  }

  @Get('assignments')
  @ApiOperation({ summary: "The class's tasks, newest first, with how many students finished each one" })
  @ApiOkResponse({ type: AssignmentListItemDto, isArray: true })
  listAssignments(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
  ): Promise<AssignmentListItemDto[]> {
    return this.assignments.listAssignments(user, classroomId);
  }

  @Get('assignments/current')
  @ApiOperation({ summary: "The class's current task, with how far each student got" })
  @ApiOkResponse({ type: CurrentAssignmentDto })
  getCurrentAssignment(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
  ): Promise<CurrentAssignmentDto> {
    return this.assignments.currentAssignment(user, classroomId);
  }

  @Delete('assignments/:assignmentId')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Cancels a task: students stop seeing it; opened parts and rounds already played stay',
  })
  @ApiNoContentResponse({ description: 'Cancelled' })
  cancelAssignment(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
  ): Promise<void> {
    return this.assignments.cancelAssignment(user, classroomId, assignmentId);
  }

  @Get('trail')
  @ApiOperation({ summary: 'The trail of the class: each student × T1…T12' })
  @ApiOkResponse({ type: ClassTrailDto })
  getClassTrail(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
  ): Promise<ClassTrailDto> {
    return this.classTrail.classTrail(user, classroomId);
  }

  @Get('students/:studentId/report')
  @ApiOperation({ summary: 'One student: place, task, this week, Revisão and last rounds' })
  @ApiOkResponse({ type: StudentReportDto })
  getStudentReport(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Param('studentId', ParseUUIDPipe) studentId: string,
  ): Promise<StudentReportDto> {
    return this.reports.studentReport(user, classroomId, studentId);
  }

  @Get('today')
  @ApiOperation({ summary: "Today's challenge of the class: its part and how many finished it" })
  @ApiOkResponse({ type: ClassTodayDto })
  getClassToday(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
  ): Promise<ClassTodayDto> {
    return this.challenge.classToday(user, classroomId);
  }
}
