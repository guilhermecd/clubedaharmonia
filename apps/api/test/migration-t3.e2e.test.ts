import { T3 } from '@clube/games';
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
 * The move of T3 to content 2.0, only simulated: T3 keeps its eight parts and their levels, so
 * nothing is replaced (unlike T4.8); a part in progress goes to the same level of 2.0 with no
 * good rounds of 1.0, a finished one stays finished under 1.0.
 */
describe('migration of T3 to 2.0, simulated', () => {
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

  const parts = T3.substages.map((s) => s.id);
  const done = (studentId: string, classroomsId: string, upTo: string) =>
    prisma.stageProgress.createMany({
      data: parts.slice(0, parts.indexOf(upTo) + 1).map((substage) => ({
        studentId,
        classroomsId,
        stage: 'T3',
        substage,
        level: 2,
        goodRounds: 2,
        completedAt: new Date('2026-12-10'),
        contentVersion: '1.0',
      })),
    });
  const playing = (studentId: string, classroomsId: string, substage: string, level: number, goodRounds: number) =>
    prisma.stageProgress.create({
      data: { studentId, classroomsId, stage: 'T3', substage, level, goodRounds, contentVersion: '1.0' },
    });

  async function classWithFourStudents() {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'mig3');
    const ana = await joinAsStudent(app, inviteCode, 'Ana');
    const bia = await joinAsStudent(app, inviteCode, 'Bia');
    const caio = await joinAsStudent(app, inviteCode, 'Caio');
    await joinAsStudent(app, inviteCode, 'Dani');
    // Ana finished the whole stage in 1.0
    await done(ana.studentId, classroomId, 'T3.8');
    // Bia is in T3.6, level 2, with one good round and a round of 1.0 still open
    await done(bia.studentId, classroomId, 'T3.5');
    await playing(bia.studentId, classroomId, 'T3.6', 2, 1);
    const open = { body: await openRoundOfV1(app, bia.studentId, classroomId, 'T3.6') };
    // Caio is at the start of T3.4
    await done(caio.studentId, classroomId, 'T3.3');
    await playing(caio.studentId, classroomId, 'T3.4', 1, 0);
    // Dani only has what the teacher released to the class
    await api(app)
      .put(`/classrooms/${classroomId}/trail/released`)
      .auth(token, { type: 'bearer' })
      .send({ substages: ['T3.1', 'T3.7'], released: true })
      .expect(200);
    return { openRound: open.body.sessionId as string };
  }

  it('keeps every conclusion, unlock, answer and round; moves only what is in progress; nothing replaced', async () => {
    const { openRound } = await classWithFourStudents();
    const rowsBefore = await prisma.stageProgress.findMany({ orderBy: { id: 'asc' } });
    const answersBefore = await prisma.answer.count();
    const t3 = rowsBefore.filter((r) => r.stage === 'T3').length;

    const report = await simulateMigration(prisma, 'T3', '2.0');

    expect(report).toMatchObject({
      stage: 'T3',
      to: '2.0',
      parts: t3,
      // in progress: Bia's T3.6 and Caio's T3.4
      changes: { moved: 2, keptCompleted: t3 - 2, unchanged: 0 },
      historyRows: 2,
      newContentOffered: 0,
      lostOpenParts: [],
      lostCompletions: [],
      answersChanged: 0,
      roundsChanged: 0,
      movedOnSecondRun: 0,
    });
    // a simulation leaves nothing behind
    expect(await prisma.stageProgress.findMany({ orderBy: { id: 'asc' } })).toEqual(rowsBefore);
    expect(await prisma.stageProgressHistory.count()).toBe(0);
    expect(await prisma.answer.count()).toBe(answersBefore);
    // Bia's open round stays a 1.0 round, graded from its saved copy
    expect(await prisma.gameSession.findUnique({ where: { id: openRound } })).toMatchObject({
      contentVersion: '1.0',
      substage: 'T3.6',
      finishedAt: null,
    });
    // old results never become evidence of 2.0 competencies
    expect(await prisma.answer.count({ where: { objectiveId: { not: null } } })).toBe(0);
  });

  it('going back to 1.0 moves the same parts back, loses nothing, and a second run moves nothing', async () => {
    await classWithFourStudents();
    // as after a real move: the parts in progress on 2.0
    await prisma.stageProgress.updateMany({
      where: { stage: 'T3', completedAt: null },
      data: { contentVersion: '2.0', goodRounds: 0 },
    });
    const report = await simulateMigration(prisma, 'T3', '1.0');
    expect(report).toMatchObject({
      changes: { moved: 2 },
      lostOpenParts: [],
      lostCompletions: [],
      answersChanged: 0,
      roundsChanged: 0,
      movedOnSecondRun: 0,
    });
  });
});
