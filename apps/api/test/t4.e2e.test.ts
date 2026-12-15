import { drawTrailRound } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { afterAll, beforeAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { GamesService } from '../src/games/games.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { api, createTestApp, joinAsStudent, resetDatabase, teacherWithClassroom } from './support/test-app.js';

/** T4 while it is being built: closed to everybody, unless PREVIEW_PARTS lets a teacher try it. */
describe('stage T4', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(() => resetDatabase(app));
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => app.close());

  const preview = () => {
    const config = app.get(ConfigService);
    const get = config.get.bind(config) as (key: string, options?: object) => unknown;
    vi.spyOn(config, 'get').mockImplementation(((key: string, options?: object) =>
      key === 'PREVIEW_PARTS' ? true : get(key, options)) as never);
  };
  const tryPart = (token: string, classroomId: string, substage: string, level = 1) =>
    api(app)
      .post(`/classrooms/${classroomId}/trail/trial-rounds`)
      .auth(token, { type: 'bearer' })
      .send({ substage, level });

  it('is closed to the class, the student and the teacher', async () => {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'p1');
    const student = await joinAsStudent(app, inviteCode, 'Lia');
    await tryPart(token, classroomId, 'T4.1').expect(409);
    await api(app)
      .put(`/classrooms/${classroomId}/trail/released`)
      .auth(token, { type: 'bearer' })
      .send({ substages: ['T4.1'], released: true })
      .expect(400);
    const round = await api(app)
      .post('/trail/rounds')
      .auth(student.token, { type: 'bearer' })
      .send({ substage: 'T4.1', cardSeen: true });
    expect(round.status).toBeGreaterThanOrEqual(400);
  });

  it('with the preview on, a teacher tries the parts with their game, never the others', async () => {
    preview();
    const { token, classroomId } = await teacherWithClassroom(app, 'p2');
    for (const part of ['T4.1', 'T4.2', 'T4.3', 'T4.4']) {
      const { body } = await tryPart(token, classroomId, part).expect(200);
      expect(body.questions).toHaveLength(10);
      expect(JSON.stringify(body)).not.toMatch(/correctIndex|seed/);
    }
    await tryPart(token, classroomId, 'T4.6').expect(409);
  });

  it('"Qual é a clave?" goes without the clef, and the answer is told only after it', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 'p3');
    const seed = Array.from({ length: 500 }, (_, i) => i + 1).find((s) => {
      const q = drawTrailRound('T4.1', 1, s)[0]!;
      return q.kind === 'staffText' && q.ask === 'whichClef' && q.options[q.correctIndex] === 'bass';
    })!;
    preview();
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T4.1', 1, seed);
    const question = round.questions[0]!;
    expect(question).toMatchObject({ ask: 'whichClef', clef: false, choices: ['treble', 'bass'] });
    expect(question).not.toHaveProperty('clefSign');
    const { body } = await api(app)
      .post(`/games/sessions/${round.sessionId}/answers`)
      .auth(token, { type: 'bearer' })
      .send({ position: 0, optionIndex: 1 })
      .expect(200);
    expect(body).toMatchObject({ isCorrect: true, correctIndex: 1 });
  });

  it('Ache o erro: 4 cards, not told which is wrong; the answer is the card, about its note', async () => {
    preview();
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 'p5');
    const seed = Array.from({ length: 500 }, (_, i) => i + 1).find(
      (s) => drawTrailRound('T4.4', 1, s)[0]!.kind === 'spot',
    )!;
    const drawn = drawTrailRound('T4.4', 1, seed)[0]!;
    if (drawn.kind !== 'spot') throw new Error('spot');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T4.4', 1, seed);
    expect(round.questions[0]).toMatchObject({ kind: 'spot', clefSign: 'bass' });
    expect(round.questions[0]!.cards).toHaveLength(4);
    expect(round.questions[0]).not.toHaveProperty('correctIndex');
    const answer = (optionIndex: number) =>
      api(app)
        .post(`/games/sessions/${round.sessionId}/answers`)
        .auth(token, { type: 'bearer' })
        .send({ position: 0, optionIndex });
    const { body } = await answer((drawn.correctIndex + 1) % 4).expect(200);
    expect(body).toMatchObject({ isCorrect: false, result: 'wrong', correctIndex: drawn.correctIndex });
    const stored = await prisma.answer.findFirstOrThrow({ where: { gameSessionsId: round.sessionId } });
    const { note } = drawn.options[drawn.correctIndex]!;
    expect((stored.question as { note: object }).note).toMatchObject({
      ...note.note,
      octave: note.octave,
      clef: 'bass',
    });
  });

  it('a note read on the bass clef is recorded with its clef; on the treble clef, as before', async () => {
    preview();
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 'p4');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const recorded = async (part: string) => {
      const seed = Array.from({ length: 500 }, (_, i) => i + 1).find(
        (s) => drawTrailRound(part, 1, s)[0]!.kind === 'staff',
      )!;
      const round = await app.get(GamesService).openTrialRound(user, classroomId, part, 1, seed);
      await api(app)
        .post(`/games/sessions/${round.sessionId}/answers`)
        .auth(token, { type: 'bearer' })
        .send({ position: 0, optionIndex: 0 })
        .expect(200);
      const answer = await prisma.answer.findFirstOrThrow({ where: { gameSessionsId: round.sessionId } });
      return (answer.question as { note: object }).note;
    };
    expect(await recorded('T4.2')).toMatchObject({ clef: 'bass' });
    expect(await recorded('T4.3')).not.toHaveProperty('clef');
  });
});
