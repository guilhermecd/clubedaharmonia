import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { api, createTestApp, joinAsStudent, resetDatabase, teacherWithClassroom } from './support/test-app.js';

describe('games', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  it('a student draws a Lightning T3 round of 10 questions', async () => {
    const { inviteCode } = await teacherWithClassroom(app, 'g1');
    const student = await joinAsStudent(app, inviteCode, 'Lia');
    const { body } = await api(app)
      .post('/games/lightning/rounds')
      .auth(student.token, { type: 'bearer' })
      .send({ stage: 'T3' })
      .expect(200);
    expect(body.stage).toBe('T3');
    expect(body.seed).toEqual(expect.any(Number));
    expect(body.questions).toHaveLength(10);
    expect(body.questions[0].options).toHaveLength(4);
  });

  it('a teacher can open a round to try it', async () => {
    const { token } = await teacherWithClassroom(app, 'g2');
    await api(app).post('/games/lightning/rounds').auth(token, { type: 'bearer' }).send({ stage: 'T3' }).expect(200);
  });

  it('needs login and a known stage', async () => {
    await api(app).post('/games/lightning/rounds').send({ stage: 'T3' }).expect(401);
    const { token } = await teacherWithClassroom(app, 'g3');
    await api(app).post('/games/lightning/rounds').auth(token, { type: 'bearer' }).send({ stage: 'T99' }).expect(400);
  });
});
