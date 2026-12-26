import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { PracticeGame } from '@clube/games';
import type { AuthUser } from '../common/auth/auth-user.js';
import { CurrentUser, Roles } from '../common/auth/decorators.js';
import { MixedRoundDto } from '../games/dto/mixed-round.dto.js';
import {
  DailyChallengeDto,
  PracticeOptionsDto,
  ReviewListDto,
  StartPracticeDto,
  StartReviewDto,
  StudentSummaryDto,
} from './dto/modes.dto.js';
import { DailyChallengeService } from './daily-challenge.service.js';
import { ModesService } from './modes.service.js';

const FORBIDDEN = 'Only students; or a token without a class';

@ApiTags('modes')
@ApiBearerAuth()
@Roles('student')
@Controller()
export class ModesController {
  constructor(
    private readonly modes: ModesService,
    private readonly challenge: DailyChallengeService,
  ) {}

  @Get('practice')
  @ApiOperation({ summary: 'Treino livre: the stages the student opened and the games of each' })
  @ApiOkResponse({ type: PracticeOptionsDto })
  @ApiForbiddenResponse({ description: FORBIDDEN })
  practiceOptions(@CurrentUser() user: AuthUser): Promise<PracticeOptionsDto> {
    return this.modes.practiceOptions(user);
  }

  @Post('practice/rounds')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Treino livre: 10 questions of a game from the open parts of a stage, or of one open part at every level reached (not for the trail)',
  })
  @ApiOkResponse({ type: MixedRoundDto })
  @ApiBadRequestResponse({ description: 'Neither a game nor a part, or both' })
  @ApiForbiddenResponse({ description: FORBIDDEN })
  @ApiConflictResponse({ description: 'No open part of the stage uses this game, or the part is not open to train' })
  openPractice(@CurrentUser() user: AuthUser, @Body() body: StartPracticeDto): Promise<MixedRoundDto> {
    return this.modes.startPractice(user, body.stage, body.game as PracticeGame | undefined, body.substage);
  }

  @Get('daily-challenge')
  @ApiOperation({ summary: "Desafio do dia: today's part for the class, classmates who played, the student's try" })
  @ApiOkResponse({ type: DailyChallengeDto })
  @ApiForbiddenResponse({ description: FORBIDDEN })
  dailyChallenge(@CurrentUser() user: AuthUser): Promise<DailyChallengeDto> {
    return this.challenge.dailyChallenge(user);
  }

  @Post('daily-challenge/rounds')
  @HttpCode(200)
  @ApiOperation({ summary: 'Desafio do dia: the same 10 questions for the class today, 1 try a day' })
  @ApiOkResponse({ type: MixedRoundDto })
  @ApiForbiddenResponse({ description: FORBIDDEN })
  @ApiConflictResponse({ description: 'Already played today, or no part to ask yet' })
  openDailyChallenge(@CurrentUser() user: AuthUser): Promise<MixedRoundDto> {
    return this.challenge.openDailyChallenge(user);
  }

  @Get('review')
  @ApiOperation({ summary: 'Revisão dos erros: the errors still to train' })
  @ApiOkResponse({ type: ReviewListDto })
  @ApiForbiddenResponse({ description: FORBIDDEN })
  reviewList(@CurrentUser() user: AuthUser): Promise<ReviewListDto> {
    return this.modes.reviewList(user);
  }

  @Post('review/rounds')
  @HttpCode(200)
  @ApiOperation({ summary: 'Revisão dos erros: a round with up to 10 of the errors on the list' })
  @ApiOkResponse({ type: MixedRoundDto })
  @ApiForbiddenResponse({ description: FORBIDDEN })
  @ApiConflictResponse({ description: 'No errors to review (or only sound errors, with `withoutSound`)' })
  openReview(@CurrentUser() user: AuthUser, @Body() body: StartReviewDto): Promise<MixedRoundDto> {
    return this.modes.openReview(user, body?.withoutSound ?? false);
  }

  @Get('students/me/summary')
  @ApiOperation({ summary: 'Start screen: days in a row and the number of errors to review' })
  @ApiOkResponse({ type: StudentSummaryDto })
  @ApiForbiddenResponse({ description: FORBIDDEN })
  summary(@CurrentUser() user: AuthUser): Promise<StudentSummaryDto> {
    return this.modes.summary(user);
  }
}
