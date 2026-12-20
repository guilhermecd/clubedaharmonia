import { T1, planMigration } from '@clube/games';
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
 * The move of T1 to content 2.0, only simulated (block 5E). Unlike T2 to T4, T1 changes its
 * number of levels: a part in progress goes to the level of the approved map (T1.2 N6 → N5, T1.4
 * N2 → N1, T1.6 N4 → N3; T1.7 keeps N2 and gains a N3) with no good rounds of 1.0; a finished part
 * stays finished under 1.0; nothing is replaced.
 */
describe('migration of T1 to 2.0, simulated', () => {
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

  const parts = T1.substages.map((s) => s.id);
  const done = (studentId: string, classroomsId: string, upTo: string) =>
    prisma.stageProgress.createMany({
      data: parts.slice(0, parts.indexOf(upTo) + 1).map((substage) => ({
        studentId,
        classroomsId,
        stage: 'T1',
        substage,
        level: T1.substages.find((s) => s.id === substage)!.levels,
        goodRounds: 2,
        completedAt: new Date('2026-12-10'),
        contentVersion: '1.0',
      })),
    });
  const playing = (studentId: string, classroomsId: string, substage: string, level: number, goodRounds: number) =>
    prisma.stageProgress.create({
      data: { studentId, classroomsId, stage: 'T1', substage, level, goodRounds, contentVersion: '1.0' },
    });

  /** A student on each level whose number changes, and one who finished the stage. */
  async function classOnEveryChange() {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'mig1');
    const students = await Promise.all(
      ['Ana', 'Bia', 'Caio', 'Dani', 'Edu', 'Fabi'].map((name) => joinAsStudent(app, inviteCode, name)),
    );
    const [ana, bia, caio, dani, edu, fabi] = students as [(typeof students)[0], ...typeof students];
    await done(ana.studentId, classroomId, 'T1.7');
    // T1.2 level 6 (withdrawn in 2.0) with a good round, and a round of 1.0 still open
    await done(bia!.studentId, classroomId, 'T1.1');
    await playing(bia!.studentId, classroomId, 'T1.2', 6, 1);
    const open = { body: await openRoundOfV1(app, bia!.studentId, classroomId, 'T1.2') };
    await done(caio!.studentId, classroomId, 'T1.3');
    await playing(caio!.studentId, classroomId, 'T1.4', 2, 1);
    await done(dani!.studentId, classroomId, 'T1.5');
    await playing(dani!.studentId, classroomId, 'T1.6', 4, 1);
    await done(edu!.studentId, classroomId, 'T1.6');
    await playing(edu!.studentId, classroomId, 'T1.7', 2, 2);
    await done(fabi!.studentId, classroomId, 'T1.2');
    await playing(fabi!.studentId, classroomId, 'T1.3', 4, 0);
    await api(app)
      .put(`/classrooms/${classroomId}/trail/released`)
      .auth(token, { type: 'bearer' })
      .send({ substages: ['T1.5'], released: true })
      .expect(200);
    return { openRound: open.body.sessionId as string };
  }

  const progressOf = (
    rows: { substage: string; contentVersion: string; level: number; goodRounds: number; completedAt: Date | null }[],
  ) =>
    rows.map((r) => ({
      substage: r.substage,
      contentVersion: r.contentVersion as '1.0' | '2.0',
      level: r.level,
      goodRounds: r.goodRounds,
      completed: r.completedAt !== null,
    }));

  it('keeps every conclusion, unlock, answer and round; moves only what is in progress, by the map', async () => {
    const { openRound } = await classOnEveryChange();
    const rowsBefore = await prisma.stageProgress.findMany({ orderBy: { id: 'asc' } });
    const answersBefore = await prisma.answer.count();
    const t1 = rowsBefore.filter((r) => r.stage === 'T1').length;

    const report = await simulateMigration(prisma, 'T1', '2.0');

    expect(report).toMatchObject({
      stage: 'T1',
      to: '2.0',
      parts: t1,
      changes: { moved: 5, keptCompleted: t1 - 5, unchanged: 0 },
      historyRows: 5,
      newContentOffered: 0,
      lostOpenParts: [],
      lostCompletions: [],
      answersChanged: 0,
      roundsChanged: 0,
      movedOnSecondRun: 0,
    });
    // the levels of the approved map, with no good rounds of 1.0
    const moved = planMigration(progressOf(rowsBefore), '2.0')
      .filter((s) => s.change === 'moved')
      .map((s) => `${s.after.substage}:${s.before.level}->${s.after.level}:${s.after.goodRounds}`)
      .sort();
    expect(moved).toEqual(['T1.2:6->5:0', 'T1.3:4->4:0', 'T1.4:2->1:0', 'T1.6:4->3:0', 'T1.7:2->2:0']);
    // a simulation leaves nothing behind
    expect(await prisma.stageProgress.findMany({ orderBy: { id: 'asc' } })).toEqual(rowsBefore);
    expect(await prisma.stageProgressHistory.count()).toBe(0);
    expect(await prisma.answer.count()).toBe(answersBefore);
    expect(await prisma.gameSession.findUnique({ where: { id: openRound } })).toMatchObject({
      contentVersion: '1.0',
      substage: 'T1.2',
      finishedAt: null,
    });
    expect(await prisma.answer.count({ where: { objectiveId: { not: null } } })).toBe(0);
  });

  it('going back to 1.0 with the saved copy restores the level and the good rounds; a second run moves nothing', async () => {
    await classOnEveryChange();
    const original = progressOf(
      await prisma.stageProgress.findMany({ where: { stage: 'T1' }, orderBy: { id: 'asc' } }),
    );
    const there = planMigration(original, '2.0').map((s) => s.after);
    // back with the copy kept in stage_progress_history: the 1.0 level and good rounds again
    const back = planMigration(there, '1.0', (row) => original[there.indexOf(row)]).map((s) => s.after);
    expect(back).toEqual(original);
    // as after a real move, on the database: the parts in progress on 2.0
    for (const step of planMigration(original, '2.0')) {
      if (step.change !== 'moved') continue;
      await prisma.stageProgress.updateMany({
        where: { stage: 'T1', substage: step.before.substage, completedAt: null },
        data: { contentVersion: '2.0', level: step.after.level, goodRounds: 0 },
      });
    }
    const report = await simulateMigration(prisma, 'T1', '1.0');
    expect(report).toMatchObject({
      changes: { moved: 5 },
      lostOpenParts: [],
      lostCompletions: [],
      answersChanged: 0,
      roundsChanged: 0,
      movedOnSecondRun: 0,
    });
  });
});
