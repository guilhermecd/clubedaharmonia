import { Body, Controller, Get, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '../common/auth/auth-user.js';
import { CurrentUser, Roles } from '../common/auth/decorators.js';
import { CreateSchoolDto, SchoolDto } from './dto/school.dto.js';
import { SchoolsService } from './schools.service.js';

@ApiTags('schools')
@ApiBearerAuth()
@Roles('teacher')
@ApiForbiddenResponse({ description: 'Only teachers' })
@Controller('schools')
export class SchoolsController {
  constructor(private readonly schools: SchoolsService) {}

  @Post()
  @ApiOperation({ summary: 'Creates a school; the teacher becomes its owner' })
  @ApiCreatedResponse({ type: SchoolDto })
  createSchool(@CurrentUser() user: AuthUser, @Body() dto: CreateSchoolDto): Promise<SchoolDto> {
    return this.schools.create(user, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Schools where the teacher works' })
  @ApiOkResponse({ type: SchoolDto, isArray: true })
  listMySchools(@CurrentUser() user: AuthUser): Promise<SchoolDto[]> {
    return this.schools.listMine(user);
  }
}
