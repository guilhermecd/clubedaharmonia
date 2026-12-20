import { T3_OBJECTIVE_COMPETENCIES, T3_POSSIBLE_COMPETENCIES, activeVersionOf } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GamesService } from '../src/games/games.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { answerRound, createTestApp, resetDatabase, teacherWithClassroom } from './support/test-app.js';

/**
 * Competencies the approved table records beyond what the matrix v0.7 gives the objective, to
 * harmonize in the documents (docs/implementacao-v2/fase-3-t3.md): CP reads C01 in O08, SK
 * reproduces the melody (C02) in O12.
 */
const DIVERGENCES = ['T3-O08:CP:C01', 'T3-O12:SK:C02'];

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
    ['T3.4', 1, 'T3-O06', false],
    ['T3.4', 2, 'T3-O07', false],
    ['T3.5', 1, 'T3-O08', false],
    ['T3.5', 2, 'T3-O09', false],
    ['T3.6', 1, 'T3-O10', false],
    ['T3.6', 2, 'T3-O11', false],
    ['T3.6', 3, 'T3-O12', false],
    ['T3.7', 1, 'T3-O13', false],
    ['T3.7', 2, 'T3-O14', false],
    // the review: each answer keeps its origin, and the preparatory C08 of O01–O04 with it
    ['T3.8', 1, 'T3-O15', 'origin'],
    ['T3.8', 2, 'T3-O16', 'origin'],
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
        // (the review keeps T3.1's staff without a clef, silent too)
        else if (q.clef === false) expect(q).toMatchObject({ silent: true });
        else expect(q).not.toHaveProperty('silent');
        // T3.6: chosen in silence, a reference of register on the keyboard, never asked for
        if (q.kind === 'find') expect(q).toMatchObject({ confirm: true, keyboard: { reference: expect.any(Number) } });
        if (q.kind === 'keySequence') expect(q).toMatchObject({ silentTaps: true, keyboard: { whiteKeys: 15 } });
        // T3.7: the sound plays to its end before the answers open, and again after them
        if (q.kind === 'listen') expect(q).toMatchObject({ mustHear: true, replayAfterAnswer: true });
        if (q.prompt === 'lastNote') expect(q).toMatchObject({ shown: 1 });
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
        const origin = a.originObjectiveId;
        expect(a).toMatchObject({
          objectiveId: objective,
          result: 'correct',
          modality: ['AM', 'AF', 'AX', 'AR'].includes(a.family!) ? 'auditory' : 'visual',
          preparatory:
            preparatory === 'origin' ? ['T3-O01', 'T3-O02', 'T3-O03', 'T3-O04'].includes(origin ?? '') : preparatory,
        });
        if (part === 'T3.8') expect(origin).toMatch(/^T3-O(0\d|1[0-4])$/);
        else expect(origin).toBeNull();
        // what the family may record (sheet §5), and never more than the matrix gives the objective
        // (in the review, the objective of origin)
        const own = origin ?? objective;
        for (const c of a.competencies) {
          expect(T3_POSSIBLE_COMPETENCIES[a.family!]).toContain(c);
          if (!DIVERGENCES.includes(`${own}:${a.family}:${c}`)) {
            expect(T3_OBJECTIVE_COMPETENCIES[own]).toContain(c);
          }
        }
        // Ponha na pauta writes (C09) and records nothing of reading
        expect(a.competencies[0]).toBe(a.family === 'PN' || a.family === 'KP' ? 'C09' : 'C08');
      }
    },
  );

  it('SN: a bank of the 7 names, used again; each answer keeps how many names are right', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't3v2-sn');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T3.4', 2, 7, '2.0');
    const sn = (round.questions as unknown as Record<string, unknown>[]).filter((q) => q.kind === 'sequence');
    expect(sn).toHaveLength(2);
    for (const q of sn) expect(q).toMatchObject({ names: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], reusable: true });
    // PN: one exact place asked by its register, and one name alone
    const pn = (round.questions as unknown as { kind: string; write?: { register?: string } }[]).filter(
      (q) => q.kind === 'place',
    );
    expect(pn.filter((q) => q.write?.register)).toHaveLength(1);

    await answerRound(app, token, round.sessionId, 0);
    const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId, family: 'SN' } });
    expect(answers).toHaveLength(2);
    for (const a of answers) {
      const { right, total } = a.components as { right: number; total: number };
      expect([3, 4]).toContain(total);
      expect(right).toBeLessThan(total);
      expect(a.result).toBe(right > 0 ? 'partial' : 'wrong');
    }
  });

  it('SK: each answer keeps the keys right in their place and the names right in any octave', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't3v2-sk');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T3.6', 3, 7, '2.0');
    await answerRound(app, token, round.sessionId, 10);
    const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId, family: 'SK' } });
    expect(answers).toHaveLength(3);
    for (const a of answers) {
      const { right, named, total } = a.components as { right: number; named: number; total: number };
      expect([3, 4]).toContain(total);
      expect({ right, named }).toEqual({ right: total, named: total });
      expect(a.competencies).toEqual(['C08', 'C07', 'C02']);
    }
  });

  it('a part of another stage (T1.1, built in 2.0 by phase 5) plays both versions', async () => {
    const { classroomId, teacherId } = await teacherWithClassroom(app, 't3v2-none');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const games = app.get(GamesService);
    await expect(games.openTrialRound(user, classroomId, 'T1.1', 1, 7, '2.0')).resolves.toMatchObject({
      questions: expect.any(Array),
    });
    await expect(games.openTrialRound(user, classroomId, 'T1.1', 1, 7)).resolves.toMatchObject({
      questions: expect.any(Array),
    });
  });
});
