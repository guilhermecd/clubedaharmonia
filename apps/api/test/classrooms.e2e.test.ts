import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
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
