import { type PairsQuestion, type PlaceQuestion, type TrailQuestion, drawTrailRound } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { afterAll, beforeAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { GamesService } from '../src/games/games.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  answerTo,
  api,
  createTestApp,
  joinAsStudent,
  resetDatabase,
  teacherWithClassroom,
} from './support/test-app.js';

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
    const ready = ['T4.1', 'T4.2', 'T4.3', 'T4.4', 'T4.5', 'T4.6', 'T4.8'].map((part) => [part, 1] as const);
    for (const [part, level] of [...ready, ['T4.5', 2] as const]) {
      const { body } = await tryPart(token, classroomId, part, level).expect(200);
      expect(body.questions).toHaveLength(10);
      expect(JSON.stringify(body)).not.toMatch(/correctIndex|targets|matches|seed/);
    }
    await tryPart(token, classroomId, 'T4.7').expect(409);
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

  /** A trial round whose first question is the one wanted, and a way to answer it. */
  const openAt = async (name: string, part: string, level: number, wanted: (q: TrailQuestion) => boolean) => {
    preview();
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, name);
    const seed = Array.from({ length: 500 }, (_, i) => i + 1).find((s) => wanted(drawTrailRound(part, level, s)[0]!))!;
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, seed);
    const answer = (body: object) =>
      api(app)
        .post(`/games/sessions/${round.sessionId}/answers`)
        .auth(token, { type: 'bearer' })
        .send({ position: 0, ...body });
    const stored = async () => {
      const row = await prisma.answer.findFirstOrThrow({ where: { gameSessionsId: round.sessionId } });
      return { answer: row.answer, note: (row.question as { note: object }).note };
    };
    return { drawn: drawTrailRound(part, level, seed)[0]!, question: round.questions[0]!, answer, stored };
  };

  it('Pares, level 2: the same 3 notes on the other clef, and the answer is the pairs', async () => {
    const { drawn, question, answer, stored } = await openAt('p8', 'T4.5', 2, (q) => q.kind === 'pairs');
    if (drawn.kind !== 'pairs') throw new Error('pairs');
    expect(question).toMatchObject({ kind: 'pairs', names: [] });
    expect(question.partners!.map((card) => card.clefSign)).toEqual(['bass', 'bass', 'bass']);
    const { body } = await answer(answerTo(drawn, false)).expect(200);
    expect(body).toMatchObject({ isCorrect: false, correctPairs: drawn.matches });
    expect((await stored()).note).toMatchObject({ letter: drawn.cards[0]!.note.note.letter });
  });

  it('"Qual pauta mostra a mesma nota?" and the two clefs compared', async () => {
    const same = await openAt('p9', 'T4.5', 2, (q) => q.kind === 'sameNote');
    expect(same.question.staves).toHaveLength(2);
    const { body } = await same.answer(answerTo(same.drawn, true)).expect(200);
    expect(body).toMatchObject({ isCorrect: true });
    const compared = await openAt('p10', 'T4.5', 2, (q) => q.kind === 'staffText');
    expect(compared.question).toMatchObject({ ask: 'compareClefs', choices: ['same', 'lower', 'higher'] });
  });

  it('T4.8: the cards have stems, and nothing says which one is wrong', async () => {
    const { drawn, question, answer } = await openAt('p11', 'T4.8', 1, (q) => q.kind === 'stemSpot');
    expect(question.stemCards).toHaveLength(4);
    expect(Object.keys(question).sort()).toEqual(['index', 'kind', 'stemCards']);
    const { body } = await answer(answerTo(drawn, false)).expect(200);
    expect(body).toMatchObject({ isCorrect: false, result: 'wrong' });
    const side = await openAt('p12', 'T4.8', 1, (q) => q.kind === 'staffText' && q.ask === 'stemSide');
    expect(side.question).toMatchObject({ choices: ['left', 'right'] });
    expect(side.question.direction).toMatch(/up|down/);
  });

  it('Ponha na pauta: the answer is a place; the right name in another octave is ~ and does not count', async () => {
    const { drawn, question, answer, stored } = await openAt(
      'p6',
      'T4.6',
      2,
      (q) => q.kind === 'place' && q.prompt.type === 'note' && q.prompt.side === 'above' && q.clefSign === 'bass',
    );
    const [step] = (drawn as PlaceQuestion).targets as [number];
    expect(question).toMatchObject({ kind: 'place', clefSign: 'bass', write: { type: 'note', side: 'above' } });
    expect(question).not.toHaveProperty('targets');
    await answer({ step: 13 }).expect(400);
    await answer({ optionIndex: 0 }).expect(400);
    const { body } = await answer({ step: step - 7 }).expect(200);
    expect(body).toMatchObject({ isCorrect: false, result: 'partial', correctSteps: [step], correctCount: 0 });
    expect(await stored()).toMatchObject({
      answer: { step: step - 7, result: 'partial' },
      note: { letter: question.write!.letter, clef: 'bass' },
    });
  });

  it('Pares: the answer is the name of each card; 1 pair right is ~, about the first note missed', async () => {
    const { drawn, question, answer, stored } = await openAt('p7', 'T4.5', 1, (q) => q.kind === 'pairs');
    const { matches, cards } = drawn as PairsQuestion;
    expect(question.pairCards).toHaveLength(3);
    expect(question.names).toHaveLength(3);
    expect(question).not.toHaveProperty('matches');
    await answer({ pairs: [0, 0, 1] }).expect(400);
    await answer({ pairs: [0, 1] }).expect(400);
    const pairs = [matches[0], matches[2], matches[1]];
    const { body } = await answer({ pairs }).expect(200);
    expect(body).toMatchObject({ isCorrect: false, result: 'partial', correctPairs: matches });
    const { note, clefSign } = cards[1]!;
    expect(await stored()).toMatchObject({
      answer: { pairs },
      note: { ...note.note, octave: note.octave, ...(clefSign ? { clef: clefSign } : {}) },
    });
  });

  it.each([
    ['T4.5', 'pairs'],
    ['T4.6', 'place'],
  ])('%s: a right answer counts', async (part, kind) => {
    const { drawn, answer } = await openAt(`p8-${kind}`, part, 1, (q) => q.kind === kind);
    const { body } = await answer(answerTo(drawn, true)).expect(200);
    expect(body).toMatchObject({ isCorrect: true, result: 'correct', correctCount: 1 });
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
