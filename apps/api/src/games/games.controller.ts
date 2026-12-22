import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '../common/auth/auth-user.js';
import { CurrentUser, Roles } from '../common/auth/decorators.js';
import { AnswerResultDto, SubmitAnswerDto } from './dto/answer.dto.js';
import { ResumableRoundDto, ResumableRoundQueryDto, RoundStateDto } from './dto/round-state.dto.js';
import { GamesService } from './games.service.js';
import { RoundRecoveryService } from './round-recovery.service.js';

@ApiTags('games')
@ApiBearerAuth()
@Controller('games')
export class GamesController {
  constructor(
    private readonly games: GamesService,
    private readonly recovery: RoundRecoveryService,
  ) {}

  @Roles('student', 'teacher')
  @Get('sessions/resumable')
  @ApiOperation({
    summary: 'The interrupted round of a flow that can be taken up again (same questions, answers recorded), or null',
  })
  @ApiOkResponse({ type: ResumableRoundDto })
  @ApiBadRequestResponse({ description: 'A field the flow needs is missing' })
  @ApiForbiddenResponse({ description: 'trial is for teachers, the other flows for students' })
  resumableRound(@CurrentUser() user: AuthUser, @Query() query: ResumableRoundQueryDto): Promise<ResumableRoundDto> {
    return this.recovery.resumable(user, query);
  }

  @Roles('student', 'teacher')
  @Get('sessions/:sessionId')
  @ApiOperation({ summary: 'A round as the API keeps it: questions without answers, answers recorded, status' })
  @ApiOkResponse({ type: RoundStateDto })
  @ApiForbiddenResponse({ description: 'The round belongs to someone else' })
  @ApiNotFoundResponse({ description: 'No such round' })
  roundState(
    @CurrentUser() user: AuthUser,
    @Param('sessionId', new ParseUUIDPipe()) sessionId: string,
  ): Promise<RoundStateDto> {
    return this.recovery.state(user, sessionId);
  }

  @Roles('student', 'teacher')
  @Post('sessions/:sessionId/answers')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Grades and records the answer to the next question of a round; the same answer sent again gets the same grade, never recorded twice',
  })
  @ApiOkResponse({ type: AnswerResultDto })
  @ApiForbiddenResponse({ description: 'The round belongs to someone else' })
  @ApiNotFoundResponse({ description: 'No such round' })
  @ApiConflictResponse({ description: 'Question already answered with another answer, out of order, or round closed' })
  submitAnswer(
    @CurrentUser() user: AuthUser,
    @Param('sessionId', new ParseUUIDPipe()) sessionId: string,
    @Body() body: SubmitAnswerDto,
  ): Promise<AnswerResultDto> {
    return this.games.submitAnswer(user, sessionId, body);
  }
}
