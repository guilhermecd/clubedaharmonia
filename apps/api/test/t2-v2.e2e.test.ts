import {
  T2_FAMILY_COMPETENCIES,
  T2_OBJECTIVE_COMPETENCIES,
  T2_PREPARATORY_FAMILIES,
  activeVersionOf,
} from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GamesService } from '../src/games/games.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { answerRound, api, createTestApp, resetDatabase, teacherWithClassroom } from './support/test-app.js';

/**
 * T2 version 2.0, built part by part and switched off for students (`ACTIVE_CONTENT_VERSION.T2`).
 * Competencies by the table approved on 18/12/2026 (docs/implementacao-v2/fase-4-t2.md §1).
 */
describe('stage T2, version 2.0 tried before it is switched on', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  it('students still play 1.0', () => expect(activeVersionOf('T2')).toBe('1.0'));

  it.each([
    ['T2.1', 1, 'T2-O01'],
    ['T2.2', 1, 'T2-O02'],
  ] as const)(
    '%s level %i: each answer keeps %s, its family, competencies and modality',
    async (part, level, objective) => {
      const { token, classroomId, teacherId } = await teacherWithClassroom(app, `t2v2-${part}-${level}`);
      const user = { id: teacherId, kind: 'teacher' } as never;
      const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, 7, '2.0');
      expect(await prisma.gameSession.findUnique({ where: { id: round.sessionId } })).toMatchObject({
        contentVersion: '2.0',
      });
      for (const q of round.questions as unknown as Record<string, unknown>[]) {
        // 8 white keys, no names on them
        expect(q).toMatchObject({ keyboard: { whiteKeys: 8, labels: false } });
        // T2.2: a natural note is asked; T2.1 asks for groups and places, never a name
        if (q.kind === 'find') {
          if (part === 'T2.2') expect(q).toMatchObject({ naturalOnly: true });
          else expect(q).not.toHaveProperty('naturalOnly');
        }
      }
      expect(JSON.stringify(round)).not.toMatch(/correctIndex|"targets"|seed/);

      const grade = await answerRound(app, token, round.sessionId, 10);
      expect(grade).toMatchObject({ finished: true, correctCount: 10 });
      const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId } });
      expect(answers).toHaveLength(10);
      for (const a of answers) {
        expect(a).toMatchObject({
          objectiveId: objective,
          originObjectiveId: null,
          result: 'correct',
          modality: 'visual',
          // G1–G3 are preparatory evidence of C06, documented; T3's flag (C08 only) is not used
          preparatory: false,
        });
        expect(a.competencies).toEqual(T2_FAMILY_COMPETENCIES[a.family!]);
        for (const c of a.competencies) expect(T2_OBJECTIVE_COMPETENCIES[objective]).toContain(c);
        if (part === 'T2.1') expect(T2_PREPARATORY_FAMILIES).toContain(a.family);
      }
    },
  );

  it('T2.2: a black key tapped where the Dó is asked is wrong', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't2v2-black');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T2.2', 1, 7, '2.0');
    const questions = round.questions as unknown as { kind: string; prompt?: { type: string } }[];
    const position = questions.findIndex((q) => q.prompt?.type === 'note');
    // the answers come in order: the ones before it right
    if (position > 0) await answerRound(app, token, round.sessionId, position, position);
    // Dó♯4, a black key
    const { body } = await api(app)
      .post(`/games/sessions/${round.sessionId}/answers`)
      .auth(token, { type: 'bearer' })
      .send({ position, keys: [61] })
      .expect(200);
    expect(body).toMatchObject({ isCorrect: false, result: 'wrong' });
  });

  it('a part not built yet in 2.0 is refused, and 1.0 still plays it', async () => {
    const { classroomId, teacherId } = await teacherWithClassroom(app, 't2v2-none');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const games = app.get(GamesService);
    await expect(games.openTrialRound(user, classroomId, 'T2.3', 1, 7, '2.0')).rejects.toThrow(/not ready/);
    await expect(games.openTrialRound(user, classroomId, 'T2.3', 1, 7)).resolves.toMatchObject({
      questions: expect.any(Array),
    });
  });
});
