import { Body, Controller, ForbiddenException, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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
import type { Env } from '../config/env.js';
import { GamesService } from './games.service.js';

@ApiTags('trail')
@ApiBearerAuth()
@Controller()
export class TrialRoundsController {
  constructor(
    private readonly games: GamesService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /**
   * A fixed seed plays a known round again, and a content version is tried before it is switched
   * on (tests and checks): only where parts can be previewed (`PREVIEW_PARTS`), never in
   * production. Student rounds have no such fields.
   */
  private open(user: AuthUser, classroomId: string | undefined, body: StartTrialRoundDto): Promise<TrailRoundDto> {
    const asked = body.seed !== undefined || body.contentVersion !== undefined;
    if (asked && !this.config.get('PREVIEW_PARTS', { infer: true })) {
      throw new ForbiddenException('a fixed seed or another version only where parts can be previewed');
    }
    return this.games.openTrialRound(user, classroomId, body.substage, body.level, body.seed, body.contentVersion);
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
    description: 'Only teachers; a fixed seed or another version only where parts can be previewed',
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
    description: 'Only teachers; a fixed seed or another version only where parts can be previewed',
  })
  @ApiNotFoundResponse({ description: 'No such part' })
  @ApiConflictResponse({ description: 'The part is not ready yet' })
  startTrialRoundWithoutClass(@CurrentUser() user: AuthUser, @Body() body: StartTrialRoundDto): Promise<TrailRoundDto> {
    return this.open(user, undefined, body);
  }
}
