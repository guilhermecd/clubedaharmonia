import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { applyMigration, revertMigration, simulateMigration } from '../src/trail/version-migration.js';
import {
  api,
  createTestApp,
  joinAsStudent,
  openRoundOfV1,
  resetDatabase,
  teacherWithClassroom,
} from './support/test-app.js';

/**
 * Phase 6: content 2.0 is the only one played. Progress of 1.0 left unfinished waits for the
 * real move (`pnpm migration:v2 --apply`, only with the owner's authorization), which keeps a
 * copy of each part it moves, can run again without moving anything, and can be undone.
 */
describe('content 2.0 official: what waits for the move, and the real move', () => {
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

  const row = (studentId: string, classroomsId: string, substage: string, level: number, extra = {}) =>
    prisma.stageProgress.create({
      data: {
        studentId,
        classroomsId,
        stage: substage.split('.')[0]!,
        substage,
        level,
        goodRounds: 1,
        contentVersion: '1.0',
        ...extra,
      },
    });

  /** Ana finished T1.1 in 1.0 and is on T1.2 level 6 (gone in 2.0) with a 1.0 round open; Bia is on T3.6. */
  async function classFromV1() {
    const { classroomId, inviteCode } = await teacherWithClassroom(app, 'mig-apply');
    const ana = await joinAsStudent(app, inviteCode, 'Ana');
    const bia = await joinAsStudent(app, inviteCode, 'Bia');
    await row(ana.studentId, classroomId, 'T1.1', 1, { goodRounds: 2, completedAt: new Date('2026-12-10') });
    await row(ana.studentId, classroomId, 'T1.2', 6);
    await row(bia.studentId, classroomId, 'T3.6', 2);
    const open = await openRoundOfV1(app, ana.studentId, classroomId, 'T1.2', 6);
    return { classroomId, ana, bia, openRound: open.sessionId };
  }

  it('before the move: a 1.0 part in progress waits (409), a 1.0 round left open is closed (409)', async () => {
    const { ana, openRound } = await classFromV1();
    await api(app).post('/trail/rounds').auth(ana.token, { type: 'bearer' }).send({ substage: 'T1.2' }).expect(409);
    await api(app)
      .post(`/games/sessions/${openRound}/answers`)
      .auth(ana.token, { type: 'bearer' })
      .send({ position: 0, optionIndex: 0 })
      .expect(409);
    // a part finished in 1.0 still opens the next one, and the trail still shows it
    const { body } = await api(app).get('/trail/stages/T1').auth(ana.token, { type: 'bearer' }).expect(200);
    expect(JSON.stringify(body)).toContain('T1.2');
  });

  it('the real move keeps a copy, opens the part in 2.0, and a second run moves nothing', async () => {
    const { ana, bia, openRound } = await classFromV1();
    const answersBefore = await prisma.answer.count();
    const [t1, t3] = await applyMigration(prisma, ['T1', 'T3'], '2.0');
    expect(t1).toMatchObject({ changes: { moved: 1, keptCompleted: 1 }, historyRows: 1, lostOpenParts: [] });
    expect(t3).toMatchObject({ changes: { moved: 1 }, historyRows: 1, lostCompletions: [] });
    expect(t1!.runId).toBe(t3!.runId);
    // T1.2 level 6 is level 5 in 2.0, with no good rounds of 1.0; the copy keeps how it was
    expect(
      await prisma.stageProgress.findFirst({ where: { studentId: ana.studentId, substage: 'T1.2' } }),
    ).toMatchObject({ contentVersion: '2.0', level: 5, goodRounds: 0 });
    expect(await prisma.stageProgressHistory.findFirst({ where: { substage: 'T1.2' } })).toMatchObject({
      contentVersion: '1.0',
      level: 6,
      goodRounds: 1,
      movedTo: '2.0',
      runId: t1!.runId,
    });
    // the finished part keeps its 1.0 completion; the open 1.0 round and the answers stay as they were
    expect(
      await prisma.stageProgress.findFirst({ where: { studentId: ana.studentId, substage: 'T1.1' } }),
    ).toMatchObject({ contentVersion: '1.0' });
    expect(await prisma.gameSession.findUnique({ where: { id: openRound } })).toMatchObject({ contentVersion: '1.0' });
    expect(await prisma.answer.count()).toBe(answersBefore);
    // now the parts play, in 2.0
    const { body } = await api(app)
      .post('/trail/rounds')
      .auth(ana.token, { type: 'bearer' })
      .send({ substage: 'T1.2' })
      .expect(200);
    expect(body).toMatchObject({ level: 5, levels: 5 });
    await api(app).post('/trail/rounds').auth(bia.token, { type: 'bearer' }).send({ substage: 'T3.6' }).expect(200);
    // idempotent: a second run moves nothing and writes no copy
    const again = await applyMigration(prisma, ['T1', 'T3'], '2.0');
    expect(again.map((r) => r.changes.moved)).toEqual([0, 0]);
    expect(await prisma.stageProgressHistory.count()).toBe(2);
    expect((await simulateMigration(prisma, 'T1', '2.0')).changes.moved).toBe(0);
  });

  it('undoing a run puts each part back from its copy, keeps what was finished since, and runs once', async () => {
    const { ana, bia } = await classFromV1();
    const [t1] = await applyMigration(prisma, ['T1', 'T3'], '2.0');
    // Bia finished T3.6 on 2.0 after the move: it stays finished
    await prisma.stageProgress.updateMany({
      where: { studentId: bia.studentId, substage: 'T3.6' },
      data: { completedAt: new Date('2026-12-21'), goodRounds: 2 },
    });
    const report = await revertMigration(prisma, t1!.runId);
    expect(report).toEqual({ runId: t1!.runId, restored: 1, keptFinished: 1, gone: 0 });
    expect(
      await prisma.stageProgress.findFirst({ where: { studentId: ana.studentId, substage: 'T1.2' } }),
    ).toMatchObject({ contentVersion: '1.0', level: 6, goodRounds: 1 });
    expect(
      await prisma.stageProgress.findFirst({ where: { studentId: bia.studentId, substage: 'T3.6' } }),
    ).toMatchObject({ contentVersion: '2.0', completedAt: new Date('2026-12-21') });
    // the copies stay, marked as undone; undoing again does nothing
    expect(await prisma.stageProgressHistory.count({ where: { deletedAt: { not: null } } })).toBe(2);
    expect(await revertMigration(prisma, t1!.runId)).toEqual({
      runId: t1!.runId,
      restored: 0,
      keptFinished: 0,
      gone: 0,
    });
  });

  it('a student deleted on request (LGPD) takes the copies with them', async () => {
    const { ana } = await classFromV1();
    await applyMigration(prisma, ['T1'], '2.0');
    expect(await prisma.stageProgressHistory.count({ where: { studentId: ana.studentId } })).toBe(1);
    await prisma.user.delete({ where: { id: ana.studentId } });
    expect(await prisma.stageProgressHistory.count()).toBe(0);
  });
});
