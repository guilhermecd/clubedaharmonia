import type { INestApplication } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  answerRound,
  answerTo,
  api,
  createTestApp,
  joinAsStudent,
  questionsOf,
  resetDatabase,
  stageAvailability,
  teacherWithClassroom,
} from './support/test-app.js';

/**
 * Taking an interrupted round up again (Fase 7.1, bloco A): a page reloaded, the app closed, the
 * connection lost before or after the API recorded an answer. The API keeps the round; the same
 * questions come back with the answers recorded, and nothing is ever recorded twice.
 */
describe('round recovery', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(() => resetDatabase(app));
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => app.close());

  const get = (token: string, path: string) => api(app).get(path).auth(token, { type: 'bearer' });
  const post = (token: string, path: string, body: object = {}) =>
    api(app).post(path).auth(token, { type: 'bearer' }).send(body);
  const resumable = (token: string, query: string) => get(token, `/games/sessions/resumable?${query}`);
  const openTrail = (token: string, substage = 'T1.1') => post(token, '/trail/rounds', { substage });

  /** Answers the questions `from` to `to - 1`, right or wrong by `right`. */
  async function answerFrom(token: string, sessionId: string, from: number, to: number, right = () => true) {
    const questions = await questionsOf(app, sessionId);
    let last: Record<string, unknown> = {};
    for (let position = from; position < to; position++) {
      last = (
        await post(token, `/games/sessions/${sessionId}/answers`, {
          position,
          ...answerTo(questions[position]!, right()),
        }).expect(200)
      ).body;
    }
    return last;
  }

  async function student(prefix: string) {
    const teacher = await teacherWithClassroom(app, prefix);
    const lia = await joinAsStudent(app, teacher.inviteCode, 'Lia');
    return { teacher, lia };
  }

  it('after 6 of 10 answers, the page reloaded: the same round, its answers, from the 7th question', async () => {
    const { lia } = await student('rr1');
    const { body: opened } = await openTrail(lia.token).expect(200);
    await answerRound(app, lia.token, opened.sessionId, 4, 6);

    const { body } = await resumable(lia.token, 'flow=trail&substage=T1.1').expect(200);
    expect(body.round).toMatchObject({ sessionId: opened.sessionId, flow: 'trail', status: 'open', level: 1 });
    // the same questions, in the same order, with the same options; never the right answers
    expect(body.round.questions.map((q: { question: unknown }) => q.question)).toEqual(opened.questions);
    expect(JSON.stringify(body.round.questions)).not.toMatch(/correctIndex|correctSet|"seed"/);
    // the answers recorded, with their grades and the right answers so far
    expect(body.round.answers).toHaveLength(6);
    expect(body.round.answers.map((a: { position: number }) => a.position)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(body.round.answers.map((a: { grade: { isCorrect: boolean } }) => a.grade.isCorrect)).toEqual([
      true,
      true,
      true,
      true,
      false,
      false,
    ]);
    expect(body.round.answers[5].grade).toMatchObject({ correctCount: 4, finished: false });
    // nothing new was drawn
    expect(await prisma.gameSession.count({ where: { studentId: lia.studentId } })).toBe(1);

    // the round goes on from the 7th question and ends once, moving the trail once
    const last = await answerFrom(lia.token, opened.sessionId, 6, 10);
    expect(last).toMatchObject({ finished: true, correctCount: 8, trail: { outcome: expect.any(String) } });
    expect(await prisma.answer.count({ where: { gameSessionsId: opened.sessionId } })).toBe(10);
    expect((await resumable(lia.token, 'flow=trail&substage=T1.1').expect(200)).body.round).toBeNull();
  });

  it('the 24 hours hold the same everywhere: to find, to show and to answer a round', async () => {
    const { lia } = await student('rr5b');
    const { body: opened } = await openTrail(lia.token).expect(200);
    await answerRound(app, lia.token, opened.sessionId, 2, 2);
    const ago = (hours: number) =>
      prisma.gameSession.update({
        where: { id: opened.sessionId },
        data: { startedAt: new Date(Date.now() - hours * 3600_000) },
      });
    // 23 hours: still going on
    await ago(23);
    expect((await get(lia.token, `/games/sessions/${opened.sessionId}`).expect(200)).body.status).toBe('open');
    await answerFrom(lia.token, opened.sessionId, 2, 3);
    // 25 hours: closed for all three, nothing stored, nothing counted
    await ago(25);
    expect((await resumable(lia.token, 'flow=trail&substage=T1.1').expect(200)).body.round).toBeNull();
    expect((await get(lia.token, `/games/sessions/${opened.sessionId}`).expect(200)).body.status).toBe('closed');
    const questions = await questionsOf(app, opened.sessionId);
    await post(lia.token, `/games/sessions/${opened.sessionId}/answers`, {
      position: 3,
      ...answerTo(questions[3]!, true),
    }).expect(409);
    expect(await prisma.answer.count({ where: { gameSessionsId: opened.sessionId } })).toBe(3);
  });

  it('the connection lost after the API recorded the last answer: sent again, the same grade, the trail moved once', async () => {
    const { lia } = await student('rr2');
    const { body: opened } = await openTrail(lia.token).expect(200);
    await answerRound(app, lia.token, opened.sessionId, 9, 9);
    const before = await prisma.stageProgress.findMany({ where: { studentId: lia.studentId } });
    const questions = await questionsOf(app, opened.sessionId);
    const last = { position: 9, ...answerTo(questions[9]!, true) };

    const { body: graded } = await post(lia.token, `/games/sessions/${opened.sessionId}/answers`, last).expect(200);
    expect(graded).toMatchObject({ finished: true, correctCount: 10, trail: { outcome: 'goodRound' } });
    const progress = await prisma.stageProgress.findMany({ where: { studentId: lia.studentId } });
    expect(progress).not.toEqual(before);

    // the grade never reached the device: it sends the answer again
    const { body: again } = await post(lia.token, `/games/sessions/${opened.sessionId}/answers`, last).expect(200);
    const { trail, ...grade } = graded;
    expect(trail).toBeDefined();
    expect(again).toEqual(grade);
    expect(await prisma.answer.count({ where: { gameSessionsId: opened.sessionId } })).toBe(10);
    expect(await prisma.stageProgress.findMany({ where: { studentId: lia.studentId } })).toEqual(progress);
    expect(await prisma.gameSession.findUniqueOrThrow({ where: { id: opened.sessionId } })).toMatchObject({
      correctCount: 10,
      wrongCount: 0,
    });
  });

  it('the connection lost before sending: nothing recorded, the same question waits', async () => {
    const { lia } = await student('rr3');
    const { body: opened } = await openTrail(lia.token).expect(200);
    await answerRound(app, lia.token, opened.sessionId, 3, 3);
    const { body } = await resumable(lia.token, 'flow=trail&substage=T1.1').expect(200);
    expect(body.round.answers).toHaveLength(3);
    // the answer kept on the device goes now, to the 4th question
    await answerFrom(lia.token, opened.sessionId, 3, 4);
    expect(await prisma.answer.count({ where: { gameSessionsId: opened.sessionId } })).toBe(4);
  });

  it('two tabs: another answer to a question answered in the other tab is refused, and the round is read again', async () => {
    const { lia } = await student('rr4');
    const { body: opened } = await openTrail(lia.token).expect(200);
    const [first] = await questionsOf(app, opened.sessionId);
    await post(lia.token, `/games/sessions/${opened.sessionId}/answers`, {
      position: 0,
      ...answerTo(first!, true),
    }).expect(200);
    await post(lia.token, `/games/sessions/${opened.sessionId}/answers`, {
      position: 0,
      ...answerTo(first!, false),
    }).expect(409);
    const { body: state } = await get(lia.token, `/games/sessions/${opened.sessionId}`).expect(200);
    expect(state).toMatchObject({ status: 'open', answers: [{ position: 0, grade: { isCorrect: true } }] });
    expect(state.answers[0].answer).toEqual(answerTo(first!, true));

    // finished in one tab: the other reads it finished
    await answerFrom(lia.token, opened.sessionId, 1, 10);
    expect((await get(lia.token, `/games/sessions/${opened.sessionId}`).expect(200)).body).toMatchObject({
      status: 'finished',
    });
  });

  it('only the latest round of a flow, opened in the last 24 hours, is taken up again', async () => {
    const { lia } = await student('rr5');
    const { body: old } = await openTrail(lia.token).expect(200);
    await answerRound(app, lia.token, old.sessionId, 2, 2);
    // the student chose a new round: the old one stays as it was, abandoned
    const { body: fresh } = await openTrail(lia.token).expect(200);
    expect((await resumable(lia.token, 'flow=trail&substage=T1.1').expect(200)).body.round.sessionId).toBe(
      fresh.sessionId,
    );
    expect(await prisma.answer.count({ where: { gameSessionsId: old.sessionId } })).toBe(2);

    await prisma.gameSession.updateMany({
      where: { id: { in: [old.sessionId, fresh.sessionId] } },
      data: { startedAt: new Date(Date.now() - 25 * 3600_000) },
    });
    expect((await resumable(lia.token, 'flow=trail&substage=T1.1').expect(200)).body.round).toBeNull();
  });

  it('a round of another content version, or of another class, is not taken up again', async () => {
    const { lia } = await student('rr6');
    const { body: opened } = await openTrail(lia.token).expect(200);
    await answerRound(app, lia.token, opened.sessionId, 1, 1);
    await prisma.gameSession.update({ where: { id: opened.sessionId }, data: { contentVersion: '1.0' } });
    expect((await resumable(lia.token, 'flow=trail&substage=T1.1').expect(200)).body.round).toBeNull();
    expect((await get(lia.token, `/games/sessions/${opened.sessionId}`).expect(200)).body.status).toBe('closed');

    const { body: other } = await openTrail(lia.token).expect(200);
    const elsewhere = await teacherWithClassroom(app, 'rr6b');
    await prisma.gameSession.update({ where: { id: other.sessionId }, data: { classroomsId: elsewhere.classroomId } });
    expect((await get(lia.token, `/games/sessions/${other.sessionId}`).expect(200)).body.status).toBe('closed');
  });

  it('a trail round whose part moved on (finished in another round) is not taken up again', async () => {
    const { lia } = await student('rr7');
    const { body: a } = await openTrail(lia.token).expect(200);
    await answerRound(app, lia.token, a.sessionId, 1, 1);
    // two more rounds, finished and good: the part is done (T1.1 has one level, of 2 good rounds)
    for (let n = 0; n < 2; n++) {
      const { body: b } = await openTrail(lia.token).expect(200);
      await answerRound(app, lia.token, b.sessionId, 10);
    }
    expect((await get(lia.token, `/games/sessions/${a.sessionId}`).expect(200)).body.status).toBe('closed');
  });

  it('a stage closed since the round was drawn: not taken up again', async () => {
    const { teacher } = await student('rr8');
    stageAvailability(app, 'implemented');
    const { body: trial } = await post(teacher.token, `/classrooms/${teacher.classroomId}/trail/trial-rounds`, {
      substage: 'T5.2',
      level: 1,
    }).expect(200);
    await answerRound(app, teacher.token, trial.sessionId, 2, 2);
    const query = 'flow=trial&substage=T5.2&level=1';
    expect((await resumable(teacher.token, query).expect(200)).body.round).toMatchObject({
      sessionId: trial.sessionId,
      flow: 'trial',
      answers: [{ position: 0 }, { position: 1 }],
    });
    vi.restoreAllMocks(); // production: T5 closed
    expect((await resumable(teacher.token, query).expect(200)).body.round).toBeNull();
    const [third] = (await questionsOf(app, trial.sessionId)).slice(2);
    await post(teacher.token, `/games/sessions/${trial.sessionId}/answers`, {
      position: 2,
      ...answerTo(third!, true),
    }).expect(409);
  });

  it('Treino livre and Revisão are taken up again; a teacher trial too, never counted for a class', async () => {
    const { teacher, lia } = await student('rr9');
    const { body: practice } = await post(lia.token, '/practice/rounds', { stage: 'T1', game: 'listen' }).expect(200);
    await answerRound(app, lia.token, practice.sessionId, 0, 2);
    expect(
      (await resumable(lia.token, 'flow=free_practice&stage=T1&game=listen').expect(200)).body.round,
    ).toMatchObject({ sessionId: practice.sessionId, flow: 'free_practice', answers: [{}, {}] });
    // another game of the stage is another flow
    expect((await resumable(lia.token, 'flow=free_practice&stage=T1&game=find').expect(200)).body.round).toBeNull();

    // a round with nothing answered yet is taken up too (the same questions, never drawn anew)
    const { body: review } = await post(lia.token, '/review/rounds').expect(200);
    expect((await resumable(lia.token, 'flow=review').expect(200)).body.round).toMatchObject({
      sessionId: review.sessionId,
      flow: 'review',
    });

    const { body: trial } = await post(teacher.token, `/classrooms/${teacher.classroomId}/trail/trial-rounds`, {
      substage: 'T1.1',
      level: 1,
    }).expect(200);
    expect((await resumable(teacher.token, 'flow=trial&substage=T1.1&level=1').expect(200)).body.round).toMatchObject({
      sessionId: trial.sessionId,
    });
    expect(await prisma.gameSession.findUniqueOrThrow({ where: { id: trial.sessionId } })).toMatchObject({
      isTeacherTrial: true,
      classroomsId: null,
    });
  });

  it('a Treino livre of one part is taken up by its part, never as another part or the whole stage', async () => {
    const { teacher, lia } = await student('rr-part');
    await get(lia.token, '/practice').expect(200);
    await prisma.stageProgress.updateMany({
      where: { studentId: lia.studentId, substage: 'T1.1' },
      data: { goodRounds: 2, completedAt: new Date() },
    });
    await prisma.stageProgress.create({
      data: { studentId: lia.studentId, classroomsId: teacher.classroomId, stage: 'T1', substage: 'T1.2' },
    });
    const { body: part } = await post(lia.token, '/practice/rounds', { stage: 'T1', substage: 'T1.1' }).expect(200);
    await answerRound(app, lia.token, part.sessionId, 2, 3);

    // the page reloaded: the same round of the part, its 3 answers, from the 4th question
    const { body } = await resumable(lia.token, 'flow=free_practice&substage=T1.1').expect(200);
    expect(body.round).toMatchObject({ sessionId: part.sessionId, flow: 'free_practice', status: 'open' });
    expect(body.round.questions.map((q: { question: unknown }) => q.question)).toEqual(
      part.questions.map((q: { question: unknown }) => q.question),
    );
    expect(body.round.answers.map((a: { position: number }) => a.position)).toEqual([0, 1, 2]);
    // another part, and the whole stage with the part's own game, are other flows
    expect((await resumable(lia.token, 'flow=free_practice&substage=T1.2').expect(200)).body.round).toBeNull();
    expect((await resumable(lia.token, 'flow=free_practice&stage=T1&game=listen').expect(200)).body.round).toBeNull();

    // an answer sent again (the connection lost after the API recorded it): the same grade, once
    const [third] = (await questionsOf(app, part.sessionId)).slice(2);
    const { body: again } = await post(lia.token, `/games/sessions/${part.sessionId}/answers`, {
      position: 2,
      ...answerTo(third!, false),
    }).expect(200);
    expect(again).toMatchObject({ isCorrect: false });
    expect(await prisma.answer.count({ where: { gameSessionsId: part.sessionId } })).toBe(3);

    // a round of the whole stage opened later is not taken as the part's
    const { body: stage } = await post(lia.token, '/practice/rounds', { stage: 'T1', game: 'listen' }).expect(200);
    expect(
      (await resumable(lia.token, 'flow=free_practice&stage=T1&game=listen').expect(200)).body.round,
    ).toMatchObject({ sessionId: stage.sessionId });
    expect((await resumable(lia.token, 'flow=free_practice&substage=T1.1').expect(200)).body.round).toMatchObject({
      sessionId: part.sessionId,
    });

    // finished: nothing left to take up, and the trail never moved
    await answerFrom(lia.token, part.sessionId, 3, 10);
    expect((await resumable(lia.token, 'flow=free_practice&substage=T1.1').expect(200)).body.round).toBeNull();
    expect(
      await prisma.stageProgress.findFirstOrThrow({ where: { studentId: lia.studentId, substage: 'T1.2' } }),
    ).toMatchObject({ level: 1, goodRounds: 0, completedAt: null });
  });

  it('who may ask: a round of someone else is not seen; trial is for teachers, the rest for students', async () => {
    const { teacher, lia } = await student('rr10');
    const teo = await joinAsStudent(app, teacher.inviteCode, 'Teo');
    const { body: opened } = await openTrail(lia.token).expect(200);
    await get(teo.token, `/games/sessions/${opened.sessionId}`).expect(403);
    await get(lia.token, '/games/sessions/00000000-0000-4000-8000-000000000000').expect(404);
    // another student finds only their own rounds
    expect((await resumable(teo.token, 'flow=trail&substage=T1.1').expect(200)).body.round).toBeNull();
    await resumable(teacher.token, 'flow=trail&substage=T1.1').expect(403);
    await resumable(lia.token, 'flow=trial&substage=T1.1&level=1').expect(403);
    await resumable(lia.token, 'flow=trail').expect(400);
    await resumable(lia.token, 'flow=nope').expect(400);
    await api(app).get('/games/sessions/resumable?flow=review').expect(401);
  });

  it('Desafio do dia: an interrupted try goes on the same day, never drawn again nor counted twice', async () => {
    const { lia } = await student('rr11');
    const { body: opened } = await post(lia.token, '/daily-challenge/rounds').expect(200);
    await answerRound(app, lia.token, opened.sessionId, 3, 3);
    expect((await get(lia.token, '/daily-challenge').expect(200)).body.played).toMatchObject({
      finished: false,
      canResume: true,
    });
    // reopening never draws a second try
    await post(lia.token, '/daily-challenge/rounds').expect(409);
    const { body } = await resumable(lia.token, 'flow=daily_challenge').expect(200);
    expect(body.round).toMatchObject({ sessionId: opened.sessionId, flow: 'daily_challenge' });
    expect(body.round.questions).toEqual(opened.questions);

    await answerFrom(lia.token, opened.sessionId, 3, 10);
    expect((await get(lia.token, '/daily-challenge').expect(200)).body.played).toMatchObject({
      finished: true,
      canResume: false,
      correctCount: 10,
    });
    expect(await prisma.gameSession.count({ where: { studentId: lia.studentId, mode: 'daily_challenge' } })).toBe(1);
    expect(await prisma.answer.count({ where: { gameSessionsId: opened.sessionId } })).toBe(10);
  });

  it('Desafio do dia: a try of another day is not taken up again', async () => {
    const { lia } = await student('rr12');
    const { body: opened } = await post(lia.token, '/daily-challenge/rounds').expect(200);
    await answerRound(app, lia.token, opened.sessionId, 1, 1);
    await prisma.gameSession.update({
      where: { id: opened.sessionId },
      data: { dailyChallengeDate: new Date('2026-01-01T00:00:00Z') },
    });
    expect((await resumable(lia.token, 'flow=daily_challenge').expect(200)).body.round).toBeNull();
    expect((await get(lia.token, `/games/sessions/${opened.sessionId}`).expect(200)).body.status).toBe('closed');
  });
});
