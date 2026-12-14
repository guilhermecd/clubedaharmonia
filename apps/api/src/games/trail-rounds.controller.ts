import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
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
import { StartTrailRoundDto, TrailRoundDto } from '../trail/dto/trail.dto.js';
import { GamesService } from './games.service.js';

@ApiTags('trail')
@ApiBearerAuth()
@Controller('trail')
export class TrailRoundsController {
  constructor(private readonly games: GamesService) {}

  @Roles('student')
  @Post('rounds')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Opens a trail round of 10 questions in an open part, at the level the API picks',
  })
  @ApiOkResponse({ type: TrailRoundDto })
  @ApiForbiddenResponse({ description: 'Only students; or a token without a class' })
  @ApiNotFoundResponse({ description: 'No such part' })
  @ApiConflictResponse({ description: 'Part not open, already done, or its game is not in the app yet' })
  startTrailRound(@CurrentUser() user: AuthUser, @Body() body: StartTrailRoundDto): Promise<TrailRoundDto> {
    return this.games.openTrailRound(user, body.substage, body.cardSeen ?? false);
  }
}
