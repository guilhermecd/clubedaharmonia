import { CONTENT_VERSION, levelSpec, saoPauloDate } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { challengeDay } from '../src/repositories/game-sessions.repository.js';
import {
  answerRound,
  api,
  createTestApp,
  joinAsStudent,
  resetDatabase,
  teacherWithClassroom,
} from './support/test-app.js';

/**
 * Desafio do dia (Fase 7.1, bloco B): the same questions for the class, from what every student
 * already has, by the 2.0 recipes, never yesterday's part again.
 */
describe('Desafio do dia', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  const get = (token: string, path: string) => api(app).get(path).auth(token, { type: 'bearer' });
  const post = (token: string, path: string) => api(app).post(path).auth(token, { type: 'bearer' }).send({});

  /** Parts of a student, as the trail would have left them. */
  async function give(studentId: string, classroomsId: string, parts: [string, number, boolean][]) {
    await prisma.stageProgress.createMany({
      data: parts.map(([substage, level, done]) => ({
        studentId,
        classroomsId,
        stage: substage.split('.')[0]!,
        substage,
        level,
        ...(done ? { completedAt: new Date() } : {}),
      })),
      skipDuplicates: true,
    });
  }

  async function classOfTwo(prefix: string) {
    const teacher = await teacherWithClassroom(app, prefix);
    const lia = await joinAsStudent(app, teacher.inviteCode, 'Lia');
    const caio = await joinAsStudent(app, teacher.inviteCode, 'Caio');
    return { teacher, lia, caio };
  }

  it('asks only a part every student has: one student ahead changes nothing', async () => {
    const { teacher, lia, caio } = await classOfTwo('dc1');
    await give(lia.studentId, teacher.classroomId, [
      ['T1.1', 1, true],
      ['T1.2', 5, true],
      ['T1.3', 2, false],
    ]);
    await give(caio.studentId, teacher.classroomId, [['T1.1', 1, false]]);
    const { body } = await get(lia.token, '/daily-challenge').expect(200);
    expect(body.substage).toBe('T1.1');
  });

  it('the same questions for the class all day, even after a student moves on; 2.0 recipes with evidence', async () => {
    const { teacher, lia, caio } = await classOfTwo('dc2');
    const both = [
      ['T1.1', 1, true],
      ['T1.2', 5, true],
      ['T1.3', 4, true],
    ] as [string, number, boolean][];
    await give(lia.studentId, teacher.classroomId, both);
    await give(caio.studentId, teacher.classroomId, both);
    const { body: first } = await post(lia.token, '/daily-challenge/rounds').expect(200);
    // Caio finishes more of the trail before playing: the challenge of the day stays
    await give(caio.studentId, teacher.classroomId, [
      ['T1.4', 3, true],
      ['T1.5', 3, true],
    ]);
    const { body: second } = await post(caio.token, '/daily-challenge/rounds').expect(200);
    expect(second.questions).toEqual(first.questions);

    const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: first.sessionId } });
    expect(session).toMatchObject({ contentVersion: CONTENT_VERSION, mode: 'daily_challenge' });
    const stored = session.questions as { substage: string; level: number; evidence?: { objective: string } }[];
    for (const q of stored) {
      expect(q.substage).toBe(session.substage);
      expect(q.evidence?.objective).toBe(levelSpec(q.substage, q.level)!.objective);
    }
    await answerRound(app, lia.token, first.sessionId, 10);
    const answers = await prisma.answer.findMany({ where: { gameSessionsId: first.sessionId } });
    expect(answers.every((a) => a.objectiveId !== null && a.family !== null)).toBe(true);
    // never for the trail
    expect(await prisma.stageProgress.count({ where: { studentId: lia.studentId } })).toBe(3);
  });

  it('never yesterday’s part again, when the class has another', async () => {
    const { teacher, lia, caio } = await classOfTwo('dc3');
    const t1 = ['T1.1', 'T1.2', 'T1.3', 'T1.4', 'T1.5', 'T1.6', 'T1.7'].map(
      (p) => [p, 1, true] as [string, number, boolean],
    );
    await give(lia.studentId, teacher.classroomId, t1);
    await give(caio.studentId, teacher.classroomId, t1);
    const { body: today } = await get(lia.token, '/daily-challenge').expect(200);
    // yesterday, the class played the part today would have asked
    const yesterday = new Date(challengeDay(saoPauloDate(new Date())).getTime() - 86_400_000);
    await prisma.gameSession.create({
      data: {
        studentId: caio.studentId,
        classroomsId: teacher.classroomId,
        seed: 1,
        game: 'listen',
        stage: 'T1',
        substage: today.substage,
        mode: 'daily_challenge',
        dailyChallengeDate: yesterday,
        questions: [],
      },
    });
    const { body: again } = await get(lia.token, '/daily-challenge').expect(200);
    expect(again.substage).not.toBe(today.substage);
    expect(again.substage).toMatch(/^T1\./);
  });
});
