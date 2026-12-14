import { drawTrebleReadingRound } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { api, createTestApp, joinAsStudent, resetDatabase, teacherWithClassroom } from './support/test-app.js';

describe('games', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  const open = (token: string) =>
    api(app).post('/games/lightning/rounds').auth(token, { type: 'bearer' }).send({ stage: 'T3' });
  const answer = (token: string, sessionId: string, body: object) =>
    api(app).post(`/games/sessions/${sessionId}/answers`).auth(token, { type: 'bearer' }).send(body);
  /** The right options of a session, from the seed only the database knows. */
  const rightAnswers = async (sessionId: string) => {
    const session = await app.get(PrismaService).gameSession.findUniqueOrThrow({ where: { id: sessionId } });
    return drawTrebleReadingRound(session.seed!).map((q) => q.correctIndex);
  };

  it('opens a round without the right answers or the seed, and records the session for the class', async () => {
    const { inviteCode, classroomId } = await teacherWithClassroom(app, 'g1');
    const student = await joinAsStudent(app, inviteCode, 'Lia');
    const { body } = await open(student.token).expect(200);
    expect(body.sessionId).toEqual(expect.any(String));
    expect(body.questions).toHaveLength(10);
    expect(body.questions[0].options).toHaveLength(4);
    expect(JSON.stringify(body)).not.toMatch(/correctIndex|seed/);

    const session = await app.get(PrismaService).gameSession.findUniqueOrThrow({ where: { id: body.sessionId } });
    expect(session).toMatchObject({
      studentId: student.studentId,
      classroomsId: classroomId,
      isTeacherTrial: false,
      game: 'lightning',
      stage: 'T3',
      finishedAt: null,
    });
    expect(session.seed).toEqual(expect.any(Number));
  });

  it('grades each answer, keeps the counts and closes the round on the 10th answer', async () => {
    const { inviteCode } = await teacherWithClassroom(app, 'g2');
    const student = await joinAsStudent(app, inviteCode, 'Lia');
    const { body: round } = await open(student.token).expect(200);
    const right = await rightAnswers(round.sessionId);

    for (let position = 0; position < 10; position++) {
      // right on even questions, wrong on odd ones
      const optionIndex = position % 2 === 0 ? right[position]! : (right[position]! + 1) % 4;
      const { body } = await answer(student.token, round.sessionId, { position, optionIndex, timeMs: 1500 }).expect(
        200,
      );
      expect(body).toEqual({
        isCorrect: position % 2 === 0,
        result: position % 2 === 0 ? 'correct' : 'wrong',
        correctIndex: right[position],
        finished: position === 9,
        correctCount: Math.floor(position / 2) + 1,
      });
    }

    const prisma = app.get(PrismaService);
    const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: round.sessionId } });
    expect(session.finishedAt).not.toBeNull();
    expect(session).toMatchObject({ correctCount: 5, wrongCount: 5, score: 5 });
    expect(session.durationSeconds).toEqual(expect.any(Number));
    const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId } });
    expect(answers).toHaveLength(10);
    expect(answers[0]?.question).toMatchObject({ correctIndex: expect.any(Number), options: expect.any(Array) });

    // a closed round takes no more answers
    await answer(student.token, round.sessionId, { position: 9, optionIndex: 0 }).expect(409);
  });

  it('refuses answering the same question twice or out of order', async () => {
    const { inviteCode } = await teacherWithClassroom(app, 'g3');
    const student = await joinAsStudent(app, inviteCode, 'Lia');
    const { body: round } = await open(student.token).expect(200);
    await answer(student.token, round.sessionId, { position: 0, optionIndex: 1 }).expect(200);
    await answer(student.token, round.sessionId, { position: 0, optionIndex: 2 }).expect(409);
    await answer(student.token, round.sessionId, { position: 5, optionIndex: 2 }).expect(409);
    await answer(student.token, round.sessionId, { position: 1, optionIndex: 9 }).expect(400);
    // an option question takes an option, not keys
    await answer(student.token, round.sessionId, { position: 1, keys: [60] }).expect(400);
    await answer(student.token, round.sessionId, { position: 1 }).expect(400);
  });

  it("a student cannot answer someone else's round", async () => {
    const { inviteCode } = await teacherWithClassroom(app, 'g4');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const teo = await joinAsStudent(app, inviteCode, 'Teo');
    const { body: round } = await open(lia.token).expect(200);
    await answer(teo.token, round.sessionId, { position: 0, optionIndex: 0 }).expect(403);
    await answer(teo.token, '00000000-0000-4000-8000-000000000000', { position: 0, optionIndex: 0 }).expect(404);
  });

  it("a teacher's round is a trial: graded, but marked and tied to no class", async () => {
    const { token } = await teacherWithClassroom(app, 'g5');
    const { body: round } = await open(token).expect(200);
    await answer(token, round.sessionId, { position: 0, optionIndex: 0 }).expect(200);
    const session = await app.get(PrismaService).gameSession.findUniqueOrThrow({ where: { id: round.sessionId } });
    expect(session).toMatchObject({ isTeacherTrial: true, classroomsId: null });
  });

  it('records the round for the class whose code the student logged in with', async () => {
    const a = await teacherWithClassroom(app, 'g6');
    const b = await teacherWithClassroom(app, 'g7');
    const student = await joinAsStudent(app, a.inviteCode, 'Lia');
    // the same student, with the same PIN, is not in class B: they log in to A
    const login = await api(app)
      .post('/auth/students/login')
      .send({ inviteCode: a.inviteCode, nickname: 'Lia', pin: '1234' })
      .expect(200);
    const { body: round } = await open(login.body.accessToken).expect(200);
    const session = await app.get(PrismaService).gameSession.findUniqueOrThrow({ where: { id: round.sessionId } });
    expect(session.classroomsId).toBe(a.classroomId);
    expect(session.classroomsId).not.toBe(b.classroomId);
    expect(student.studentId).toBe(session.studentId);
  });

  it('needs login and a known stage', async () => {
    await api(app).post('/games/lightning/rounds').send({ stage: 'T3' }).expect(401);
    const { token } = await teacherWithClassroom(app, 'g8');
    await api(app).post('/games/lightning/rounds').auth(token, { type: 'bearer' }).send({ stage: 'T99' }).expect(400);
  });
});
