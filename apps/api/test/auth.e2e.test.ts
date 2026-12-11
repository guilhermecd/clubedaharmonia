import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MAX_FAILED_LOGINS } from '../src/auth/auth.service.js';
import { api, createTestApp, joinAsStudent, resetDatabase, teacherWithClassroom } from './support/test-app.js';

describe('auth', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  describe('teacher', () => {
    it('registers, logs in and reads their own profile', async () => {
      const register = await api(app)
        .post('/auth/teachers/register')
        .send({ name: 'Renan', email: ' Renan@Escola.com.br ', password: 'long password' })
        .expect(201);
      expect(register.body.user).toMatchObject({ kind: 'teacher', email: 'renan@escola.com.br' });
      expect(register.body.user).not.toHaveProperty('passwordHash');

      const login = await api(app)
        .post('/auth/teachers/login')
        .send({ email: 'renan@escola.com.br', password: 'long password' })
        .expect(200);

      const me = await api(app).get('/users/me').auth(login.body.accessToken, { type: 'bearer' }).expect(200);
      expect(me.body.name).toBe('Renan');
    });

    it('refuses a repeated email', async () => {
      const body = { name: 'A', email: 'a@test.local', password: 'long password' };
      await api(app)
        .post('/auth/teachers/register')
        .send({ ...body, name: 'Ana' })
        .expect(201);
      await api(app)
        .post('/auth/teachers/register')
        .send({ ...body, name: 'Outra' })
        .expect(409);
    });

    it('validates the DTO and rejects unknown fields', async () => {
      await api(app)
        .post('/auth/teachers/register')
        .send({ name: 'Ana', email: 'not-an-email', password: 'long password' })
        .expect(400);
      await api(app)
        .post('/auth/teachers/register')
        .send({ name: 'Ana', email: 'a@test.local', password: 'short' })
        .expect(400);
      await api(app)
        .post('/auth/teachers/register')
        .send({ name: 'Ana', email: 'a@test.local', password: 'long password', kind: 'admin' })
        .expect(400);
    });

    it('refuses a wrong password', async () => {
      await api(app)
        .post('/auth/teachers/register')
        .send({ name: 'Ana', email: 'a@test.local', password: 'long password' });
      await api(app)
        .post('/auth/teachers/login')
        .send({ email: 'a@test.local', password: 'wrong password' })
        .expect(401);
      await api(app)
        .post('/auth/teachers/login')
        .send({ email: 'nobody@test.local', password: 'long password' })
        .expect(401);
    });
  });

  describe('student', () => {
    it('joins with the invite code, ignoring case and spaces, and logs back in on another device', async () => {
      const { inviteCode } = await teacherWithClassroom(app, 't1');
      const typed = ` ${inviteCode.toLowerCase().slice(0, 3)} ${inviteCode.toLowerCase().slice(3)} `;

      const join = await api(app)
        .post('/auth/students/join')
        .send({ inviteCode: typed, nickname: 'Lia', pin: '0427' })
        .expect(201);
      expect(join.body.user).toMatchObject({ kind: 'student', nickname: 'Lia', email: null });

      await api(app).post('/auth/students/login').send({ inviteCode, nickname: ' lia ', pin: '0427' }).expect(200);
    });

    it('refuses an unknown invite code and a nickname already taken in the class', async () => {
      const { inviteCode } = await teacherWithClassroom(app, 't1');
      await api(app)
        .post('/auth/students/join')
        .send({ inviteCode: 'ZZZZZZ', nickname: 'Lia', pin: '1234' })
        .expect(404);
      await joinAsStudent(app, inviteCode, 'Lia');
      await api(app).post('/auth/students/join').send({ inviteCode, nickname: 'LIA', pin: '9999' }).expect(409);
    });

    it('requires a 4-digit PIN', async () => {
      const { inviteCode } = await teacherWithClassroom(app, 't1');
      for (const pin of ['123', '12345', 'abcd']) {
        await api(app).post('/auth/students/join').send({ inviteCode, nickname: 'Lia', pin }).expect(400);
      }
    });

    it(`locks the account after ${MAX_FAILED_LOGINS} wrong PINs, until the teacher resets it`, async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't1');
      const { studentId } = await joinAsStudent(app, inviteCode, 'Lia', '1234');

      for (let i = 0; i < MAX_FAILED_LOGINS; i++) {
        await api(app).post('/auth/students/login').send({ inviteCode, nickname: 'Lia', pin: '0000' }).expect(401);
      }
      // even the right PIN is refused while locked
      await api(app).post('/auth/students/login').send({ inviteCode, nickname: 'Lia', pin: '1234' }).expect(429);

      const reset = await api(app)
        .post(`/classrooms/${classroomId}/students/${studentId}/reset-pin`)
        .auth(token, { type: 'bearer' })
        .expect(200);
      expect(reset.body.pin).toMatch(/^\d{4}$/);

      await api(app)
        .post('/auth/students/login')
        .send({ inviteCode, nickname: 'Lia', pin: reset.body.pin })
        .expect(200);
    });
  });

  describe('access token', () => {
    it('is required on every route that is not public', async () => {
      await api(app).get('/users/me').expect(401);
      await api(app).get('/classrooms').expect(401);
      await api(app).get('/users/me').auth('not-a-token', { type: 'bearer' }).expect(401);
    });
  });
});
