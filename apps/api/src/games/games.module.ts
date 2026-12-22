import { Module } from '@nestjs/common';
import { ClassroomsModule } from '../classrooms/classrooms.module.js';
import { TrailModule } from '../trail/trail.module.js';
import { GamesController } from './games.controller.js';
import { GamesService } from './games.service.js';
import { ReviewService } from './review.service.js';
import { RoundRecoveryService } from './round-recovery.service.js';
import { TrailRoundsController } from './trail-rounds.controller.js';
import { TrialRoundsController } from './trial-rounds.controller.js';

@Module({
  imports: [ClassroomsModule, TrailModule],
  controllers: [GamesController, TrailRoundsController, TrialRoundsController],
  providers: [GamesService, ReviewService, RoundRecoveryService],
  exports: [GamesService, ReviewService, RoundRecoveryService],
})
export class GamesModule {}
