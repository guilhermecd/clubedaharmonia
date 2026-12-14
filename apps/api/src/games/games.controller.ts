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
import { AnswerResultDto, SubmitAnswerDto } from './dto/answer.dto.js';
import { GamesService } from './games.service.js';

@ApiTags('games')
@ApiBearerAuth()
@Controller('games')
export class GamesController {
  constructor(private readonly games: GamesService) {}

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
