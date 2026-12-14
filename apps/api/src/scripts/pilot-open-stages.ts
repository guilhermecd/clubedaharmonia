import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TrailService } from '../trail/trail.service.js';

/**
 * DEVELOPMENT ONLY, until the teacher screens of the trail exist (part E). Opens stages by hand
 * for every student of the teachers' test class ("Teste com professores"), as the teacher would:
 * `pnpm pilot:open T2 T3` opens the first part of T2 and of T3. Same rule as the API route.
 */
const DEMO_EMAIL = 'demo@clube.local';
const CLASS_NAME = 'Teste com professores';

const url = process.env.DATABASE_URL ?? '';
if (process.env.NODE_ENV === 'production' || !/localhost|127\.0\.0\.1/.test(url)) {
  throw new Error('pilot-open-stages only runs on a local development database');
}
const stages = process.argv.slice(2).filter((s) => /^T\d+$/.test(s));
if (stages.length === 0) throw new Error('say which stages to open, e.g. pnpm pilot:open T2 T3');

const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
try {
  const prisma = app.get(PrismaService);
  const teacher = await prisma.user.findFirstOrThrow({ where: { email: DEMO_EMAIL, kind: 'teacher' } });
  const classroom = await prisma.classroom.findFirstOrThrow({
    where: { teacherId: teacher.id, name: CLASS_NAME, deletedAt: null },
  });
  const trail = app.get(TrailService);
  for (const stage of stages) {
    const { opened } = await trail.unlock({ id: teacher.id, kind: 'teacher' }, classroom.id, { stage });
    console.log(`${stage}: aberta para ${opened} aluno(s) da turma ${classroom.inviteCode}.`);
  }
} finally {
  await app.close();
}
