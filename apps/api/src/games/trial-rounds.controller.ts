import { Body, Controller, ForbiddenException, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '../common/auth/auth-user.js';
import { CurrentUser, Roles } from '../common/auth/decorators.js';
import { StartTrialRoundDto, TrailRoundDto } from '../trail/dto/trail.dto.js';
import { StageCatalog } from '../trail/stage-catalog.js';
import { GamesService } from './games.service.js';

@ApiTags('trail')
@ApiBearerAuth()
@Controller()
export class TrialRoundsController {
  constructor(
    private readonly games: GamesService,
    private readonly catalog: StageCatalog,
  ) {}

  /**
   * A fixed seed plays a known round again (tests and checks): only where every built stage is
   * open (`STAGE_AVAILABILITY=implemented`: homologação, development), never in production.
   * Student rounds have no such field.
   */
  private open(user: AuthUser, classroomId: string | undefined, body: StartTrialRoundDto): Promise<TrailRoundDto> {
    if (body.seed !== undefined && this.catalog.policy() !== 'implemented') {
      throw new ForbiddenException('a fixed seed only where every built stage is open');
    }
    return this.games.openTrialRound(user, classroomId, body.substage, body.level, body.seed, body.variant);
  }

  @Roles('teacher')
  @Post('classrooms/:classroomId/trail/trial-rounds')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'The teacher tries any ready part of the trail, at any level, open to the class or not. Opens nothing and never counts for the class',
  })
  @ApiOkResponse({ type: TrailRoundDto })
  @ApiBadRequestResponse({ description: 'The part has no such level' })
  @ApiForbiddenResponse({
    description: 'Only teachers; a fixed seed only where every built stage is open',
  })
  @ApiNotFoundResponse({ description: 'Classroom not found (or not theirs), or no such part' })
  @ApiConflictResponse({ description: 'The part is not ready yet' })
  startTrialRound(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Body() body: StartTrialRoundDto,
  ): Promise<TrailRoundDto> {
    return this.open(user, classroomId, body);
  }

  @Roles('teacher')
  @Post('trail/trial-rounds')
  @HttpCode(200)
  @ApiOperation({
    summary: 'The same, from Trilhas: the teacher tries a ready part without a class, even before creating one',
  })
  @ApiOkResponse({ type: TrailRoundDto })
  @ApiBadRequestResponse({ description: 'The part has no such level' })
  @ApiForbiddenResponse({
    description: 'Only teachers; a fixed seed only where every built stage is open',
  })
  @ApiNotFoundResponse({ description: 'No such part' })
  @ApiConflictResponse({ description: 'The part is not ready yet' })
  startTrialRoundWithoutClass(@CurrentUser() user: AuthUser, @Body() body: StartTrialRoundDto): Promise<TrailRoundDto> {
    return this.open(user, undefined, body);
  }
}
