import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module.js';
import { ClassroomsModule } from './classrooms/classrooms.module.js';
import { rateLimitOptions } from './common/rate-limit.js';
import { validateEnv } from './config/env.js';
import { GamesModule } from './games/games.module.js';
import { ModesModule } from './modes/modes.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { TeachingModule } from './teaching/teaching.module.js';
import { StageCatalogModule } from './trail/stage-catalog.js';
import { TrailModule } from './trail/trail.module.js';
import { HealthModule } from './health/health.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RepositoriesModule } from './repositories/repositories.module.js';
import { SchoolsModule } from './schools/schools.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ThrottlerModule.forRoot(rateLimitOptions),
    PrismaModule,
    RepositoriesModule,
    StageCatalogModule,
    AuthModule,
    HealthModule,
    UsersModule,
    SchoolsModule,
    ClassroomsModule,
    GamesModule,
    ReportsModule,
    TrailModule,
    ModesModule,
    TeachingModule,
  ],
})
export class AppModule {}
