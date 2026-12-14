import { Module } from '@nestjs/common';
import { ClassroomsModule } from '../classrooms/classrooms.module.js';
import { ModesModule } from '../modes/modes.module.js';
import { TrailModule } from '../trail/trail.module.js';
import { TeachingController } from './teaching.controller.js';
import { TeachingService } from './teaching.service.js';

/** The teacher's side of the trail: tasks, the class's trail, a student's report, today. */
@Module({
  imports: [ClassroomsModule, TrailModule, ModesModule],
  controllers: [TeachingController],
  providers: [TeachingService],
})
export class TeachingModule {}
