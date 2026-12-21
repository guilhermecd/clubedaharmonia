import { T2 } from '@clube/games';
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
 * The move of T2 to content 2.0, only simulated: T2 keeps its eight parts and their 18 levels, so
 * nothing is replaced (unlike T4.8). A part in progress goes to the same level of 2.0 with no good
 * rounds of 1.0; a finished one stays finished under 1.0. T2.7 keeps its code and its 1.0
 * conclusions (decision 7 of 18/12/2026), which are never evidence of the new melodic
 * reconstruction (O16): nothing is offered or locked for them now.
 */
describe('migration of T2 to 2.0, simulated', () => {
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

  const parts = T2.substages.map((s) => s.id);
  const done = (studentId: string, classroomsId: string, upTo: string) =>
    prisma.stageProgress.createMany({
      data: parts.slice(0, parts.indexOf(upTo) + 1).map((substage) => ({
        studentId,
        classroomsId,
        stage: 'T2',
        substage,
        level: 2,
        goodRounds: 2,
        completedAt: new Date('2026-12-10'),
        contentVersion: '1.0',
      })),
    });
  const playing = (studentId: string, classroomsId: string, substage: string, level: number, goodRounds: number) =>
    prisma.stageProgress.create({
      data: { studentId, classroomsId, stage: 'T2', substage, level, goodRounds, contentVersion: '1.0' },
    });

  async function classWithFourStudents() {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'mig2');
    const ana = await joinAsStudent(app, inviteCode, 'Ana');
    const bia = await joinAsStudent(app, inviteCode, 'Bia');
    const caio = await joinAsStudent(app, inviteCode, 'Caio');
    await joinAsStudent(app, inviteCode, 'Dani');
    // Ana finished the whole stage in 1.0
    await done(ana.studentId, classroomId, 'T2.8');
    // Bia is in T2.7, level 2, with one good round and a round of 1.0 still open
    await done(bia.studentId, classroomId, 'T2.6');
    await playing(bia.studentId, classroomId, 'T2.7', 2, 1);
    const open = { body: await openRoundOfV1(app, bia.studentId, classroomId, 'T2.7') };
    // Caio is at the start of T2.4
    await done(caio.studentId, classroomId, 'T2.3');
    await playing(caio.studentId, classroomId, 'T2.4', 1, 0);
    // Dani only has what the teacher released to the class
    await api(app)
      .put(`/classrooms/${classroomId}/trail/released`)
      .auth(token, { type: 'bearer' })
      .send({ substages: ['T2.1', 'T2.7'], released: true })
      .expect(200);
    return { openRound: open.body.sessionId as string };
  }

  it('keeps every conclusion, unlock, answer and round; moves only what is in progress; nothing replaced', async () => {
    const { openRound } = await classWithFourStudents();
    const rowsBefore = await prisma.stageProgress.findMany({ orderBy: { id: 'asc' } });
    const answersBefore = await prisma.answer.count();
    const t3 = rowsBefore.filter((r) => r.stage === 'T2').length;

    const report = await simulateMigration(prisma, 'T2', '2.0');

    expect(report).toMatchObject({
      stage: 'T2',
      to: '2.0',
      parts: t3,
      // in progress: Bia's T2.7 and Caio's T2.4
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
      substage: 'T2.7',
      finishedAt: null,
    });
    // old results never become evidence of 2.0 competencies
    expect(await prisma.answer.count({ where: { objectiveId: { not: null } } })).toBe(0);
  });

  it('going back to 1.0 moves the same parts back, loses nothing, and a second run moves nothing', async () => {
    await classWithFourStudents();
    // as after a real move: the parts in progress on 2.0
    await prisma.stageProgress.updateMany({
      where: { stage: 'T2', completedAt: null },
      data: { contentVersion: '2.0', goodRounds: 0 },
    });
    const report = await simulateMigration(prisma, 'T2', '1.0');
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
