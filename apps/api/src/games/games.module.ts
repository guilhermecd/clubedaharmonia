import { Module } from '@nestjs/common';
import { TrailModule } from '../trail/trail.module.js';
import { GamesController } from './games.controller.js';
import { GamesService } from './games.service.js';
import { TrailRoundsController } from './trail-rounds.controller.js';

@Module({
  imports: [TrailModule],
  controllers: [GamesController, TrailRoundsController],
  providers: [GamesService],
  exports: [GamesService],
})
export class GamesModule {}
