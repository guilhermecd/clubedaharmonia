import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '../common/auth/auth-user.js';
import { CurrentUser, Roles } from '../common/auth/decorators.js';
import {
  ReleaseTrailDto,
  ReleasedPartsDto,
  StageAvailabilityDto,
  StageDetailDto,
  StampsDto,
  TrailDto,
  UnlockResultDto,
  UnlockTrailDto,
} from './dto/trail.dto.js';
import { StageCatalog } from './stage-catalog.js';
import { TrailReleaseService } from './trail-release.service.js';
import { TrailService } from './trail.service.js';

@ApiTags('trail')
@ApiBearerAuth()
@Controller()
export class TrailController {
  constructor(
    private readonly trail: TrailService,
    private readonly release: TrailReleaseService,
    private readonly catalog: StageCatalog,
  ) {}

  @Get('trail/availability')
  @ApiOperation({
    summary: 'The stages open in this environment (decided by the API configuration, never by the client)',
  })
  @ApiOkResponse({ type: StageAvailabilityDto })
  getAvailability(): StageAvailabilityDto {
    return { stages: this.catalog.available() };
  }

  @Roles('student')
  @Get('trail')
  @ApiOperation({ summary: "The student's trail map: the 12 stages of phase 1 and the current part" })
  @ApiOkResponse({ type: TrailDto })
  @ApiForbiddenResponse({ description: 'Only students; or a token without a class' })
  getTrail(@CurrentUser() user: AuthUser): Promise<TrailDto> {
    return this.trail.getTrail(user);
  }

  @Roles('student')
  @Get('trail/stamps')
  @ApiOperation({
    summary: "The student's own stamps: one per part finished by the trail rule in the current class, with the day",
  })
  @ApiOkResponse({ type: StampsDto })
  @ApiForbiddenResponse({ description: 'Only students; or a token without a class' })
  getStamps(@CurrentUser() user: AuthUser): Promise<StampsDto> {
    return this.trail.stamps(user);
  }

  @Roles('student')
  @Get('trail/stages/:stage')
  @ApiOperation({ summary: 'The parts of one stage, with the student’s place in each' })
  @ApiOkResponse({ type: StageDetailDto })
  @ApiNotFoundResponse({ description: 'No such stage' })
  getTrailStage(@CurrentUser() user: AuthUser, @Param('stage') stage: string): Promise<StageDetailDto> {
    return this.trail.getStage(user, stage);
  }

  @Roles('teacher')
  @Post('classrooms/:classroomId/trail/unlock')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Opens a part, or a whole stage, for some students of the class or for the whole class',
  })
  @ApiOkResponse({ type: UnlockResultDto })
  @ApiBadRequestResponse({ description: 'Give either stage or substage; or the part is not ready yet' })
  @ApiNotFoundResponse({ description: 'Classroom (or student) not found, or no such part' })
  unlockTrail(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Body() body: UnlockTrailDto,
  ): Promise<UnlockResultDto> {
    return this.release.unlock(user, classroomId, body);
  }

  @Roles('teacher')
  @Put('classrooms/:classroomId/trail/released')
  @ApiOperation({
    summary: 'Releases parts to the whole class (who joins later too), or closes them; no progress is lost',
  })
  @ApiOkResponse({ type: ReleasedPartsDto })
  @ApiBadRequestResponse({ description: 'A part that is not ready yet' })
  @ApiNotFoundResponse({ description: 'Classroom not found, or no such part' })
  releaseTrail(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Body() body: ReleaseTrailDto,
  ): Promise<ReleasedPartsDto> {
    return this.release.setReleased(user, classroomId, body);
  }
}
