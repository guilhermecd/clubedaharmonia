import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/auth/decorators.js';
import { CreateLightningRoundDto, LightningRoundDto } from './dto/lightning-round.dto.js';
import { GamesService } from './games.service.js';

@ApiTags('games')
@ApiBearerAuth()
@Controller('games')
export class GamesController {
  constructor(private readonly games: GamesService) {}

  // Teachers can open a round too, to try it (temporary, until the start screen exists)
  @Roles('student', 'teacher')
  @Post('lightning/rounds')
  @HttpCode(200)
  @ApiOperation({ summary: 'Draws a Lightning round of 10 questions for a stage of the trail' })
  @ApiOkResponse({ type: LightningRoundDto })
  createLightningRound(@Body() body: CreateLightningRoundDto): LightningRoundDto {
    return this.games.drawLightningRound(body.stage);
  }
}
