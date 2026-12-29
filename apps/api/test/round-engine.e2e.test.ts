/**
 * The engine tries other whole rounds when one repeats a question in itself (docs/arquitetura.md,
 * "Diversidade das questões"): through the API and the database. T2.5 N1 repeated about 5% of its
 * questions before (the same note on the same keyboard window); each round opened is the draw of
 * the games package with the history the API read, and is read back by the stored reader. The
 * seeds come from a fixed sequence, so the rounds where the engine had to try another whole round
 * are always the same.
 */
import {
  CONTENT_VERSION,
  type LevelSpec,
  levelSpec,
  plannedTrailRound,
  questionSignatures,
  seededRandom,
  type TrailQuestion,
  type V2Question,
} from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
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
  beforeEach(async () => {
    await resetDatabase(app);
    // the seeds of the rounds (`newSeed`) from a fixed sequence
    const random = seededRandom(20261229);
    vi.spyOn(Math, 'random').mockImplementation(random);
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => app.close());

  /**
   * The round of the engine for these entries, with every whole round it checked: the level's own
   * `check` is wrapped for the draw, so it records the rounds and still decides alone.
   */
  function drawWatched(level: number, seed: number, round: number, recent: TrailQuestion[][]) {
    const spec = levelSpec(PART, level)! as { check?: LevelSpec['check'] };
    const own = spec.check;
    const checked: { questions: TrailQuestion[]; valid: boolean }[] = [];
    spec.check = (questions: readonly V2Question[]) => {
      const valid = own?.(questions) ?? true;
      checked.push({ questions: questions.map((q) => q.question), valid });
      return valid;
    };
    try {
      return { round: plannedTrailRound(PART, level, seed, round, 0, recent).map((q) => q.question), checked };
    } finally {
      spec.check = own;
    }
  }
  const repeats = (questions: readonly TrailQuestion[]) => {
    const musical = questions.map((q) => questionSignatures(q).musical);
    return musical.length - new Set(musical).size;
  };

  it('a round whose first draw repeats is replaced by another whole round; rounds kept stay as stored', async () => {
    const teacher = await teacherWithClassroom(app, 'eng');
    const student = await joinAsStudent(app, teacher.inviteCode, 'Lia');
    await openPart(app, teacher.token, teacher.classroomId, PART);
    const prisma = app.get(PrismaService);
    const played: TrailQuestion[][] = [];
    const sessions: string[] = [];
    let repeated = 0;
    let replaced = 0;
    for (let round = 0; round < 8; round++) {
      const { body } = await api(app)
        .post('/trail/rounds')
        .auth(student.token, { type: 'bearer' })
        .send({ substage: PART, cardSeen: true })
        .expect(200);
      const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: body.sessionId as string } });
      expect(session.contentVersion).toBe(CONTENT_VERSION);
      const stored = readStoredRound(session.questions);
      expect(stored.ok).toBe(true);
      if (!stored.ok) return;
      const questions = stored.value.map((q) => q.question);
      const watched = drawWatched(session.level!, session.seed!, round, played.slice(-3).reverse());
      expect(questions).toEqual(watched.round);
      // when the first valid round repeats a question in itself, other whole rounds are checked and
      // the one kept never repeats more (a tie, or all repeating more, keeps the first)
      const valid = watched.checked.filter((c) => c.valid);
      if (repeats(valid[0]!.questions) > 0) {
        expect(valid.length).toBeGreaterThan(1);
        expect(repeats(questions)).toBeLessThanOrEqual(repeats(valid[0]!.questions));
        if (JSON.stringify(questions) !== JSON.stringify(valid[0]!.questions)) replaced++;
      } else expect(questions).toEqual(valid[0]!.questions);
      repeated += repeats(questions);
      // all wrong: the student stays at level 1
      await answerRound(app, student.token, body.sessionId as string, 0);
      played.push(questions);
      sessions.push(body.sessionId as string);
    }
    // the seeds of the fixed sequence meet first rounds that repeat, and the API kept other rounds
    expect(replaced).toBeGreaterThan(0);
    // 80 questions: about 4 repeated before; the engine now finds other rounds
    expect(repeated).toBeLessThanOrEqual(1);
    // the rounds already stored are never drawn again: each is as it was kept
    for (const [i, id] of sessions.entries()) {
      const stored = readStoredRound((await prisma.gameSession.findUniqueOrThrow({ where: { id } })).questions);
      expect(stored.ok && stored.value.map((q) => q.question)).toEqual(played[i]);
    }

    // a round left halfway goes on with its stored copy, whatever its seed now draws
    const { body: open } = await api(app)
      .post('/trail/rounds')
      .auth(student.token, { type: 'bearer' })
      .send({ substage: PART, cardSeen: true })
      .expect(200);
    await answerRound(app, student.token, open.sessionId as string, 2, 4);
    await prisma.gameSession.update({ where: { id: open.sessionId as string }, data: { seed: 1 } });
    const { body: resumed } = await api(app)
      .get(`/games/sessions/resumable?flow=trail&substage=${PART}`)
      .auth(student.token, { type: 'bearer' })
      .expect(200);
    expect(resumed.round.sessionId).toBe(open.sessionId);
    expect(resumed.round.questions.map((q: { question: unknown }) => q.question)).toEqual(open.questions);
    expect(resumed.round.answers).toHaveLength(4);
  });
});
