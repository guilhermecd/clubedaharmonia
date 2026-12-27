import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { localDate } from '../src/reports/week.js';
import {
  answerRound,
  answerTo,
  api,
  createTestApp,
  joinAsStudent,
  questionsOf,
  resetDatabase,
  teacherWithClassroom,
} from './support/test-app.js';

/** Stamps (gamificação v1): one per part finished by the trail rule, only the student's own. */
describe('stamps', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  const get = (token: string, path: string) => api(app).get(path).auth(token, { type: 'bearer' });
  const post = (token: string, path: string, body: object = {}) =>
    api(app).post(path).auth(token, { type: 'bearer' }).send(body);
  const open = async (token: string, substage: string) =>
    (await post(token, '/trail/rounds', { substage }).expect(200)).body.sessionId as string;
  const stamps = async (token: string) => (await get(token, '/trail/stamps').expect(200)).body.stamps;
  const stageStamps = async (token: string) => (await get(token, '/trail/stamps').expect(200)).body.stages;

  it('a part finished by the trail rule gives one stamp, announced once; sending the last answer again does not', async () => {
    const { inviteCode } = await teacherWithClassroom(app, 'stamp-one');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    expect(await stamps(lia.token)).toEqual([]);

    // T1.1: 2 good rounds on its only level
    const first = await answerRound(app, lia.token, await open(lia.token, 'T1.1'), 10);
    expect(first.trail).toMatchObject({ outcome: 'goodRound', stampEarned: false });
    const lastRound = await open(lia.token, 'T1.1');
    const done = await answerRound(app, lia.token, lastRound, 10);
    expect(done.trail).toMatchObject({
      outcome: 'substageDone',
      substage: 'T1.1',
      stampEarned: true,
      stageStampEarned: false,
    });
    expect(await stageStamps(lia.token)).toEqual([]);
    expect(await stamps(lia.token)).toEqual([{ stage: 'T1', substage: 'T1.1', earnedOn: localDate(new Date()) }]);

    // the grade of the last answer was lost on the way: the same answer again gets the grade
    // without the trail result (nothing to announce), and no second stamp
    const questions = await questionsOf(app, lastRound);
    const again = await post(lia.token, `/games/sessions/${lastRound}/answers`, {
      position: 9,
      ...answerTo(questions[9]!, true),
    }).expect(200);
    expect(again.body.trail).toBeUndefined();
    expect(await stamps(lia.token)).toHaveLength(1);
  });

  it('two rounds of the same part open at once: only the one that finishes it earns the stamp', async () => {
    const { inviteCode } = await teacherWithClassroom(app, 'stamp-tabs');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await answerRound(app, lia.token, await open(lia.token, 'T1.1'), 10);
    // three tabs, opened before the part is done
    const [a, b, c] = [await open(lia.token, 'T1.1'), await open(lia.token, 'T1.1'), await open(lia.token, 'T1.1')];
    expect(new Set([a, b, c]).size).toBe(3);

    expect((await answerRound(app, lia.token, a, 10)).trail).toMatchObject({ stampEarned: true });
    // finished later, with a high and with a low grade: the part was already done
    expect((await answerRound(app, lia.token, b, 10)).trail).toMatchObject({ stampEarned: false });
    expect((await answerRound(app, lia.token, c, 3)).trail).toMatchObject({ stampEarned: false });
    expect(await stamps(lia.token)).toHaveLength(1);
  });

  it('a part opened by the teacher, for the student or for the class, gives no stamp', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'stamp-teacher');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await post(teacher, `/classrooms/${classroomId}/trail/unlock`, { stage: 'T3', studentIds: [lia.studentId] }).expect(
      200,
    );
    await api(app)
      .put(`/classrooms/${classroomId}/trail/released`)
      .auth(teacher, { type: 'bearer' })
      .send({ substages: ['T2.1', 'T2.2'], released: true })
      .expect(200);
    expect(await stamps(lia.token)).toEqual([]);
  });

  it('the last part of a stage: the stage is done and its stamp is announced too', async () => {
    const { classroomId, inviteCode } = await teacherWithClassroom(app, 'stamp-stage');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await prisma.stageProgress.createMany({
      data: ['T1.2', 'T1.3', 'T1.4', 'T1.5', 'T1.6', 'T1.7'].map((substage) => ({
        studentId: lia.studentId,
        classroomsId: classroomId,
        stage: 'T1',
        substage,
        level: 9,
        goodRounds: 2,
        completedAt: new Date(),
      })),
    });
    await answerRound(app, lia.token, await open(lia.token, 'T1.1'), 10);
    const last = await answerRound(app, lia.token, await open(lia.token, 'T1.1'), 10);
    expect(last.trail).toMatchObject({
      outcome: 'stageDone',
      substage: 'T1.1',
      stampEarned: true,
      stageStampEarned: true,
    });
    expect(await stageStamps(lia.token)).toEqual([{ stage: 'T1', earnedOn: localDate(new Date()) }]);
    expect((await stamps(lia.token)).map((s: { substage: string }) => s.substage)).toEqual([
      'T1.1',
      'T1.2',
      'T1.3',
      'T1.4',
      'T1.5',
      'T1.6',
      'T1.7',
    ]);
  });

  it("the stage's sticker comes from its parts: who finished it before has it, once, even if the last answer is sent again", async () => {
    const { classroomId, inviteCode } = await teacherWithClassroom(app, 'stamp-stage-before');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const t1 = ['T1.2', 'T1.3', 'T1.4', 'T1.5', 'T1.6', 'T1.7'];
    await prisma.stageProgress.createMany({
      data: t1.map((substage, i) => ({
        studentId: lia.studentId,
        classroomsId: classroomId,
        stage: 'T1',
        substage,
        level: 9,
        goodRounds: 2,
        // the last part finished on the 14th, at 23:00 in São Paulo: the stage on the 14th
        completedAt: new Date(i === 5 ? '2026-12-15T02:00:00Z' : '2026-12-10T15:00:00Z'),
      })),
    });
    // one part missing: no sticker for the stage yet
    expect(await stageStamps(lia.token)).toEqual([]);
    await answerRound(app, lia.token, await open(lia.token, 'T1.1'), 10);
    const lastRound = await open(lia.token, 'T1.1');
    const done = await answerRound(app, lia.token, lastRound, 10);
    expect(done.trail).toMatchObject({ outcome: 'stageDone', stageStampEarned: true });
    expect(await stageStamps(lia.token)).toEqual([{ stage: 'T1', earnedOn: localDate(new Date()) }]);
    // the grade of the last answer was lost: sending it again announces nothing and adds nothing
    const questions = await questionsOf(app, lastRound);
    const again = await post(lia.token, `/games/sessions/${lastRound}/answers`, {
      position: 9,
      ...answerTo(questions[9]!, true),
    }).expect(200);
    expect(again.body.trail).toBeUndefined();
    expect(await stageStamps(lia.token)).toHaveLength(1);
    expect(await stamps(lia.token)).toHaveLength(7);

    // a student who finished the whole stage before this phase: the sticker without playing again
    const teo = await joinAsStudent(app, inviteCode, 'Teo');
    await prisma.stageProgress.createMany({
      data: ['T1.1', ...t1].map((substage, i) => ({
        studentId: teo.studentId,
        classroomsId: classroomId,
        stage: 'T1',
        substage,
        completedAt: new Date(i === 6 ? '2026-12-15T02:00:00Z' : '2026-12-10T15:00:00Z'),
      })),
    });
    expect(await stageStamps(teo.token)).toEqual([{ stage: 'T1', earnedOn: '2026-12-14' }]);
  });

  it('parts opened by the teacher and not finished give no stage sticker', async () => {
    const { classroomId, inviteCode } = await teacherWithClassroom(app, 'stamp-stage-opened');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await prisma.stageProgress.createMany({
      data: ['T1.1', 'T1.2', 'T1.3', 'T1.4', 'T1.5', 'T1.6', 'T1.7'].map((substage) => ({
        studentId: lia.studentId,
        classroomsId: classroomId,
        stage: 'T1',
        substage,
        unlockedBy: 'teacher' as const,
        completedAt: substage === 'T1.7' ? null : new Date(),
      })),
    });
    expect(await stageStamps(lia.token)).toEqual([]);
  });

  it('parts finished before (content 1.0) keep their stamp, with the day in São Paulo, in trail order', async () => {
    const { classroomId, inviteCode } = await teacherWithClassroom(app, 'stamp-old');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await prisma.stageProgress.createMany({
      data: [
        // 23:00 of 12 December in São Paulo is already the 13th in UTC
        { substage: 'T2.1', stage: 'T2', contentVersion: '1.0', completedAt: new Date('2026-12-13T02:00:00Z') },
        { substage: 'T1.2', stage: 'T1', contentVersion: '1.0', completedAt: new Date('2026-12-10T15:00:00Z') },
        // reached but not finished: no stamp
        { substage: 'T2.2', stage: 'T2', contentVersion: '2.0', completedAt: null },
      ].map((row) => ({ ...row, studentId: lia.studentId, classroomsId: classroomId, level: 1, goodRounds: 0 })),
    });
    expect(await stamps(lia.token)).toEqual([
      { stage: 'T1', substage: 'T1.2', earnedOn: '2026-12-10' },
      { stage: 'T2', substage: 'T2.1', earnedOn: '2026-12-12' },
    ]);
  });

  it("a student sees only their own stamps; a teacher cannot read a student's", async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'stamp-own');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const teo = await joinAsStudent(app, inviteCode, 'Teo');
    const other = await teacherWithClassroom(app, 'stamp-other');
    const ana = await joinAsStudent(app, other.inviteCode, 'Ana');
    await prisma.stageProgress.create({
      data: {
        studentId: lia.studentId,
        classroomsId: classroomId,
        stage: 'T1',
        substage: 'T1.1',
        completedAt: new Date(),
      },
    });
    expect(await stamps(lia.token)).toHaveLength(1);
    expect(await stamps(teo.token)).toEqual([]);
    expect(await stamps(ana.token)).toEqual([]);
    await get(teacher, '/trail/stamps').expect(403);
    await api(app).get('/trail/stamps').expect(401);
  });
});
