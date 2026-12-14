import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { generateInviteCode, nicknameKey } from '../common/codes.js';
import { hashSecret } from '../common/secrets.js';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * DEVELOPMENT ONLY. A clean class for teachers to try the trail on their phones: for the demo
 * teacher (demo@clube.local), 3 made-up students with no progress at all, PIN 1234. Run again
 * to start over (the old class, its students and their rounds are deleted).
 */
const DEMO_EMAIL = 'demo@clube.local';
/** Name the students see: "Prof. Ana pediu até sexta". */
const DEMO_NAME = 'Ana';
const CLASS_NAME = 'Teste com professores';
const STUDENTS = ['Ana', 'Beto', 'Cris'];
const PIN = '1234';

const url = process.env.DATABASE_URL ?? '';
if (process.env.NODE_ENV === 'production' || !/localhost|127\.0\.0\.1/.test(url)) {
  throw new Error('seed-pilot-class only runs on a local development database');
}

const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
const prisma = app.get(PrismaService);
try {
  const teacher = await prisma.user.findFirstOrThrow({ where: { email: DEMO_EMAIL, kind: 'teacher' } });
  await prisma.user.update({ where: { id: teacher.id }, data: { name: DEMO_NAME } });
  const school = await prisma.school.findFirstOrThrow({ where: { members: { some: { usersId: teacher.id } } } });

  const old = await prisma.classroom.findMany({
    where: { teacherId: teacher.id, name: CLASS_NAME },
    include: { enrollments: true },
  });
  await prisma.user.deleteMany({ where: { id: { in: old.flatMap((c) => c.enrollments.map((e) => e.studentId)) } } });
  await prisma.classroom.deleteMany({ where: { id: { in: old.map((c) => c.id) } } });

  const classroom = await prisma.classroom.create({
    data: { schoolsId: school.id, teacherId: teacher.id, name: CLASS_NAME, inviteCode: generateInviteCode() },
  });
  const pinHash = await hashSecret(PIN);
  for (const nickname of STUDENTS) {
    const student = await prisma.user.create({ data: { kind: 'student', nickname, pinHash } });
    await prisma.enrollment.create({
      data: { classroomsId: classroom.id, studentId: student.id, nickname, nicknameKey: nicknameKey(nickname) },
    });
  }
  console.log(
    `Turma "${CLASS_NAME}" (código ${classroom.inviteCode}): ${STUDENTS.join(', ')}, PIN ${PIN}, sem progresso.`,
  );
} finally {
  await app.close();
}
