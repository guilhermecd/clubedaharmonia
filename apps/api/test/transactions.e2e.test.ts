import { findSubstage, roundsNeededOnLastLevel } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { StageProgressRepository } from '../src/repositories/stage-progress.repository.js';
import {
  answerRound,
  answerTo,
  api,
  createTestApp,
  joinAsStudent,
  openPart,
  questionsOf,
  resetDatabase,
  teacherWithClassroom,
} from './support/test-app.js';

/**
 * The last answer of a round writes four things together: the answer, the round's counts, the
 * Revisão and the trail progress. All of them are saved, or none (see `TransactionHost`).
 */
describe('transactions', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  beforeEach(() => resetDatabase(app));
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => app.close());

  const PART = 'T3.5';
  const openRound = async (token: string) => {
    const { body } = await api(app).post('/trail/rounds').auth(token, { type: 'bearer' }).send({ substage: PART });
    return body.sessionId as string;
  };
  const answer = (token: string, sessionId: string, body: object) =>
    api(app).post(`/games/sessions/${sessionId}/answers`).auth(token, { type: 'bearer' }).send(body);

  async function studentWithPart(prefix: string) {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, prefix);
    const student = await joinAsStudent(app, inviteCode, 'Lia');
    await openPart(app, token, classroomId, PART);
    return { ...student, classroomId };
  }

  it('a failure while saving the progress saves nothing of the last answer; sent again, it counts', async () => {
    const lia = await studentWithPart('tx1');
    const sessionId = await openRound(lia.token);
    await answerRound(app, lia.token, sessionId, 10, 9);
    const last = answerTo((await questionsOf(app, sessionId))[9]!, false);
    const prisma = app.get(PrismaService);

    vi.spyOn(app.get(StageProgressRepository), 'advance').mockRejectedValueOnce(new Error('the disk is full'));
    await answer(lia.token, sessionId, { position: 9, ...last }).expect(500);
    // nothing of it: no answer, the round still open with its counts, no error on the Revisão
    expect(await prisma.answer.count({ where: { gameSessionsId: sessionId } })).toBe(9);
    expect(await prisma.gameSession.findUniqueOrThrow({ where: { id: sessionId } })).toMatchObject({
      finishedAt: null,
      correctCount: 9,
      wrongCount: 0,
    });
    expect(await prisma.reviewItem.count({ where: { studentId: lia.studentId } })).toBe(0);

    const { body } = await answer(lia.token, sessionId, { position: 9, ...last }).expect(200);
    expect(body).toMatchObject({ finished: true, correctCount: 9, trail: { outcome: 'levelUp' } });
    expect(await prisma.answer.count({ where: { gameSessionsId: sessionId } })).toBe(10);
    expect(await prisma.reviewItem.count({ where: { studentId: lia.studentId } })).toBe(1);
  });

  it('the same answer sent twice at once is recorded once', async () => {
    const lia = await studentWithPart('tx2');
    const sessionId = await openRound(lia.token);
    const first = answerTo((await questionsOf(app, sessionId))[0]!, true);
    const results = await Promise.all([
      answer(lia.token, sessionId, { position: 0, ...first }),
      answer(lia.token, sessionId, { position: 0, ...first }),
    ]);
    // both get the same grade (the second reads the first's), and it is recorded once
    expect(results.map((r) => r.status)).toEqual([200, 200]);
    expect(results[0]!.body).toEqual(results[1]!.body);
    const prisma = app.get(PrismaService);
    expect(await prisma.answer.count({ where: { gameSessionsId: sessionId } })).toBe(1);
    expect(await prisma.gameSession.findUniqueOrThrow({ where: { id: sessionId } })).toMatchObject({
      correctCount: 1,
    });
  });

  it('two rounds of the same part finished at once both count', async () => {
    const lia = await studentWithPart('tx3');
    const { substage } = findSubstage(PART)!;
    // on the last level, where good rounds add up
    await openRound(lia.token);
    const prisma = app.get(PrismaService);
    await prisma.stageProgress.updateMany({
      where: { studentId: lia.studentId, substage: PART },
      data: { level: substage.levels, goodRounds: 0 },
    });
    const [a, b] = [await openRound(lia.token), await openRound(lia.token)];
    await answerRound(app, lia.token, a, 10, 9);
    await answerRound(app, lia.token, b, 10, 9);
    const lastOf = async (id: string) => answerTo((await questionsOf(app, id))[9]!, true);
    const [lastA, lastB] = [await lastOf(a), await lastOf(b)];
    // both read the part before either saves it: the moment a good round could be lost
    const repository = app.get(StageProgressRepository);
    const find = repository.find.bind(repository);
    const waiting: (() => void)[] = [];
    vi.spyOn(repository, 'find').mockImplementation(async (key) => {
      const row = await find(key);
      if (waiting.length < 2) {
        await new Promise<void>((resolve) => {
          waiting.push(resolve);
          if (waiting.length === 2) waiting.forEach((go) => go());
        });
      }
      return row;
    });
    await Promise.all([
      answer(lia.token, a, { position: 9, ...lastA }).expect(200),
      answer(lia.token, b, { position: 9, ...lastB }).expect(200),
    ]);
    const row = await prisma.stageProgress.findFirstOrThrow({ where: { studentId: lia.studentId, substage: PART } });
    if (roundsNeededOnLastLevel(substage) > 2) expect(row.goodRounds).toBe(2);
    else expect(row.completedAt).not.toBeNull();
  });
});
