import { drawTrailRound } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GamesService } from '../src/games/games.service.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { api, createTestApp, joinAsStudent, resetDatabase, teacherWithClassroom } from './support/test-app.js';

/**
 * Questions kept in the database are read back checked (docs/implementacao-v2/fase-6-2-contratos.md):
 * one this version does not know is never graded or shown by a guess, and the record stays as it
 * was: nothing is changed or deleted on reading.
 */
describe('stored questions read back', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  it('a round whose stored questions do not fit is not graded, and stays as it was', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 'stored-round');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T3.5', 1, 7);
    const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: round.sessionId } });
    const kept = session.questions as { question: Record<string, unknown> }[];
    // a question kept by some older version, its options gone
    // (through JSON, the way the database gives it back: `options: undefined` is left out)
    const broken = JSON.parse(
      JSON.stringify(kept.map((q, i) => (i === 0 ? { ...q, question: { ...q.question, options: undefined } } : q))),
    ) as Prisma.InputJsonArray;
    await prisma.gameSession.update({ where: { id: round.sessionId }, data: { questions: broken } });

    const { body } = await api(app)
      .post(`/games/sessions/${round.sessionId}/answers`)
      .auth(token, { type: 'bearer' })
      .send({ position: 0, optionIndex: 0 })
      .expect(409);
    expect(body.message).toBe('this round can no longer be answered');
    // nothing written, nothing changed
    expect(await prisma.answer.count({ where: { gameSessionsId: round.sessionId } })).toBe(0);
    const after = await prisma.gameSession.findUniqueOrThrow({ where: { id: round.sessionId } });
    expect(after.questions).toEqual(broken);
    expect(after.finishedAt).toBeNull();
  });

  it('the Revisão offers only the errors it can show; retired and broken ones stay in the history', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'stored-review');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const item = (target: string, question: object, lastAnswer: object = { optionIndex: 0 }) => ({
      studentId: lia.studentId,
      classroomsId: classroomId,
      stage: 'T3',
      substage: 'T3.4',
      target,
      source: 'trail' as const,
      question,
      lastAnswer,
    });
    const valid = JSON.parse(JSON.stringify(drawTrailRound('T3.4', 1, 3)[0])) as object;
    await prisma.reviewItem.createMany({
      data: [
        item('staff:B4', valid),
        // content 1.0: the stems of T4.8, a question that left the app
        item('staff:L1', { kind: 'staffText', ask: 'stemDirection', index: 0 }),
        // a question in a shape this version does not know
        item('staff:C5', { kind: 'staff', index: 0 }),
        // a good question with an answer that does not fit
        item('staff:D5', valid, { optionIndex: 'two' }),
      ],
    });
    const before = await prisma.reviewItem.findMany({ orderBy: { target: 'asc' } });

    const { body } = await api(app).get('/review').auth(lia.token, { type: 'bearer' }).expect(200);
    expect(body.items.map((i: { id: string }) => i.id)).toEqual([before.find((i) => i.target === 'staff:B4')!.id]);
    // the count of the start screen and the class's teacher see the same list
    const { body: summary } = await api(app)
      .get('/students/me/summary')
      .auth(lia.token, { type: 'bearer' })
      .expect(200);
    expect(summary.reviewCount).toBe(1);
    const { body: report } = await api(app)
      .get(`/classrooms/${classroomId}/students/${lia.studentId}/report`)
      .auth(teacher, { type: 'bearer' })
      .expect(200);
    expect(report.mostMissed).toHaveLength(1);
    // a round of the Revisão from what can be shown
    const { body: round } = await api(app)
      .post('/review/rounds')
      .auth(lia.token, { type: 'bearer' })
      .send({})
      .expect(200);
    expect(round.questions.length).toBeGreaterThan(0);
    for (const q of round.questions) expect(q.substage).toBe('T3.4');
    // never changed or deleted on reading
    expect(await prisma.reviewItem.findMany({ orderBy: { target: 'asc' } })).toEqual(before);
  });

  it('a report of the week with a note kept in a shape it does not know leaves that note out', async () => {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'stored-report');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const session = await prisma.gameSession.create({
      data: {
        studentId: lia.studentId,
        classroomsId: classroomId,
        stage: 'T3',
        substage: 'T3.5',
        game: 'lightning',
        level: 1,
        seed: 1,
        mode: 'trail',
      },
    });
    await prisma.answer.createMany({
      data: [
        { kind: 'staff', note: { letter: 'B', accidental: 0, octave: 4 } },
        { kind: 'staff', note: { letter: 'C', octave: 'high' } },
      ].map((question, position) => ({
        gameSessionsId: session.id,
        position,
        question,
        answer: { optionIndex: 0 },
        isCorrect: false,
        result: 'wrong' as const,
        timeMs: 1000,
      })),
    });
    const { body } = await api(app)
      .get(`/classrooms/${classroomId}/weekly-report`)
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(JSON.stringify(body)).not.toContain('high');
  });
});
