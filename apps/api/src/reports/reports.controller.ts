import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../common/auth/auth-user.js';
import { CurrentUser, Roles } from '../common/auth/decorators.js';
import { WeeklyReportDto } from './dto/weekly-report.dto.js';
import { ReportsService } from './reports.service.js';

@ApiTags('reports')
@ApiBearerAuth()
@Controller('classrooms')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get(':classroomId/weekly-report')
  @Roles('teacher')
  @ApiOperation({ summary: "This week's report of a classroom (Monday to Sunday, São Paulo time)" })
  @ApiOkResponse({ type: WeeklyReportDto })
  @ApiNotFoundResponse({ description: 'Classroom not found (or not managed by this teacher)' })
  getWeeklyReport(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
  ): Promise<WeeklyReportDto> {
    return this.reports.weekly(user, classroomId);
  }
}
