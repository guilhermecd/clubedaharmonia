import { T1_FAMILY_COMPETENCIES, activeVersionOf } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GamesService } from '../src/games/games.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { answerRound, api, createTestApp, resetDatabase, teacherWithClassroom } from './support/test-app.js';

/**
 * T1 version 2.0, built part by part and switched off for students (`ACTIVE_CONTENT_VERSION.T1`).
 * One competency per family, as the YAML gives it; CC is conceptual (decision of 19/12/2026).
 */
describe('stage T1, version 2.0 tried before it is switched on', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  it('students still play 1.0', () => expect(activeVersionOf('T1')).toBe('1.0'));

  it.each([
    ['T1.1', 1, 'T1-O01'],
    ['T1.2', 1, 'T1-O02'],
    ['T1.2', 2, 'T1-O03'],
    ['T1.2', 3, 'T1-O04'],
    ['T1.2', 4, 'T1-O05'],
  ] as const)(
    '%s level %i: each answer keeps %s, its family, competency and modality',
    async (part, level, objective) => {
      const { token, classroomId, teacherId } = await teacherWithClassroom(app, `t1v2-${part}-${level}`);
      const user = { id: teacherId, kind: 'teacher' } as never;
      const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, 7, '2.0');
      expect(await prisma.gameSession.findUnique({ where: { id: round.sessionId } })).toMatchObject({
        contentVersion: '2.0',
      });
      for (const q of round.questions as unknown as Record<string, unknown>[]) {
        if (q.kind === 'statement') {
          // CC: two sentences of one pair, no sound
          expect(q.statements).toHaveLength(2);
          expect(q).not.toHaveProperty('sounds');
          continue;
        }
        expect(q).toMatchObject({
          kind: 'listen',
          mustHear: true,
          soundRequired: true,
          evenTiming: true,
          confirm: true,
        });
        for (const sound of q.sounds as { events: Record<string, unknown>[] }[]) {
          for (const e of sound.events) expect(e.levelDb).toBeLessThanOrEqual(0);
        }
      }
      expect(JSON.stringify(round)).not.toMatch(/correctIndex|"targets"|seed|right|wrong/);

      const grade = await answerRound(app, token, round.sessionId, 10);
      expect(grade).toMatchObject({ finished: true, correctCount: 10 });
      const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId } });
      expect(answers).toHaveLength(10);
      for (const a of answers) {
        expect(a).toMatchObject({
          objectiveId: objective,
          originObjectiveId: null,
          result: 'correct',
          modality: a.family === 'CC' ? 'conceptual' : 'auditory',
          preparatory: false,
        });
        expect(a.competencies).toEqual([T1_FAMILY_COMPETENCIES[a.family!]]);
      }
    },
  );

  it('CC: the sentences go by id; the right one is graded only by the API', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't1v2-cc');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T1.1', 1, 7, '2.0');
    const questions = round.questions as unknown as { kind: string; statements?: string[] }[];
    const position = questions.findIndex((q) => q.kind === 'statement');
    if (position > 0) await answerRound(app, token, round.sessionId, position, position);
    const statements = questions[position]!.statements!;
    // the ids do not say which is right: both come from the same pair, in a balanced order
    expect(new Set(statements.map((s) => s.split('.')[0])).size).toBe(1);
    expect(statements.map((s) => s.split('.')[1]).sort()).toEqual(['a', 'b']);
    const { body } = await api(app)
      .post(`/games/sessions/${round.sessionId}/answers`)
      .auth(token, { type: 'bearer' })
      .send({ position, optionIndex: 2 })
      .expect(400);
    expect(JSON.stringify(body)).toMatch(/optionIndex/);
  });

  it('parts not built in 2.0 are refused; 1.0 still plays them', async () => {
    const { classroomId, teacherId } = await teacherWithClassroom(app, 't1v2-none');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const games = app.get(GamesService);
    await expect(games.openTrialRound(user, classroomId, 'T1.7', 1, 7, '2.0')).rejects.toThrow(/not ready/);
    const round = await games.openTrialRound(user, classroomId, 'T1.7', 1, 7);
    expect(await prisma.gameSession.findUnique({ where: { id: round.sessionId } })).toMatchObject({
      contentVersion: '1.0',
    });
  });
});
