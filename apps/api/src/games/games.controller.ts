import { Body, Controller, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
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
import {
  AnswerResultDto,
  CreateLightningRoundDto,
  LightningRoundDto,
  SubmitAnswerDto,
} from './dto/lightning-round.dto.js';
import { GamesService } from './games.service.js';

@ApiTags('games')
@ApiBearerAuth()
@Controller('games')
export class GamesController {
  constructor(private readonly games: GamesService) {}

  // Teachers can open a round too, to try it (temporary, until the start screen exists);
  // their rounds are marked as trials and never reach a report
  @Roles('student', 'teacher')
  @Post('lightning/rounds')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Opens a Lightning round of 10 questions (records a game session; no answers are sent)',
  })
  @ApiOkResponse({ type: LightningRoundDto })
  @ApiForbiddenResponse({ description: 'Student token without a class: log in again with the class code' })
  createLightningRound(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateLightningRoundDto,
  ): Promise<LightningRoundDto> {
    return this.games.openLightningRound(user, body.stage);
  }

  @Roles('student', 'teacher')
  @Post('sessions/:sessionId/answers')
  @HttpCode(200)
  @ApiOperation({ summary: 'Grades and records the answer to the next question of a round' })
  @ApiOkResponse({ type: AnswerResultDto })
  @ApiForbiddenResponse({ description: 'The round belongs to someone else' })
  @ApiNotFoundResponse({ description: 'No such round' })
  @ApiConflictResponse({ description: 'Question already answered, out of order, or round closed' })
  submitAnswer(
    @CurrentUser() user: AuthUser,
    @Param('sessionId', new ParseUUIDPipe()) sessionId: string,
    @Body() body: SubmitAnswerDto,
  ): Promise<AnswerResultDto> {
    return this.games.submitAnswer(user, sessionId, body);
  }
}
