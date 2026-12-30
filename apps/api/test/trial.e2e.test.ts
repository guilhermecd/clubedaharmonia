import { saoPauloDate } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  OPEN_TRAIL,
  answerRound,
  api,
  createTestApp,
  joinAsStudent,
  openPart,
  resetDatabase,
  teacherWithClassroom,
} from './support/test-app.js';

describe('the teacher tries the trail', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  const get = async (token: string, path: string) =>
    (await api(app).get(path).auth(token, { type: 'bearer' }).expect(200)).body;
  const open = (token: string, classroomId: string, substage: string, level = 1) =>
    api(app)
      .post(`/classrooms/${classroomId}/trail/trial-rounds`)
      .auth(token, { type: 'bearer' })
      .send({ substage, level });
  /** A whole round of the teacher, with this many right answers. */
  const tryPart = async (token: string, classroomId: string, substage: string, right: number) => {
    const { body: round } = await open(token, classroomId, substage).expect(200);
    return { round, grade: await answerRound(app, token, round.sessionId, right) };
  };

  it('a fixed seed only where parts can be previewed: refused here (PREVIEW_PARTS off)', async () => {
    const { token, classroomId } = await teacherWithClassroom(app, 'seed');
    const withSeed = { substage: 'T1.1', level: 1, seed: 12345 };
    await api(app)
      .post(`/classrooms/${classroomId}/trail/trial-rounds`)
      .auth(token, { type: 'bearer' })
      .send(withSeed)
      .expect(403);
    await api(app).post('/trail/trial-rounds').auth(token, { type: 'bearer' }).send(withSeed).expect(403);
    // students have no such field: their rounds always draw the seed
    const { inviteCode } = await teacherWithClassroom(app, 'seed2');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await api(app)
      .post('/trail/rounds')
      .auth(lia.token, { type: 'bearer' })
      .send({ substage: 'T1.1', seed: 12345 })
      .expect(400);
    // without a seed, the trial opens as before
    await open(token, classroomId, 'T1.1').expect(200);
  });

  it('opens every ready part, at every level, though nothing is open to the class', async () => {
    const { token, classroomId } = await teacherWithClassroom(app, 'x1');
    const parts = OPEN_TRAIL.flatMap((s) => s.substages).filter((s) => s.assetsReady);
    expect(parts).toHaveLength(32);
    for (const part of parts) {
      for (let level = 1; level <= part.levels; level++) {
        const { body } = await open(token, classroomId, part.id, level).expect(200);
        expect(body).toMatchObject({ substage: part.id, level, levels: part.levels, game: part.game });
        expect(body.questions).toHaveLength(10);
        expect(JSON.stringify(body)).not.toMatch(/correctIndex|targets|seed/);
      }
    }
  });

  it('from Trilhas, a teacher with no class yet tries a part; a student cannot', async () => {
    const { body: teacher } = await api(app)
      .post('/auth/teachers/register')
      .send({ name: 'Bia', email: 'x0@test.local', password: 'long password' })
      .expect(201);
    const start = (token: string, substage: string, level = 1) =>
      api(app).post('/trail/trial-rounds').auth(token, { type: 'bearer' }).send({ substage, level });
    const { body: round } = await start(teacher.accessToken, 'T4.2', 2).expect(200);
    expect(round).toMatchObject({ substage: 'T4.2', level: 2 });
    expect(JSON.stringify(round)).not.toMatch(/correctIndex|targets|seed/);
    expect(await answerRound(app, teacher.accessToken, round.sessionId, 9)).toMatchObject({
      finished: true,
      correctCount: 9,
    });
    expect(await prisma.gameSession.findUniqueOrThrow({ where: { id: round.sessionId } })).toMatchObject({
      isTeacherTrial: true,
      classroomsId: null,
    });
    await start(teacher.accessToken, 'T4.1', 2).expect(400);
    await start(teacher.accessToken, 'T9.9').expect(404);
    await api(app).post('/trail/trial-rounds').send({ substage: 'T1.1', level: 1 }).expect(401);

    const { inviteCode } = await teacherWithClassroom(app, 'x8');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await start(lia.token, 'T1.1').expect(403);
  });

  it('is recorded as a trial, graded like any round, and ends without a place on the trail', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 'x2');
    const { round, grade } = await tryPart(token, classroomId, 'T2.3', 7);
    expect(grade).toMatchObject({ finished: true, correctCount: 7 });
    expect(grade.trail).toBeUndefined();
    expect(await prisma.gameSession.findUniqueOrThrow({ where: { id: round.sessionId } })).toMatchObject({
      studentId: teacherId,
      isTeacherTrial: true,
      classroomsId: null,
      stage: 'T2',
      substage: 'T2.3',
      level: 1,
      correctCount: 7,
      wrongCount: 3,
    });
  });

  it('opens nothing for the students and leaves no trail progress', async () => {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'x3');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const before = await get(token, `/classrooms/${classroomId}/trail`);
    await tryPart(token, classroomId, 'T2.1', 10);
    await tryPart(token, classroomId, 'T2.1', 10);
    expect(await prisma.stageProgress.count({ where: { stage: { not: 'T1' } } })).toBe(0);
    expect(await get(token, `/classrooms/${classroomId}/trail`)).toEqual(before);
    await api(app).post('/trail/rounds').auth(lia.token, { type: 'bearer' }).send({ substage: 'T2.1' }).expect(409);
  });

  it('adds nothing to the Revisão, even with every answer wrong', async () => {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'x4');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await tryPart(token, classroomId, 'T3.5', 0);
    expect(await prisma.reviewItem.count()).toBe(0);
    expect((await get(lia.token, '/review')).items).toEqual([]);
  });

  it("stays out of the class's and the student's reports", async () => {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'x5');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await openPart(app, token, classroomId, 'T3.5');
    const { body: round } = await api(app)
      .post('/trail/rounds')
      .auth(lia.token, { type: 'bearer' })
      .send({ substage: 'T3.5' })
      .expect(200);
    await answerRound(app, lia.token, round.sessionId, 8);
    const weekly = await get(token, `/classrooms/${classroomId}/weekly-report`);
    const student = await get(token, `/classrooms/${classroomId}/students/${lia.studentId}/report`);
    await tryPart(token, classroomId, 'T3.5', 0);
    expect(await get(token, `/classrooms/${classroomId}/weekly-report`)).toEqual(weekly);
    expect(await get(token, `/classrooms/${classroomId}/students/${lia.studentId}/report`)).toEqual(student);
  });

  it('does not touch the Desafio do dia: no try spent, nobody counted as having played', async () => {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'x6');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const before = await get(lia.token, '/daily-challenge');
    const today = await get(token, `/classrooms/${classroomId}/today`);
    await tryPart(token, classroomId, 'T1.1', 10);
    expect(await prisma.gameSession.count({ where: { mode: 'daily_challenge' } })).toBe(0);
    expect(await get(lia.token, '/daily-challenge')).toEqual(before);
    expect(await get(token, `/classrooms/${classroomId}/today`)).toEqual(today);
    await api(app).post('/daily-challenge/rounds').auth(lia.token, { type: 'bearer' }).expect(200);
  });

  it('a trial tied to the class by mistake would still not count (the mark alone is enough)', async () => {
    const { token, classroomId, teacherId, inviteCode } = await teacherWithClassroom(app, 'x7');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const paths: [string, string][] = [
      [lia.token, '/daily-challenge'],
      [token, `/classrooms/${classroomId}/today`],
      [token, `/classrooms/${classroomId}/weekly-report`],
    ];
    const read = () => Promise.all(paths.map(([who, path]) => get(who, path)));
    const before = await read();
    await prisma.gameSession.create({
      data: {
        studentId: teacherId,
        classroomsId: classroomId,
        isTeacherTrial: true,
        seed: 1,
        game: 'listen',
        stage: 'T1',
        substage: 'T1.7',
        mode: 'daily_challenge',
        dailyChallengeDate: new Date(`${saoPauloDate(new Date())}T00:00:00Z`),
        finishedAt: new Date(),
      },
    });
    expect(await read()).toEqual(before);
  });

  it("only who manages the class tries from it: its teacher or the school's owner", async () => {
    const mine = await teacherWithClassroom(app, 'x8');
    const other = await teacherWithClassroom(app, 'x9');
    const lia = await joinAsStudent(app, mine.inviteCode, 'Lia');
    await open(other.token, mine.classroomId, 'T1.1').expect(404);
    await open(lia.token, mine.classroomId, 'T1.1').expect(403);
    await api(app)
      .post(`/classrooms/${mine.classroomId}/trail/trial-rounds`)
      .send({ substage: 'T1.1', level: 1 })
      .expect(401);
    expect(await prisma.gameSession.count()).toBe(0);

    // the class goes to another teacher: the school's owner still reaches it
    await prisma.classroom.update({ where: { id: mine.classroomId }, data: { teacherId: other.teacherId } });
    await open(mine.token, mine.classroomId, 'T1.1').expect(200);
    await open(other.token, mine.classroomId, 'T1.1').expect(200);
  });

  it('refuses a level or a part that does not exist', async () => {
    const { token, classroomId } = await teacherWithClassroom(app, 'x10');
    await open(token, classroomId, 'T2.1', 3).expect(400);
    await open(token, classroomId, 'T2.1', 0).expect(400);
    await open(token, classroomId, 'T2.99').expect(404);
    await open(token, classroomId, 'T9.1').expect(404);
  });
});
