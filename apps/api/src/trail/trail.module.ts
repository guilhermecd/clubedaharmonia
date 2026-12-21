import { Module } from '@nestjs/common';
import { ClassroomsModule } from '../classrooms/classrooms.module.js';
import { TrailController } from './trail.controller.js';
import { TrailReleaseService } from './trail-release.service.js';
import { TrailService } from './trail.service.js';

@Module({
  imports: [ClassroomsModule],
  controllers: [TrailController],
  providers: [TrailService, TrailReleaseService],
  exports: [TrailService, TrailReleaseService],
})
export class TrailModule {}
