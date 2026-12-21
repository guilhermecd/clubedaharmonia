import { drawTrailRound } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { api, createTestApp, joinAsStudent, resetDatabase, teacherWithClassroom } from './support/test-app.js';

describe('settings', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  const me = async (token: string) =>
    (await api(app).get('/users/me').auth(token, { type: 'bearer' }).expect(200)).body as object;
  const change = (token: string, body: object) =>
    api(app).patch('/users/me/settings').auth(token, { type: 'bearer' }).send(body);

  it('start as auto with sound, change one at a time and come back at login', async () => {
    const { token: teacher, inviteCode } = await teacherWithClassroom(app, 'settings');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const teo = await joinAsStudent(app, inviteCode, 'Teo');
    expect(await me(lia.token)).toMatchObject({ theme: 'auto', soundOn: true });

    const { body } = await change(lia.token, { theme: 'dark' }).expect(200);
    expect(body).toMatchObject({ nickname: 'Lia', theme: 'dark', soundOn: true });
    expect(body).not.toHaveProperty('pinHash');
    await change(lia.token, { soundOn: false }).expect(200);
    expect(await me(lia.token)).toMatchObject({ theme: 'dark', soundOn: false });

    // only the account of whoever asks
    for (const token of [teo.token, teacher]) expect(await me(token)).toMatchObject({ theme: 'auto', soundOn: true });
    await change(teacher, { theme: 'light' }).expect(200);
    expect(await me(teacher)).toMatchObject({ theme: 'light' });
  });

  it('refuses wrong values, other fields and whoever is not logged in', async () => {
    const { token } = await teacherWithClassroom(app, 'settings-wrong');
    const wrong = [{ theme: 'blue' }, { theme: null }, { soundOn: 'no' }, { soundOn: null }, { name: 'Outra' }];
    for (const body of wrong) await change(token, body).expect(400);
    await api(app).patch('/users/me/settings').send({ theme: 'dark' }).expect(401);
  });

  it('with the sound off, the Revisão asks only the other errors; the sound ones stay on the list', async () => {
    const prisma = app.get(PrismaService);
    const { classroomId, inviteCode } = await teacherWithClassroom(app, 'settings-review');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const item = (substage: string, target: string) => ({
      studentId: lia.studentId,
      classroomsId: classroomId,
      stage: substage.slice(0, 2),
      substage,
      target,
      source: 'trail' as const,
      question: JSON.parse(JSON.stringify(drawTrailRound(substage, 1, 3)[0])) as object,
      lastAnswer: { optionIndex: 0 },
    });
    const open = (body: object) => api(app).post('/review/rounds').auth(lia.token, { type: 'bearer' }).send(body);

    await prisma.reviewItem.create({ data: { ...item('T1.2', 'listen:L1'), misses: 5 } });
    // nothing but sound errors: no round
    await open({ withoutSound: true }).expect(409);

    await prisma.reviewItem.create({ data: item('T3.4', 'staff:B4') });
    const { body: quiet } = await open({ withoutSound: true }).expect(200);
    // the Si of T3.4, in any type of question about it
    expect(quiet.questions).toHaveLength(1);
    expect(quiet.questions[0].question.kind).toMatch(/^(staff|staffText|place)$/);
    const { body: all } = await open({}).expect(200);
    // the Si again in any type of question about it: on the staff, or written on it
    expect(all.questions.map((q: { question: { kind: string } }) => q.question.kind)).toEqual([
      'listen',
      expect.stringMatching(/^(staff|staffText|place)$/),
    ]);
    const { body: list } = await api(app).get('/review').auth(lia.token, { type: 'bearer' }).expect(200);
    expect(list.items).toHaveLength(2);
    await open({ withoutSound: 'yes' }).expect(400);
  });
});
