import { saoPauloDate } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { dueAtOf } from '../src/common/assignments.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { addDays } from '../src/reports/week.js';
import { api, createTestApp, joinAsStudent, resetDatabase, teacherWithClassroom } from './support/test-app.js';

describe('teaching: tasks, the class trail, a student report, today', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  const get = (token: string, path: string) => api(app).get(path).auth(token, { type: 'bearer' });
  const post = (token: string, path: string, body: object) =>
    api(app).post(path).auth(token, { type: 'bearer' }).send(body);
  const remove = (token: string, path: string) => api(app).delete(path).auth(token, { type: 'bearer' });
  const today = () => saoPauloDate(new Date());

  it('the list of tasks: newest first, how many finished each one, without the cancelled', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'list');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await joinAsStudent(app, inviteCode, 'Teo');
    const base = `/classrooms/${classroomId}/assignments`;
    expect((await get(teacher, base).expect(200)).body).toEqual([]);

    const give = async (body: object) =>
      (await post(teacher, base, { dueDate: addDays(today(), 3), openStage: false, ...body }).expect(201)).body.id;
    const all = await give({ stage: 'T1', substages: ['T1.1', 'T1.2'] });
    const onlyLia = await give({ stage: 'T2', substages: ['T2.1'], studentIds: [lia.studentId] });
    const cancelled = await give({ stage: 'T3', substages: ['T3.1'] });
    await remove(teacher, `${base}/${cancelled}`).expect(204);

    // Lia finished both parts of the first task, and only the task for her is late
    const prisma = app.get(PrismaService);
    for (const substage of ['T1.1', 'T1.2']) {
      const data = { stage: 'T1', level: 1, goodRounds: 2, completedAt: new Date() };
      await prisma.stageProgress.deleteMany({ where: { studentId: lia.studentId, substage } });
      await prisma.stageProgress.create({
        data: { ...data, substage, studentId: lia.studentId, classroomsId: classroomId },
      });
    }
    await prisma.assignment.update({ where: { id: onlyLia }, data: { dueAt: dueAtOf(addDays(today(), -1)) } });

    const { body } = await get(teacher, base).expect(200);
    expect(body).toEqual([
      {
        id: onlyLia,
        stage: 'T2',
        substages: ['T2.1'],
        dueDate: addDays(today(), -1),
        overdue: true,
        allStudents: false,
        studentCount: 1,
        doneCount: 0,
        createdAt: expect.any(String),
      },
      expect.objectContaining({ id: all, overdue: false, allStudents: true, studentCount: 2, doneCount: 1 }),
    ]);
  });

  it('Passar tarefa: parts of a stage, opened for who has not reached it, shown to the student', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'task');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const teo = await joinAsStudent(app, inviteCode, 'Teo');
    // Teo already reached T2
    await post(teacher, `/classrooms/${classroomId}/trail/unlock`, { stage: 'T2', studentIds: [teo.studentId] }).expect(
      200,
    );

    const { body: draft } = await get(teacher, `/classrooms/${classroomId}/assignments/draft?stage=T2`).expect(200);
    expect(draft.parts).toHaveLength(8);
    expect(draft.parts[0]).toMatchObject({ substage: 'T2.1', ready: true, doneByAll: false });
    expect(draft.students).toEqual([
      expect.objectContaining({ nickname: 'Lia', reachedStage: false }),
      expect.objectContaining({ nickname: 'Teo', reachedStage: true }),
    ]);

    const due = addDays(today(), 4);
    const { body: task } = await post(teacher, `/classrooms/${classroomId}/assignments`, {
      stage: 'T2',
      substages: ['T2.2', 'T2.1'],
      dueDate: due,
      openStage: true,
    }).expect(201);
    expect(task).toMatchObject({
      stage: 'T2',
      substages: ['T2.1', 'T2.2'],
      dueDate: due,
      overdue: false,
      allStudents: true,
      opened: 1, // only Lia: Teo was there already
      notStartedCount: 2,
      estimate: { parts: 2 },
    });
    expect(task.estimate.rounds).toBeGreaterThanOrEqual(2);

    // Lia's start screen: the task and its stage
    const { body: trail } = await get(lia.token, '/trail').expect(200);
    expect(trail.assignment).toMatchObject({ stage: 'T2', substages: ['T2.1', 'T2.2'], dueDate: due, doneCount: 0 });
    expect(trail.current).toMatchObject({ stage: 'T2', substage: 'T2.1' });

    // the panel's card
    const { body: current } = await get(teacher, `/classrooms/${classroomId}/assignments/current`).expect(200);
    expect(current.assignment).toMatchObject({ id: task.id, notStartedCount: 2, doneCount: 0 });

    // wrong requests
    const create = (body: object) => post(teacher, `/classrooms/${classroomId}/assignments`, body);
    await create({ stage: 'T2', substages: ['T3.1'], dueDate: due, openStage: false }).expect(400);
    await create({ stage: 'T2', substages: ['T2.1'], dueDate: addDays(today(), -1), openStage: false }).expect(400);
    await create({ stage: 'T2', substages: [], dueDate: due, openStage: false }).expect(400);
  });

  it('a task for chosen students is seen only by them', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'chosen');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const teo = await joinAsStudent(app, inviteCode, 'Teo');
    const { body } = await post(teacher, `/classrooms/${classroomId}/assignments`, {
      stage: 'T3',
      substages: ['T3.1'],
      dueDate: today(),
      studentIds: [lia.studentId],
      openStage: true,
    }).expect(201);
    expect(body).toMatchObject({ allStudents: false, opened: 1, students: [{ nickname: 'Lia' }] });
    expect((await get(lia.token, '/trail').expect(200)).body.assignment).toMatchObject({ stage: 'T3' });
    expect((await get(teo.token, '/trail').expect(200)).body.assignment).toBeNull();
  });

  it('cancels a task: students stop seeing it, and what it opened stays open', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'cancel');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const base = `/classrooms/${classroomId}/assignments`;
    const { body: task } = await post(teacher, base, {
      stage: 'T2',
      substages: ['T2.1'],
      dueDate: today(),
      openStage: true,
    }).expect(201);

    // not by a student, another teacher, or without a login
    const other = await teacherWithClassroom(app, 'cancel-other');
    await remove(lia.token, `${base}/${task.id}`).expect(403);
    await remove(other.token, `${base}/${task.id}`).expect(404);
    await remove(other.token, `/classrooms/${other.classroomId}/assignments/${task.id}`).expect(404);
    await api(app).delete(`${base}/${task.id}`).expect(401);
    expect((await get(lia.token, '/trail').expect(200)).body.assignment).not.toBeNull();

    await remove(teacher, `${base}/${task.id}`).expect(204);
    expect((await get(teacher, `${base}/current`).expect(200)).body.assignment).toBeNull();
    const { body: trail } = await get(lia.token, '/trail').expect(200);
    expect(trail.assignment).toBeNull();
    expect(trail.current).toMatchObject({ stage: 'T2', substage: 'T2.1' });
    await remove(teacher, `${base}/${task.id}`).expect(404);
  });

  it('the class trail: what is released, and how many finished, are playing or have not started', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'counts');
    const [lia, teo] = [await joinAsStudent(app, inviteCode, 'Lia'), await joinAsStudent(app, inviteCode, 'Teo')];
    await joinAsStudent(app, inviteCode, 'Nina');
    await api(app)
      .put(`/classrooms/${classroomId}/trail/released`)
      .auth(teacher, { type: 'bearer' })
      .send({ substages: ['T2.1', 'T2.2'], released: true })
      .expect(200);
    await post(teo.token, '/trail/rounds', { substage: 'T2.1' }).expect(200);
    await app.get(PrismaService).stageProgress.create({
      data: {
        studentId: lia.studentId,
        classroomsId: classroomId,
        stage: 'T2',
        substage: 'T2.1',
        completedAt: new Date(),
      },
    });
    const { body } = await get(teacher, `/classrooms/${classroomId}/trail`).expect(200);
    const t2 = body.stages[1];
    expect(t2).toMatchObject({ stage: 'T2', doneCount: 0, inProgressCount: 2, notStartedCount: 1 });
    expect(t2.parts.slice(0, 3)).toEqual([
      { substage: 'T2.1', ready: true, released: true, doneCount: 1, inProgressCount: 1, notStartedCount: 1 },
      { substage: 'T2.2', ready: true, released: true, doneCount: 0, inProgressCount: 0, notStartedCount: 3 },
      { substage: 'T2.3', ready: true, released: false, doneCount: 0, inProgressCount: 0, notStartedCount: 3 },
    ]);
    const nina = body.students.find((s: { nickname: string }) => s.nickname === 'Nina');
    expect(nina.stages[1]).toMatchObject({ state: 'current', substage: 'T2.1', openedByTeacher: true });
    expect(nina.nextSubstage).toBe('T2.3');
  });

  it('the class trail and a student report', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'class');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await joinAsStudent(app, inviteCode, 'Teo');
    await post(teacher, `/classrooms/${classroomId}/trail/unlock`, { stage: 'T3', studentIds: [lia.studentId] }).expect(
      200,
    );

    const { body: trail } = await get(teacher, `/classrooms/${classroomId}/trail`).expect(200);
    const [liaRow, teoRow] = trail.students;
    expect(trail.stages).toHaveLength(12);
    expect(trail.stages[3]).toMatchObject({ stage: 'T4', doneCount: 0, notStartedCount: 2 });
    expect(trail.stages[3].parts).toHaveLength(9);
    expect(trail.stages[4]).toMatchObject({ stage: 'T5', parts: [], doneCount: 0, notStartedCount: 2 });
    expect(liaRow.nickname).toBe('Lia');
    expect(liaRow.stages).toHaveLength(12);
    // the stage the teacher opened by hand is where Lia goes; T1 stays open
    expect(liaRow.stages[2]).toEqual({ stage: 'T3', state: 'current', substage: 'T3.1', openedByTeacher: true });
    expect(liaRow.stages[0]).toMatchObject({ stage: 'T1', state: 'open' });
    expect(liaRow.stages[1]).toMatchObject({ stage: 'T2', state: 'locked' });
    expect(liaRow.stages[3]).toMatchObject({ stage: 'T4', state: 'locked' });
    expect(liaRow.stages[4]).toMatchObject({ stage: 'T5', state: 'comingSoon' });
    // Teo never opened the app: T1's first part is still where he is
    expect(teoRow.stages[0]).toEqual({ stage: 'T1', state: 'current', substage: 'T1.1', openedByTeacher: false });
    expect(teoRow.nextSubstage).toBe('T1.2');

    // "Abrir próxima"
    await post(teacher, `/classrooms/${classroomId}/trail/unlock`, {
      substage: teoRow.nextSubstage,
      studentIds: [teoRow.studentId],
    }).expect(200);
    const { body: after } = await get(teacher, `/classrooms/${classroomId}/trail`).expect(200);
    expect(after.students[1].nextSubstage).toBe('T1.3');

    // Lia's report: a finished round of the trail, an error on the Revisão
    const prisma = app.get(PrismaService);
    const session = await prisma.gameSession.create({
      data: {
        studentId: lia.studentId,
        classroomsId: classroomId,
        mode: 'trail',
        game: 'lightning',
        stage: 'T3',
        substage: 'T3.1',
        level: 1,
        seed: 1,
        correctCount: 9,
        wrongCount: 1,
        startedAt: new Date(Date.now() - 120_000),
        finishedAt: new Date(),
        durationSeconds: 120,
      },
    });
    expect(session.id).toBeTruthy();
    const { body: report } = await get(teacher, `/classrooms/${classroomId}/students/${lia.studentId}/report`).expect(
      200,
    );
    expect(report).toMatchObject({
      nickname: 'Lia',
      place: { substage: 'T3.1', level: 1 },
      task: null,
      daysThisWeek: 1,
      minutesThisWeek: 2,
      reviewCount: 0,
      rounds: [{ substage: 'T3.1', correct: 9, total: 10, result: 'passed', mode: 'trail' }],
      nextSubstage: 'T3.2',
    });
    expect(JSON.stringify(report)).not.toMatch(/pin|email/i);
  });

  it("today's challenge: its part and how many finished it", async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'today');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await joinAsStudent(app, inviteCode, 'Teo');
    const empty = (await get(teacher, `/classrooms/${classroomId}/today`).expect(200)).body;
    expect(empty).toMatchObject({ date: today(), challengePlayed: 0, enrolledCount: 2 });

    const { body: challenge } = await get(lia.token, '/daily-challenge').expect(200);
    const { body: round } = await post(lia.token, '/daily-challenge/rounds', {}).expect(200);
    await app
      .get(PrismaService)
      .gameSession.update({ where: { id: round.sessionId }, data: { finishedAt: new Date() } });
    const { body } = await get(teacher, `/classrooms/${classroomId}/today`).expect(200);
    expect(body).toMatchObject({ challengeSubstage: challenge.substage, challengePlayed: 1 });
  });

  it("only the class's teacher (or its school) sees and changes it", async () => {
    const mine = await teacherWithClassroom(app, 'mine');
    const other = await teacherWithClassroom(app, 'other');
    const lia = await joinAsStudent(app, mine.inviteCode, 'Lia');
    const stranger = await joinAsStudent(app, other.inviteCode, 'Duda');
    const base = `/classrooms/${mine.classroomId}`;
    const task = { stage: 'T2', substages: ['T2.1'], dueDate: today(), openStage: true };
    const reads = [
      `${base}/assignments/draft?stage=T2`,
      `${base}/assignments`,
      `${base}/assignments/current`,
      `${base}/trail`,
      `${base}/students/${lia.studentId}/report`,
      `${base}/today`,
    ];

    for (const path of reads) {
      await get(other.token, path).expect(404);
      await get(lia.token, path).expect(403);
      await api(app).get(path).expect(401);
    }
    await post(other.token, `${base}/assignments`, task).expect(404);
    await post(lia.token, `${base}/assignments`, task).expect(403);
    await api(app).post(`${base}/assignments`).send(task).expect(401);
    // a student of another class: neither their report nor a task for them
    await get(mine.token, `${base}/students/${stranger.studentId}/report`).expect(404);
    await post(mine.token, `${base}/assignments`, { ...task, studentIds: [stranger.studentId] }).expect(404);
    expect(await app.get(PrismaService).assignment.count()).toBe(0);
  });
});
