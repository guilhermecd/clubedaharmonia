import { Module } from '@nestjs/common';
import { ClassroomsModule } from '../classrooms/classrooms.module.js';
import { GamesModule } from '../games/games.module.js';
import { ModesModule } from '../modes/modes.module.js';
import { TrailModule } from '../trail/trail.module.js';
import { AssignmentsService } from './assignments.service.js';
import { ClassProgressService } from './class-progress.service.js';
import { ClassTrailService } from './class-trail.service.js';
import { StudentReportService } from './student-report.service.js';
import { TeachingController } from './teaching.controller.js';

/** The teacher's side of the trail: tasks, the class's trail, a student's report, today. */
@Module({
  imports: [ClassroomsModule, TrailModule, GamesModule, ModesModule],
  controllers: [TeachingController],
  providers: [AssignmentsService, ClassProgressService, ClassTrailService, StudentReportService],
})
export class TeachingModule {}
