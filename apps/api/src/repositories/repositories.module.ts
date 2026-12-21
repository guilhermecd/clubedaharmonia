import { Global, Module } from '@nestjs/common';
import { AnswersRepository } from './answers.repository.js';
import { AssignmentsRepository } from './assignments.repository.js';
import { ClassroomsRepository } from './classrooms.repository.js';
import { EnrollmentsRepository } from './enrollments.repository.js';
import { GameSessionsRepository } from './game-sessions.repository.js';
import { HealthRepository } from './health.repository.js';
import { ReviewItemsRepository } from './review-items.repository.js';
import { SchoolsRepository } from './schools.repository.js';
import { StageProgressRepository } from './stage-progress.repository.js';
import { TrailReleasesRepository } from './trail-releases.repository.js';
import { UsersRepository } from './users.repository.js';

const REPOSITORIES = [
  AnswersRepository,
  AssignmentsRepository,
  ClassroomsRepository,
  EnrollmentsRepository,
  GameSessionsRepository,
  HealthRepository,
  ReviewItemsRepository,
  SchoolsRepository,
  StageProgressRepository,
  TrailReleasesRepository,
  UsersRepository,
];

/**
 * Data access: one repository per kind of data, the only code that queries the database.
 * Services get them by injection; controllers never do. Global, because the same data serves
 * several modules (a class's enrollments, for one, serve the trail, the reports and the login).
 */
@Global()
@Module({ providers: REPOSITORIES, exports: REPOSITORIES })
export class RepositoriesModule {}
