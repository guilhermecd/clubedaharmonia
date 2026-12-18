import { T3_OBJECTIVE_COMPETENCIES, T3_POSSIBLE_COMPETENCIES, activeVersionOf } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GamesService } from '../src/games/games.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { answerRound, createTestApp, resetDatabase, teacherWithClassroom } from './support/test-app.js';

/** T3 version 2.0, built part by part and switched off for students (`ACTIVE_CONTENT_VERSION.T3`). */
describe('stage T3, version 2.0 tried before it is switched on', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  it('students still play 1.0', () => expect(activeVersionOf('T3')).toBe('1.0'));

  it.each([
    ['T3.1', 1, 'T3-O01', true],
    ['T3.1', 2, 'T3-O02', true],
    ['T3.2', 1, 'T3-O03', true],
    ['T3.2', 2, 'T3-O04', true],
    ['T3.3', 1, 'T3-O05', false],
  ] as const)(
    '%s level %i: each answer keeps %s, its family, competencies, modality and preparatory: %s',
    async (part, level, objective, preparatory) => {
      const { token, classroomId, teacherId } = await teacherWithClassroom(app, `t3v2-${part}-${level}`);
      const user = { id: teacherId, kind: 'teacher' } as never;
      const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, 7, '2.0');
      expect(await prisma.gameSession.findUnique({ where: { id: round.sessionId } })).toMatchObject({
        contentVersion: '2.0',
      });
      // T3.1: a staff without a clef, nothing sounds; T3.2: the keyboards of CT come with the question
      for (const q of round.questions as unknown as Record<string, unknown>[]) {
        if (part === 'T3.1') expect(q).toMatchObject({ clef: false, silent: true });
        else expect(q).not.toHaveProperty('silent');
        if (q.ask === 'keyOrder') {
          expect(q).toMatchObject({ choices: ['note1Left', 'note1Right'], keyboard: { whiteKeys: 12 } });
          expect((q.keyboard as { lit: number[] }).lit).toHaveLength(2);
        }
      }
      expect(JSON.stringify(round)).not.toMatch(/correctIndex|"answer"|seed/);

      const grade = await answerRound(app, token, round.sessionId, 10);
      expect(grade).toMatchObject({ finished: true, correctCount: 10 });
      const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId } });
      expect(answers).toHaveLength(10);
      for (const a of answers) {
        expect(a).toMatchObject({ objectiveId: objective, result: 'correct', modality: 'visual', preparatory });
        expect(a.originObjectiveId).toBeNull();
        // what the family may record (sheet §5), and never more than the matrix gives the objective
        for (const c of a.competencies) {
          expect(T3_POSSIBLE_COMPETENCIES[a.family!]).toContain(c);
          expect(T3_OBJECTIVE_COMPETENCIES[objective]).toContain(c);
        }
        expect(a.competencies[0]).toBe('C08');
      }
    },
  );

  it('a part not built yet in 2.0 is refused, and 1.0 still plays it', async () => {
    const { classroomId, teacherId } = await teacherWithClassroom(app, 't3v2-none');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const games = app.get(GamesService);
    await expect(games.openTrialRound(user, classroomId, 'T3.4', 1, 7, '2.0')).rejects.toThrow(/not ready/);
    await expect(games.openTrialRound(user, classroomId, 'T3.4', 1, 7)).resolves.toMatchObject({
      questions: expect.any(Array),
    });
  });
});
