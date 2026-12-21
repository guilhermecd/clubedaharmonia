import { T4 } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { simulateMigration } from '../src/trail/version-migration.js';
import {
  api,
  createTestApp,
  openRoundOfV1,
  joinAsStudent,
  resetDatabase,
  teacherWithClassroom,
} from './support/test-app.js';

/**
 * The move of T4 to content 2.0, only simulated (docs/trilha/T4…/FICHA.md,
 * "Migração T4.8"): T4.8 keeps its code, its content changes (stems → listening).
 */
describe('migration of T4 to 2.0, simulated', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  afterAll(async () => {
    await app.close();
  });
  beforeEach(async () => {
    await resetDatabase(app);
  });

  const parts = T4.substages.map((s) => s.id);
  const done = (studentId: string, classroomsId: string, upTo: string) =>
    prisma.stageProgress.createMany({
      data: parts.slice(0, parts.indexOf(upTo) + 1).map((substage) => ({
        studentId,
        classroomsId,
        stage: 'T4',
        substage,
        level: 2,
        goodRounds: 2,
        completedAt: new Date('2026-12-10'),
        contentVersion: '1.0',
      })),
    });
  const playing = (studentId: string, classroomsId: string, substage: string, level: number, goodRounds: number) =>
    prisma.stageProgress.create({
      data: { studentId, classroomsId, stage: 'T4', substage, level, goodRounds, contentVersion: '1.0' },
    });

  async function classWithFourStudents() {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'mig');
    const ana = await joinAsStudent(app, inviteCode, 'Ana');
    const bia = await joinAsStudent(app, inviteCode, 'Bia');
    const caio = await joinAsStudent(app, inviteCode, 'Caio');
    const dani = await joinAsStudent(app, inviteCode, 'Dani');
    // Ana finished the stems (T4.8 1.0) and plays the review
    await done(ana.studentId, classroomId, 'T4.8');
    await playing(ana.studentId, classroomId, 'T4.9', 1, 0);
    // Bia is in the stems, level 2, with a round of 1.0 still open
    await done(bia.studentId, classroomId, 'T4.7');
    await playing(bia.studentId, classroomId, 'T4.8', 2, 1);
    const open = { body: await openRoundOfV1(app, bia.studentId, classroomId, 'T4.8') };
    // Caio has not reached T4.8
    await done(caio.studentId, classroomId, 'T4.4');
    await playing(caio.studentId, classroomId, 'T4.5', 2, 1);
    // Dani only has what the teacher released to the class
    await api(app)
      .put(`/classrooms/${classroomId}/trail/released`)
      .auth(token, { type: 'bearer' })
      .send({ substages: ['T4.1', 'T4.8'], released: true })
      .expect(200);
    return { classroomId, ana, bia, caio, dani, openRound: open.body.sessionId as string };
  }

  it('keeps every conclusion, unlock, answer and round; moves only what is in progress; offers the new T4.8', async () => {
    const { openRound } = await classWithFourStudents();
    const rowsBefore = await prisma.stageProgress.findMany({ orderBy: { id: 'asc' } });

    const report = await simulateMigration(prisma, 'T4', '2.0');

    expect(report).toMatchObject({
      stage: 'T4',
      to: '2.0',
      parts: rowsBefore.filter((r) => r.stage === 'T4').length,
      // in progress: Ana's T4.9, Bia's T4.8, Caio's T4.5
      changes: { moved: 3, keptCompleted: rowsBefore.filter((r) => r.stage === 'T4').length - 3, unchanged: 0 },
      historyRows: 3,
      // Ana finished the stems: the new T4.8 is offered, never required
      newContentOffered: 1,
      lostOpenParts: [],
      lostCompletions: [],
      answersChanged: 0,
      roundsChanged: 0,
      movedOnSecondRun: 0,
    });

    // a simulation leaves nothing behind
    expect(await prisma.stageProgress.findMany({ orderBy: { id: 'asc' } })).toEqual(rowsBefore);
    expect(await prisma.stageProgressHistory.count()).toBe(0);
    // Bia's open round stays a 1.0 round of stems
    expect(await prisma.gameSession.findUnique({ where: { id: openRound } })).toMatchObject({
      contentVersion: '1.0',
      substage: 'T4.8',
      finishedAt: null,
    });
  });

  it('a 1.0 completion of T4.8 is no evidence of the 2.0 listening (O12): no answer gets an objective', async () => {
    await classWithFourStudents();
    await simulateMigration(prisma, 'T4', '2.0');
    expect(await prisma.answer.count({ where: { objectiveId: { not: null } } })).toBe(0);
    const ana = await prisma.stageProgress.findMany({ where: { substage: 'T4.8', completedAt: { not: null } } });
    expect(ana.map((r) => r.contentVersion)).toEqual(['1.0']);
  });
});
