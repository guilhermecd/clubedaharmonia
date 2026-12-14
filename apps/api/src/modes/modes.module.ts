import { Module } from '@nestjs/common';
import { GamesModule } from '../games/games.module.js';
import { TrailModule } from '../trail/trail.module.js';
import { ModesController } from './modes.controller.js';
import { ModesService } from './modes.service.js';

/** Treino livre, Desafio do dia and Revisão dos erros. */
@Module({
  imports: [TrailModule, GamesModule],
  controllers: [ModesController],
  providers: [ModesService],
  exports: [ModesService],
})
export class ModesModule {}
