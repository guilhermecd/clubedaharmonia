import { Body, Controller, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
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
import { GamesService } from './games.service.js';

@ApiTags('trail')
@ApiBearerAuth()
@Controller()
export class TrialRoundsController {
  constructor(private readonly games: GamesService) {}

  @Roles('teacher')
  @Post('classrooms/:classroomId/trail/trial-rounds')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'The teacher tries any ready part of the trail, at any level, open to the class or not. Opens nothing and never counts for the class',
  })
  @ApiOkResponse({ type: TrailRoundDto })
  @ApiBadRequestResponse({ description: 'The part has no such level' })
  @ApiForbiddenResponse({ description: 'Only teachers' })
  @ApiNotFoundResponse({ description: 'Classroom not found (or not theirs), or no such part' })
  @ApiConflictResponse({ description: 'The part is not ready yet' })
  startTrialRound(
    @CurrentUser() user: AuthUser,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Body() body: StartTrialRoundDto,
  ): Promise<TrailRoundDto> {
    return this.games.openTrialRound(user, classroomId, body.substage, body.level);
  }

  @Roles('teacher')
  @Post('trail/trial-rounds')
  @HttpCode(200)
  @ApiOperation({
    summary: 'The same, from Trilhas: the teacher tries a ready part without a class, even before creating one',
  })
  @ApiOkResponse({ type: TrailRoundDto })
  @ApiBadRequestResponse({ description: 'The part has no such level' })
  @ApiForbiddenResponse({ description: 'Only teachers' })
  @ApiNotFoundResponse({ description: 'No such part' })
  @ApiConflictResponse({ description: 'The part is not ready yet' })
  startTrialRoundWithoutClass(@CurrentUser() user: AuthUser, @Body() body: StartTrialRoundDto): Promise<TrailRoundDto> {
    return this.games.openTrialRound(user, undefined, body.substage, body.level);
  }
}
