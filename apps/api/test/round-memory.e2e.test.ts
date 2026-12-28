/**
 * Fase 11.2: a trail round avoids the questions of the student's last rounds at the level
 * (docs/arquitetura.md, "Diversidade das questões"). Each round is checked against the draw of
 * the games package with the history the API should have read: the student's own rounds, of this
 * part, level and content version, the questions met in each (a round left halfway: the answered
 * ones and the one on screen), and nothing of other students or of a teacher's trial.
 */
import { CONTENT_VERSION, plannedTrailRound, type TrailQuestion } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  answerRound,
  api,
  createTestApp,
  joinAsStudent,
  openPart,
  resetDatabase,
  teacherWithClassroom,
} from './support/test-app.js';

const PART = 'T3.5';

describe('memory of the last rounds at a level', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  const open = async (token: string): Promise<string> => {
    const { body } = await api(app)
      .post('/trail/rounds')
      .auth(token, { type: 'bearer' })
      .send({ substage: PART, cardSeen: true })
      .expect(200);
    return body.sessionId as string;
  };
  const session = (id: string) => app.get(PrismaService).gameSession.findUniqueOrThrow({ where: { id } });
  const questions = (stored: unknown) => (stored as { question: TrailQuestion }[]).map((q) => q.question);
  /** The round the draw gives for this session's seed, its round number and a history. */
  const expected = async (id: string, round: number, recent: TrailQuestion[][]) => {
    const s = await session(id);
    expect(s.contentVersion).toBe(CONTENT_VERSION);
    return plannedTrailRound(PART, s.level!, s.seed!, round, 0, recent).map((q) => q.question);
  };

  async function classWithStudents(prefix: string) {
    const teacher = await teacherWithClassroom(app, prefix);
    const student = await joinAsStudent(app, teacher.inviteCode, 'Lia');
    const other = await joinAsStudent(app, teacher.inviteCode, 'Bia');
    await openPart(app, teacher.token, teacher.classroomId, PART);
    return { teacher, student, other };
  }

  it('draws each round with the questions of the last 3 finished rounds, the most recent first', async () => {
    const { student } = await classWithStudents('m1');
    const played: TrailQuestion[][] = [];
    for (let round = 0; round < 5; round++) {
      const id = await open(student.token);
      const stored = questions((await session(id)).questions);
      // the first round has no history: the same as the draw without memory (Fase 11.1)
      expect(stored).toEqual(await expected(id, round, played.slice(-3).reverse()));
      // all wrong: the student stays at level 1
      await answerRound(app, student.token, id, 0);
      played.push(stored);
    }
  });

  it('a round left halfway counts with the questions answered and the one on screen', async () => {
    const { student } = await classWithStudents('m2');
    const first = await open(student.token);
    await answerRound(app, student.token, first, 3, 3);
    const met = questions((await session(first)).questions).slice(0, 4);
    // a new round, not the one left halfway (that one is the one to take up, Fase 7.1)
    const second = await open(student.token);
    expect(second).not.toBe(first);
    expect(questions((await session(second)).questions)).toEqual(await expected(second, 0, [met]));
  });

  it("another student's rounds and a teacher's trial never enter a student's memory", async () => {
    const { teacher, student, other } = await classWithStudents('m3');
    for (let i = 0; i < 2; i++) await answerRound(app, other.token, await open(other.token), 0);
    await api(app)
      .post(`/classrooms/${teacher.classroomId}/trail/trial-rounds`)
      .auth(teacher.token, { type: 'bearer' })
      .send({ substage: PART, level: 1 })
      .expect(200);
    const id = await open(student.token);
    expect(questions((await session(id)).questions)).toEqual(await expected(id, 0, []));
  });
});
