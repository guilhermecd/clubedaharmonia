import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  answerTo,
  api,
  createTestApp,
  joinAsStudent,
  openPart,
  questionsOf,
  resetDatabase,
  teacherWithClassroom,
} from './support/test-app.js';

describe('games', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  // T3.5: a note on the staff, with 4 names
  const open = (token: string) =>
    api(app).post('/trail/rounds').auth(token, { type: 'bearer' }).send({ substage: 'T3.5' });
  const answer = (token: string, sessionId: string, body: object) =>
    api(app).post(`/games/sessions/${sessionId}/answers`).auth(token, { type: 'bearer' }).send(body);

  it('opens a round without the right answers or the seed, and records the session for the class', async () => {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'g1');
    const student = await joinAsStudent(app, inviteCode, 'Lia');
    await openPart(app, token, classroomId, 'T3.5');
    const { body } = await open(student.token).expect(200);
    expect(body.sessionId).toEqual(expect.any(String));
    expect(body.questions).toHaveLength(10);
    const named = body.questions.filter((q: { kind: string }) => q.kind === 'staff');
    expect(named[0].options).toHaveLength(4);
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
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'g2');
    const student = await joinAsStudent(app, inviteCode, 'Lia');
    await openPart(app, token, classroomId, 'T3.5');
    const { body: round } = await open(student.token).expect(200);
    const questions = await questionsOf(app, round.sessionId);

    for (let position = 0; position < 10; position++) {
      // right on even questions, wrong on odd ones
      const right = answerTo(questions[position]!, true) as { optionIndex?: number };
      const given = answerTo(questions[position]!, position % 2 === 0);
      const { body } = await answer(student.token, round.sessionId, { position, ...given, timeMs: 1500 }).expect(200);
      expect(body).toMatchObject({
        isCorrect: position % 2 === 0,
        result: position % 2 === 0 ? 'correct' : 'wrong',
        // questions answered on the staff or the keyboard have no option to tell
        ...(right.optionIndex !== undefined ? { correctIndex: right.optionIndex } : {}),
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
    // each answer keeps its whole question, with its right answer (the 2.0 mixes the types in any
    // order: options and correctIndex, or the place on the staff and its targets)
    for (const stored of answers) {
      const q = stored.question as { kind: string; correctIndex?: number; targets?: number[] };
      expect(q.kind, q.kind).toEqual(expect.any(String));
      expect(q.correctIndex !== undefined || (q.targets?.length ?? 0) > 0, q.kind).toBe(true);
    }
    expect(answers.some((a) => (a.question as { options?: unknown[] }).options)).toBe(true);

    // a closed round takes no other answer to the 10th; the same one, sent again because its reply
    // was lost, gets the same grade and is not stored again
    const last = answerTo(questions[9]!, false);
    const again = await answer(student.token, round.sessionId, { position: 9, ...last, timeMs: 1500 }).expect(200);
    expect(again.body).toMatchObject({ isCorrect: false, finished: true, correctCount: 5 });
    const other = answerTo(questions[9]!, true);
    await answer(student.token, round.sessionId, { position: 9, ...other, timeMs: 1500 }).expect(409);
    expect(await prisma.answer.count({ where: { gameSessionsId: round.sessionId } })).toBe(10);
  });

  it('refuses another answer to a question answered, or out of order; the same answer again gets its grade', async () => {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'g3');
    const student = await joinAsStudent(app, inviteCode, 'Lia');
    await openPart(app, token, classroomId, 'T3.5');
    const { body: round } = await open(student.token).expect(200);
    // the 2.0 mixes the types in any order: each answer in the shape of its question
    const questions = await questionsOf(app, round.sessionId);
    const right = (position: number) => answerTo(questions[position]!, true);
    const { body: first } = await answer(student.token, round.sessionId, { position: 0, ...right(0) }).expect(200);
    // the same answer again (its grade lost on the way): the same grade, recorded once
    const { body: again } = await answer(student.token, round.sessionId, { position: 0, ...right(0) }).expect(200);
    expect(again).toEqual(first);
    // another answer to a question already answered: refused
    await answer(student.token, round.sessionId, { position: 0, ...answerTo(questions[0]!, false) }).expect(409);
    await answer(student.token, round.sessionId, { position: 5, ...right(5) }).expect(409);
    const prisma = app.get(PrismaService);
    expect(await prisma.answer.count({ where: { gameSessionsId: round.sessionId } })).toBe(1);
    expect(await prisma.gameSession.findUniqueOrThrow({ where: { id: round.sessionId } })).toMatchObject({
      correctCount: 1,
      wrongCount: 0,
    });
    const second = questions[1]!;
    if ('options' in second) {
      await answer(student.token, round.sessionId, { position: 1, optionIndex: 9 }).expect(400);
      // an option question takes an option, not keys
      await answer(student.token, round.sessionId, { position: 1, keys: [60] }).expect(400);
    } else {
      // a question answered on the staff or the keyboard takes no option
      await answer(student.token, round.sessionId, { position: 1, optionIndex: 0 }).expect(400);
    }
    await answer(student.token, round.sessionId, { position: 1 }).expect(400);
  });

  it('grades from the questions kept with the round; one opened before they were kept is closed', async () => {
    const { inviteCode } = await teacherWithClassroom(app, 'g8');
    const student = await joinAsStudent(app, inviteCode, 'Lia');
    const { body: round } = await api(app)
      .post('/trail/rounds')
      .auth(student.token, { type: 'bearer' })
      .send({ substage: 'T1.1' })
      .expect(200);
    const prisma = app.get(PrismaService);
    // another seed changes nothing: the round is the one the student is looking at
    await prisma.gameSession.update({ where: { id: round.sessionId }, data: { seed: 1 } });
    const [first] = await questionsOf(app, round.sessionId);
    const { body } = await answer(student.token, round.sessionId, { position: 0, ...answerTo(first!, true) }).expect(
      200,
    );
    expect(body.isCorrect).toBe(true);

    await prisma.$executeRaw`update game_sessions set questions = null where id = ${round.sessionId}::uuid`;
    await answer(student.token, round.sessionId, { position: 1, optionIndex: 0 }).expect(409);
  });

  it("a student cannot answer someone else's round", async () => {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'g4');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const teo = await joinAsStudent(app, inviteCode, 'Teo');
    await openPart(app, token, classroomId, 'T3.5');
    const { body: round } = await open(lia.token).expect(200);
    await answer(teo.token, round.sessionId, { position: 0, optionIndex: 0 }).expect(403);
    await answer(teo.token, '00000000-0000-4000-8000-000000000000', { position: 0, optionIndex: 0 }).expect(404);
  });

  it('records the round for the class whose code the student logged in with', async () => {
    const a = await teacherWithClassroom(app, 'g6');
    const b = await teacherWithClassroom(app, 'g7');
    const student = await joinAsStudent(app, a.inviteCode, 'Lia');
    await openPart(app, a.token, a.classroomId, 'T3.5');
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

  it('the free Lightning round, the old entry for teachers, is gone', async () => {
    const { token } = await teacherWithClassroom(app, 'g8');
    await api(app).post('/games/lightning/rounds').auth(token, { type: 'bearer' }).send({ stage: 'T3' }).expect(404);
  });
});
