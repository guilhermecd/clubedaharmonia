/**
 * The engine tries other whole rounds when one repeats a question in itself (docs/arquitetura.md,
 * "Diversidade das questões"): through the API and the database. T2.5 N1 repeated about 5% of its
 * questions before (the same note on the same keyboard window); each round opened is the draw of
 * the games package with the history the API read, and is read back by the stored reader.
 */
import { CONTENT_VERSION, plannedTrailRound, questionSignatures, type TrailQuestion } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readStoredRound } from '../src/games/stored-question.js';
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

const PART = 'T2.5';

describe('whole rounds tried against repetition, through the API', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  it('each round is the draw of the engine with the history, stored and read back', async () => {
    const teacher = await teacherWithClassroom(app, 'eng');
    const student = await joinAsStudent(app, teacher.inviteCode, 'Lia');
    await openPart(app, teacher.token, teacher.classroomId, PART);
    const played: TrailQuestion[][] = [];
    let repeated = 0;
    for (let round = 0; round < 8; round++) {
      const { body } = await api(app)
        .post('/trail/rounds')
        .auth(student.token, { type: 'bearer' })
        .send({ substage: PART, cardSeen: true })
        .expect(200);
      const session = await app
        .get(PrismaService)
        .gameSession.findUniqueOrThrow({ where: { id: body.sessionId as string } });
      expect(session.contentVersion).toBe(CONTENT_VERSION);
      const stored = readStoredRound(session.questions);
      expect(stored.ok).toBe(true);
      if (!stored.ok) return;
      const questions = stored.value.map((q) => q.question);
      const expected = plannedTrailRound(PART, session.level!, session.seed!, round, 0, played.slice(-3).reverse());
      expect(questions).toEqual(expected.map((q) => q.question));
      const musical = questions.map((q) => questionSignatures(q).musical);
      repeated += musical.length - new Set(musical).size;
      // all wrong: the student stays at level 1
      await answerRound(app, student.token, body.sessionId as string, 0);
      played.push(questions);
    }
    // 80 questions: about 4 repeated before; the engine now finds other rounds
    expect(repeated).toBeLessThanOrEqual(1);
  });
});
