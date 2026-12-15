import { saoPauloDate } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { dueAtOf } from '../src/common/assignments.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { addDays } from '../src/reports/week.js';
import { api, createTestApp, joinAsStudent, resetDatabase, teacherWithClassroom } from './support/test-app.js';

describe('schools and classrooms: who sees what', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  it('a teacher creates a school and a classroom with an invite code', async () => {
    const t1 = await teacherWithClassroom(app, 't1');
    expect(t1.inviteCode).toMatch(/^[A-Z2-9]{6}$/);

    const schools = await api(app).get('/schools').auth(t1.token, { type: 'bearer' }).expect(200);
    expect(schools.body).toEqual([{ id: t1.schoolId, name: 'School t1', role: 'owner' }]);
  });

  it('a teacher sees only the students of their own classrooms', async () => {
    const t1 = await teacherWithClassroom(app, 't1');
    const t2 = await teacherWithClassroom(app, 't2');
    await joinAsStudent(app, t1.inviteCode, 'Lia');
    await joinAsStudent(app, t2.inviteCode, 'Theo');

    const own = await api(app)
      .get(`/classrooms/${t1.classroomId}/students`)
      .auth(t1.token, { type: 'bearer' })
      .expect(200);
    expect(own.body.map((s: { nickname: string }) => s.nickname)).toEqual(['Lia']);

    // another teacher's classroom answers 404, as if it did not exist
    await api(app).get(`/classrooms/${t2.classroomId}/students`).auth(t1.token, { type: 'bearer' }).expect(404);

    const mine = await api(app).get('/classrooms').auth(t1.token, { type: 'bearer' }).expect(200);
    expect(mine.body.map((c: { id: string }) => c.id)).toEqual([t1.classroomId]);
  });

  it('the list brings when each class was created, how many students and the task', async () => {
    const t1 = await teacherWithClassroom(app, 't1');
    const { body: second } = await api(app)
      .post('/classrooms')
      .auth(t1.token, { type: 'bearer' })
      .send({ schoolId: t1.schoolId, name: 'Vazia' })
      .expect(201);
    const lia = await joinAsStudent(app, t1.inviteCode, 'Lia');
    const teo = await joinAsStudent(app, t1.inviteCode, 'Teo');
    // a student who left the class does not count
    await app
      .get(PrismaService)
      .enrollment.updateMany({ where: { studentId: teo.studentId }, data: { leftAt: new Date() } });
    const list = async (token: string) =>
      (await api(app).get('/classrooms').auth(token, { type: 'bearer' }).expect(200)).body;

    const [first, empty] = await list(t1.token);
    expect(first).toMatchObject({ id: t1.classroomId, studentCount: 1, currentAssignment: null });
    expect(Math.abs(Date.now() - Date.parse(first.createdAt))).toBeLessThan(60_000);
    expect(empty).toMatchObject({ id: second.id, studentCount: 0, currentAssignment: null });

    const today = saoPauloDate(new Date());
    const give = (stage: string, dueDate: string) =>
      api(app)
        .post(`/classrooms/${t1.classroomId}/assignments`)
        .auth(t1.token, { type: 'bearer' })
        .send({ stage, substages: [`${stage}.1`], dueDate, openStage: false })
        .expect(201);
    await give('T1', addDays(today, 9));
    const { body: newest } = await give('T2', today); // the last day still counts
    expect((await list(t1.token)).map((c: { currentAssignment: object }) => c.currentAssignment)).toEqual([
      { stage: 'T2', dueDate: today, overdue: false },
      null,
    ]);

    // overdue for up to 7 days, as on the class page; then, the one before it, still on time
    const due = (daysAgo: number) =>
      app.get(PrismaService).assignment.update({
        where: { id: newest.id },
        data: { dueAt: dueAtOf(addDays(today, -daysAgo)) },
      });
    const onClassPage = async () =>
      (
        await api(app)
          .get(`/classrooms/${t1.classroomId}/assignments/current`)
          .auth(t1.token, { type: 'bearer' })
          .expect(200)
      ).body.assignment;
    for (const [daysAgo, stage, dueDate, overdue] of [
      [1, 'T2', addDays(today, -1), true],
      [7, 'T2', addDays(today, -7), true],
      [8, 'T1', addDays(today, 9), false],
    ] as const) {
      await due(daysAgo);
      expect((await list(t1.token))[0].currentAssignment).toEqual({ stage, dueDate, overdue });
      expect(await onClassPage()).toMatchObject({ stage, dueDate, overdue });
    }

    // students get neither the number of students nor the class's task
    expect(await list(lia.token)).toEqual([expect.objectContaining({ studentCount: null, currentAssignment: null })]);
  });

  it('a teacher reads one of their classrooms, but not another teacher’s', async () => {
    const t1 = await teacherWithClassroom(app, 't1');
    const t2 = await teacherWithClassroom(app, 't2');
    const own = await api(app).get(`/classrooms/${t1.classroomId}`).auth(t1.token, { type: 'bearer' }).expect(200);
    expect(own.body).toMatchObject({
      id: t1.classroomId,
      name: 'Class t1',
      inviteCode: t1.inviteCode,
      maxAccidentals: 7,
    });
    await api(app).get(`/classrooms/${t2.classroomId}`).auth(t1.token, { type: 'bearer' }).expect(404);
  });

  it('a teacher cannot open a classroom in another school', async () => {
    const t1 = await teacherWithClassroom(app, 't1');
    const t2 = await teacherWithClassroom(app, 't2');
    await api(app)
      .post('/classrooms')
      .auth(t1.token, { type: 'bearer' })
      .send({ schoolId: t2.schoolId, name: 'Intrusa' })
      .expect(404);
  });

  it('a teacher cannot reset the PIN of a student in another teacher’s classroom', async () => {
    const t1 = await teacherWithClassroom(app, 't1');
    const t2 = await teacherWithClassroom(app, 't2');
    const { studentId } = await joinAsStudent(app, t2.inviteCode, 'Theo');
    await api(app)
      .post(`/classrooms/${t2.classroomId}/students/${studentId}/reset-pin`)
      .auth(t1.token, { type: 'bearer' })
      .expect(404);
  });

  it('a student sees only their classrooms and cannot use teacher routes', async () => {
    const t1 = await teacherWithClassroom(app, 't1');
    await teacherWithClassroom(app, 't2');
    const { token } = await joinAsStudent(app, t1.inviteCode, 'Lia');

    const mine = await api(app).get('/classrooms').auth(token, { type: 'bearer' }).expect(200);
    expect(mine.body.map((c: { id: string }) => c.id)).toEqual([t1.classroomId]);

    await api(app).post('/schools').auth(token, { type: 'bearer' }).send({ name: 'Escola do aluno' }).expect(403);
    await api(app).get(`/classrooms/${t1.classroomId}/students`).auth(token, { type: 'bearer' }).expect(403);
  });

  it('rejects ids that are not UUIDs', async () => {
    const t1 = await teacherWithClassroom(app, 't1');
    await api(app).get('/classrooms/123/students').auth(t1.token, { type: 'bearer' }).expect(400);
  });
});
