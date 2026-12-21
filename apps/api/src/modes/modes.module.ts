import { Module } from '@nestjs/common';
import { ClassroomsModule } from '../classrooms/classrooms.module.js';
import { GamesModule } from '../games/games.module.js';
import { TrailModule } from '../trail/trail.module.js';
import { ModesController } from './modes.controller.js';
import { DailyChallengeService } from './daily-challenge.service.js';
import { ModesService } from './modes.service.js';

/** Treino livre, Desafio do dia and Revisão dos erros. */
@Module({
  imports: [ClassroomsModule, TrailModule, GamesModule],
  controllers: [ModesController],
  providers: [ModesService, DailyChallengeService],
  exports: [ModesService, DailyChallengeService],
})
export class ModesModule {}
