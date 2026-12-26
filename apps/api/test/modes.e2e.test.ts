import type { StoredQuestion } from '../src/games/stored-question.js';
import type { INestApplication } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { localDate, weekOf } from '../src/reports/week.js';
import {
  api,
  createTestApp,
  joinAsStudent,
  resetDatabase,
  answerTo,
  stageAvailability,
  teacherWithClassroom,
  questionsOf,
} from './support/test-app.js';

describe('Treino livre, Desafio do dia and Revisão', () => {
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

  /** Answers a whole opened round: `right(position)` says which answers are right. */
  const play = async (token: string, sessionId: string, right: (position: number) => boolean) => {
    const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: sessionId } });
    const stored = session.questions as unknown as StoredQuestion[];
    let last: Record<string, unknown> = {};
    for (const [position, q] of stored.entries()) {
      const { body } = await post(token, `/games/sessions/${sessionId}/answers`, {
        position,
        ...answerTo(q.question, right(position)),
      }).expect(200);
      last = body;
    }
    return { stored, last };
  };

  /** This week with only today played (São Paulo days, Monday first). */
  const todayOnly = () => {
    const today = localDate(new Date());
    return weekOf(new Date()).days.map((day) => day === today);
  };
  const summary = async (token: string) => (await get(token, '/students/me/summary').expect(200)).body;

  it('days of the week: a finished round of any path and grade counts its day once', async () => {
    const { inviteCode } = await teacherWithClassroom(app, 'week');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    // an empty week: no day, never a negative message from the API
    expect(await summary(lia.token)).toEqual({ weekDays: Array(7).fill(false), reviewCount: 0 });

    // an abandoned round (opened, not finished) does not count
    const { body: open } = await post(lia.token, '/practice/rounds', { stage: 'T1', game: 'listen' }).expect(200);
    await post(lia.token, `/games/sessions/${open.sessionId}/answers`, {
      position: 0,
      ...answerTo((await questionsOf(app, open.sessionId))[0]!, true),
    }).expect(200);
    expect((await summary(lia.token)).weekDays).toEqual(Array(7).fill(false));

    // finished with a low grade (only the first answer right): the day counts
    await play(lia.token, open.sessionId, (position) => position === 0);
    expect((await summary(lia.token)).weekDays).toEqual(todayOnly());

    // a second round on the same day: still one day
    const { body: again } = await post(lia.token, '/practice/rounds', { stage: 'T1', game: 'listen' }).expect(200);
    await play(lia.token, again.sessionId, () => true);
    expect((await summary(lia.token)).weekDays).toEqual(todayOnly());
  });

  it("days of the week: a teacher's trial round never counts", async () => {
    const { inviteCode } = await teacherWithClassroom(app, 'week-trial');
    const caio = await joinAsStudent(app, inviteCode, 'Caio');
    const { body: round } = await post(caio.token, '/practice/rounds', { stage: 'T1', game: 'listen' }).expect(200);
    await play(caio.token, round.sessionId, () => true);
    expect((await summary(caio.token)).weekDays).toEqual(todayOnly());
    // the same finished round, marked as a teacher's trial, leaves the week
    await prisma.gameSession.update({ where: { id: round.sessionId }, data: { isTeacherTrial: true } });
    expect((await summary(caio.token)).weekDays).toEqual(Array(7).fill(false));
  });

  it('Treino livre: only open stages and their games; the round never moves the trail', async () => {
    const { inviteCode } = await teacherWithClassroom(app, 'practice');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const { body: options } = await get(lia.token, '/practice').expect(200);
    const t1 = options.stages.find((s: { stage: string }) => s.stage === 'T1');
    const t2 = options.stages.find((s: { stage: string }) => s.stage === 'T2');
    expect(t1.open).toBe(true);
    expect(t1.games).toEqual([
      { game: 'find', available: false, blocked: 'notInStage' },
      // T1.1 (2.0) has Relâmpago too; Monte a sequência starts in T1.2, not open yet
      { game: 'lightning', available: true, blocked: null },
      { game: 'listen', available: true, blocked: null },
      { game: 'spot', available: false, blocked: 'notInStage' },
      { game: 'pairs', available: false, blocked: 'notInStage' },
      { game: 'place', available: false, blocked: 'notInStage' },
      { game: 'sequence', available: false, blocked: 'notOpenYet' },
      { game: 'fill', available: false, blocked: 'notInStage' },
    ]);
    expect(t2.open).toBe(false);

    await post(lia.token, '/practice/rounds', { stage: 'T2', game: 'find' }).expect(409);
    await post(lia.token, '/practice/rounds', { stage: 'T1', game: 'find' }).expect(409);
    await post(lia.token, '/practice/rounds', { stage: 'T9', game: 'telepathy' }).expect(400);

    const { body: round } = await post(lia.token, '/practice/rounds', { stage: 'T1', game: 'listen' }).expect(200);
    expect(round.questions).toHaveLength(10);
    expect(round.questions.every((q: { substage: string }) => q.substage === 'T1.1')).toBe(true);
    expect(JSON.stringify(round)).not.toMatch(/correctIndex|targets|seed/);
    const { last } = await play(lia.token, round.sessionId, () => true);
    expect(last).toMatchObject({ finished: true, correctCount: 10 });
    expect(last.trail).toBeUndefined();
    const progress = await prisma.stageProgress.findFirstOrThrow({ where: { studentId: lia.studentId } });
    expect(progress).toMatchObject({ substage: 'T1.1', level: 1, goodRounds: 0, completedAt: null });
    const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: round.sessionId } });
    expect(session.mode).toBe('free_practice');
  });

  describe('Treino livre of one part', () => {
    /** Lia with T1.1 open (as everyone), T1.2 done at its 5 levels and T1.3 on level 2. */
    const withParts = async (prefix: string) => {
      const teacher = await teacherWithClassroom(app, prefix);
      const lia = await joinAsStudent(app, teacher.inviteCode, 'Lia');
      await get(lia.token, '/practice').expect(200);
      const at = { studentId: lia.studentId, classroomsId: teacher.classroomId, stage: 'T1' };
      await prisma.stageProgress.updateMany({
        where: { studentId: lia.studentId, substage: 'T1.1' },
        data: { goodRounds: 2, completedAt: new Date('2026-12-01T12:00:00Z') },
      });
      await prisma.stageProgress.createMany({
        data: [
          { ...at, substage: 'T1.2', level: 5, goodRounds: 2, completedAt: new Date('2026-12-02T12:00:00Z') },
          { ...at, substage: 'T1.3', level: 2, goodRounds: 0 },
        ],
      });
      return { teacher, lia };
    };
    const levelsOfRound = async (sessionId: string) => {
      const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: sessionId } });
      return (session.questions as unknown as StoredQuestion[]).map((q) => `${q.substage}:${q.level}`).sort();
    };

    it('a part done or open: only its questions, from every level reached; the stage round as before', async () => {
      const { lia } = await withParts('part-practice');
      const { body: options } = await get(lia.token, '/practice').expect(200);
      // the open parts the app can play, to train one alone
      expect(options.stages.find((s: { stage: string }) => s.stage === 'T1').parts).toEqual(['T1.1', 'T1.2', 'T1.3']);
      expect(options.stages.find((s: { stage: string }) => s.stage === 'T2').parts).toEqual([]);

      // T1.2 done: its 5 levels, 2 questions each (each level has an objective of its own)
      const { body: done } = await post(lia.token, '/practice/rounds', { stage: 'T1', substage: 'T1.2' }).expect(200);
      expect(done.questions).toHaveLength(10);
      expect(done.questions.every((q: { substage: string }) => q.substage === 'T1.2')).toBe(true);
      expect(JSON.stringify(done)).not.toMatch(/correctIndex|targets|seed/);
      expect(await levelsOfRound(done.sessionId)).toEqual([
        'T1.2:1',
        'T1.2:1',
        'T1.2:2',
        'T1.2:2',
        'T1.2:3',
        'T1.2:3',
        'T1.2:4',
        'T1.2:4',
        'T1.2:5',
        'T1.2:5',
      ]);
      expect(await prisma.gameSession.findUniqueOrThrow({ where: { id: done.sessionId } })).toMatchObject({
        mode: 'free_practice',
        stage: 'T1',
        substage: 'T1.2',
      });

      // T1.3 on level 2: levels 1 and 2 only, never one not reached yet
      const { body: open } = await post(lia.token, '/practice/rounds', { stage: 'T1', substage: 'T1.3' }).expect(200);
      expect(new Set(await levelsOfRound(open.sessionId))).toEqual(new Set(['T1.3:1', 'T1.3:2']));

      // the round of a game of the whole stage is as it was: every open part with that game
      const { body: stage } = await post(lia.token, '/practice/rounds', { stage: 'T1', game: 'listen' }).expect(200);
      expect(new Set(stage.questions.map((q: { substage: string }) => q.substage)).size).toBeGreaterThan(1);
      expect((await prisma.gameSession.findUniqueOrThrow({ where: { id: stage.sessionId } })).substage).toBeNull();
    });

    it('only a part open to the student, of that stage and of this environment; a game or a part, not both', async () => {
      const { teacher, lia } = await withParts('part-practice-rules');
      await post(lia.token, '/practice/rounds', { stage: 'T1', substage: 'T1.5' }).expect(409); // not open yet
      await post(lia.token, '/practice/rounds', { stage: 'T2', substage: 'T1.2' }).expect(409); // of another stage
      await post(lia.token, '/practice/rounds', { stage: 'T1', substage: 'T1.99' }).expect(409);
      await post(lia.token, '/practice/rounds', { stage: 'T1', substage: 'nonsense' }).expect(400);
      await post(lia.token, '/practice/rounds', { stage: 'T1', game: 'listen', substage: 'T1.2' }).expect(400);
      await post(lia.token, '/practice/rounds', { stage: 'T1' }).expect(400);

      // a part of a stage built but closed here (T5 in production) is not trained, even with a row
      await prisma.stageProgress.create({
        data: { studentId: lia.studentId, classroomsId: teacher.classroomId, stage: 'T5', substage: 'T5.1' },
      });
      await post(lia.token, '/practice/rounds', { stage: 'T5', substage: 'T5.1' }).expect(409);
      stageAvailability(app, 'implemented');
      await post(lia.token, '/practice/rounds', { stage: 'T5', substage: 'T5.1' }).expect(200);

      // a teacher does not train as a student
      await post(teacher.token, '/practice/rounds', { stage: 'T1', substage: 'T1.2' }).expect(403);
    });

    it('never moves the trail nor earns the stamp again; the teacher sees it as practice of the part', async () => {
      const { teacher, lia } = await withParts('part-practice-trail');
      const before = await prisma.stageProgress.findMany({
        where: { studentId: lia.studentId },
        orderBy: { substage: 'asc' },
      });
      const stampsBefore = (await get(lia.token, '/trail/stamps').expect(200)).body.stamps;

      for (const substage of ['T1.2', 'T1.3']) {
        const { body: round } = await post(lia.token, '/practice/rounds', { stage: 'T1', substage }).expect(200);
        const { last } = await play(lia.token, round.sessionId, () => true);
        expect(last).toMatchObject({ finished: true, correctCount: 10 });
        expect(last.trail).toBeUndefined();
        expect(last.stampEarned).toBeUndefined();
      }
      const after = await prisma.stageProgress.findMany({
        where: { studentId: lia.studentId },
        orderBy: { substage: 'asc' },
      });
      expect(after.map(({ updatedAt: _u, ...row }) => row)).toEqual(before.map(({ updatedAt: _u, ...row }) => row));
      expect((await get(lia.token, '/trail/stamps').expect(200)).body.stamps).toEqual(stampsBefore);

      const { body: report } = await get(
        teacher.token,
        `/classrooms/${teacher.classroomId}/students/${lia.studentId}/report`,
      ).expect(200);
      expect(report.rounds).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            mode: 'free_practice',
            stage: 'T1',
            substage: 'T1.2',
            level: null,
            result: 'practice',
            correct: 10,
          }),
          expect.objectContaining({ mode: 'free_practice', stage: 'T1', substage: 'T1.3', result: 'practice' }),
        ]),
      );
    });
  });

  it('Revisão: an error becomes one item per subject; 2 right answers in the Revisão take it off', async () => {
    const { inviteCode } = await teacherWithClassroom(app, 'review');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    expect((await get(lia.token, '/review').expect(200)).body.items).toEqual([]);
    await post(lia.token, '/review/rounds').expect(409);

    // a trail round with only the first sound question wrong (the 2.0 also has sentences, CC)
    const { body: round } = await post(lia.token, '/trail/rounds', { substage: 'T1.1' }).expect(200);
    const questions = await questionsOf(app, round.sessionId);
    const missed = questions.findIndex((q) => q.kind === 'listen');
    for (const [position, q] of questions.entries()) {
      await post(lia.token, `/games/sessions/${round.sessionId}/answers`, {
        position,
        ...answerTo(q, position !== missed),
      }).expect(200);
    }
    const { body: list } = await get(lia.token, '/review').expect(200);
    expect(list.items).toHaveLength(1);
    // a sound question: the subject is the part at its level, not "Som 2"
    expect(list.items[0]).toMatchObject({
      stage: 'T1',
      substage: 'T1.1',
      source: 'trail',
      misses: 1,
      hits: 0,
      level: 1,
      pair: null,
    });
    expect(list.items[0].rightAnswer).toEqual({
      optionIndex: (questions[missed] as { correctIndex: number }).correctIndex,
    });

    // wrong again in the Revisão: same item, 2 misses
    const first = (await post(lia.token, '/review/rounds').expect(200)).body;
    expect(first.questions).toHaveLength(1);
    await play(lia.token, first.sessionId, () => false);
    // keeps where it came from
    expect((await get(lia.token, '/review').expect(200)).body.items).toMatchObject([
      { misses: 2, hits: 0, source: 'trail' },
    ]);
    // the Revisão drew a new question of T1.1 level 1 for it
    const reviewSession = await prisma.gameSession.findUniqueOrThrow({ where: { id: first.sessionId } });
    const stored = reviewSession.questions as { substage: string; level: number; question: unknown }[];
    expect(stored[0]).toMatchObject({ substage: 'T1.1', level: 1, question: { kind: 'listen' } });

    // right twice in the Revisão: it leaves the list
    for (const hits of [1, 2]) {
      const r = (await post(lia.token, '/review/rounds').expect(200)).body;
      const { last } = await play(lia.token, r.sessionId, () => true);
      expect(last).toMatchObject({ finished: true, correctCount: 1 });
      if (hits === 1) expect((await get(lia.token, '/review').expect(200)).body.items).toMatchObject([{ hits: 1 }]);
    }
    expect((await get(lia.token, '/review').expect(200)).body.items).toEqual([]);
    expect((await get(lia.token, '/students/me/summary').expect(200)).body).toEqual({
      weekDays: todayOnly(),
      reviewCount: 0,
    });
  });

  it('Desafio do dia: the same questions for the class, 1 try a day, never for the trail', async () => {
    const { token: teacher, inviteCode } = await teacherWithClassroom(app, 'challenge');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const caio = await joinAsStudent(app, inviteCode, 'Caio');
    const { body: today } = await get(lia.token, '/daily-challenge').expect(200);
    expect(today).toMatchObject({
      substage: expect.stringMatching(/^T1\./),
      questionCount: 10,
      classmatesPlayed: 0,
      played: null,
    });

    const a = (await post(lia.token, '/daily-challenge/rounds').expect(200)).body;
    const b = (await post(caio.token, '/daily-challenge/rounds').expect(200)).body;
    // the first try fixes the questions of the day for the class
    expect(b.questions).toEqual(a.questions);
    await post(lia.token, '/daily-challenge/rounds').expect(409);

    const { last } = await play(lia.token, a.sessionId, (p) => p < 8);
    expect(last).toMatchObject({ finished: true, correctCount: 8 });
    expect(last.trail).toBeUndefined();
    expect((await get(lia.token, '/daily-challenge').expect(200)).body.played).toMatchObject({
      correctCount: 8,
      total: 10,
      finished: true,
    });
    expect((await get(caio.token, '/daily-challenge').expect(200)).body).toMatchObject({
      classmatesPlayed: 1,
      played: { finished: false },
    });
    // the 2 errors went to Lia's Revisão, marked as from the challenge
    const { body: review } = await get(lia.token, '/review').expect(200);
    expect(review.items.length).toBeGreaterThan(0);
    expect(review.items.every((i: { source: string }) => i.source === 'daily_challenge')).toBe(true);

    await get(teacher, '/daily-challenge').expect(403);
  });

  it('only students reach these routes, and only with a login', async () => {
    const { token: teacher } = await teacherWithClassroom(app, 'access');
    for (const path of ['/practice', '/daily-challenge', '/review', '/students/me/summary']) {
      await get(teacher, path).expect(403);
      await api(app).get(path).expect(401);
    }
    await post(teacher, '/review/rounds').expect(403);
    await post(teacher, '/practice/rounds', { stage: 'T1', game: 'listen' }).expect(403);
  });

  it('a student cannot answer the round of another student', async () => {
    const { inviteCode } = await teacherWithClassroom(app, 'other');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const caio = await joinAsStudent(app, inviteCode, 'Caio');
    const round = (await post(lia.token, '/practice/rounds', { stage: 'T1', game: 'listen' }).expect(200)).body;
    await post(caio.token, `/games/sessions/${round.sessionId}/answers`, { position: 0, optionIndex: 0 }).expect(403);
  });
});
