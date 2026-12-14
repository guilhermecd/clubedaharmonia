import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { setupApp } from '../../src/setup-app.js';

export async function createTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  setupApp(app);
  await app.init();
  return app;
}

/** Empties every table of the test database. */
export async function resetDatabase(app: INestApplication): Promise<void> {
  const prisma = app.get(PrismaService);
  await prisma.$executeRawUnsafe(
    'truncate table review_items, answers, game_sessions, stage_progress, assignments_has_users, assignments, enrollments, classrooms, schools_has_users, schools, users cascade',
  );
}

export function api(app: INestApplication) {
  return request(app.getHttpServer());
}

/** Creates a teacher with a school and a classroom. Returns their tokens and ids. */
export async function teacherWithClassroom(app: INestApplication, prefix: string) {
  const teacher = await api(app)
    .post('/auth/teachers/register')
    .send({ name: `Teacher ${prefix}`, email: `${prefix}@test.local`, password: 'long password' })
    .expect(201);
  const token: string = teacher.body.accessToken;
  const school = await api(app)
    .post('/schools')
    .auth(token, { type: 'bearer' })
    .send({ name: `School ${prefix}` })
    .expect(201);
  const classroom = await api(app)
    .post('/classrooms')
    .auth(token, { type: 'bearer' })
    .send({ schoolId: school.body.id, name: `Class ${prefix}` })
    .expect(201);
  return {
    token,
    teacherId: teacher.body.user.id as string,
    schoolId: school.body.id as string,
    classroomId: classroom.body.id as string,
    inviteCode: classroom.body.inviteCode as string,
  };
}

export async function joinAsStudent(app: INestApplication, inviteCode: string, nickname: string, pin = '1234') {
  const response = await api(app).post('/auth/students/join').send({ inviteCode, nickname, pin }).expect(201);
  return { token: response.body.accessToken as string, studentId: response.body.user.id as string };
}
