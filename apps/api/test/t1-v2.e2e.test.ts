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
    ['T1.2', 5, 'T1-O06'],
    ['T1.3', 1, 'T1-O07'],
    ['T1.3', 2, 'T1-O08'],
    ['T1.3', 3, 'T1-O09'],
    ['T1.3', 4, 'T1-O10'],
    ['T1.4', 1, 'T1-O11'],
    ['T1.4', 2, 'T1-O12'],
    ['T1.4', 3, 'T1-O13'],
    ['T1.5', 1, 'T1-O14'],
    ['T1.5', 2, 'T1-O15'],
    ['T1.5', 3, 'T1-O16'],
    ['T1.6', 1, 'T1-O17'],
    ['T1.6', 2, 'T1-O18'],
    ['T1.6', 3, 'T1-O19'],
    ['T1.7', 1, 'T1-O20'],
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
        if (q.kind === 'soundSequence') {
          // ATO and DO: the cards or the melody, never the order
          expect(q).toMatchObject({
            mustHear: true,
            soundRequired: true,
            evenTiming: true,
            places: expect.any(Number),
          });
          expect(q).not.toHaveProperty('answer');
        } else {
          expect(q).toMatchObject({
            kind: 'listen',
            mustHear: true,
            soundRequired: true,
            evenTiming: true,
            confirm: true,
          });
        }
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

  it('TD and IE: the bars and the ramp of the level reach the screen; the drawings never say which is right', async () => {
    const { classroomId, teacherId } = await teacherWithClassroom(app, 't1v2-td-ie');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const games = app.get(GamesService);
    const bars = await games.openTrialRound(user, classroomId, 'T1.4', 2, 7, '2.0');
    const td = (bars.questions as unknown as { ask: string; answers: { kind: string; lengths?: number[] }[] }[]).filter(
      (q) => q.ask === 't1LengthBars',
    );
    expect(td).toHaveLength(4);
    for (const q of td) {
      expect(q.answers.map((a) => a.kind)).toEqual(['bars', 'bars']);
      expect(q.answers[1]!.lengths).toEqual([...q.answers[0]!.lengths!].reverse());
    }
    const swell = await games.openTrialRound(user, classroomId, 'T1.5', 3, 7, '2.0');
    const ramps = (swell.questions as unknown as { sounds: { events: { levelDb: number; endLevelDb?: number }[] }[] }[])
      .map((q) => q.sounds[0]!.events[0]!)
      .map((e) => (e.endLevelDb ?? e.levelDb) - e.levelDb);
    expect(new Set(ramps)).toEqual(new Set([12, -12, 0]));
  });

  it('BR and O19: the reference and the transfer reach the screen; BC says the instrument asked', async () => {
    const { classroomId, teacherId } = await teacherWithClassroom(app, 't1v2-timbre');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const games = app.get(GamesService);
    type Q = { ask: string; reference?: boolean; transfer?: boolean; instrument?: string; sounds: unknown[] };
    const first = (await games.openTrialRound(user, classroomId, 'T1.6', 1, 7, '2.0')).questions as unknown as Q[];
    const br = first.filter((q) => q.ask === 't1SameAsReference');
    expect(br).toHaveLength(4);
    for (const q of br) expect(q).toMatchObject({ reference: true, sounds: [{}, {}, {}] });
    expect(first.some((q) => q.transfer)).toBe(false);
    const second = (await games.openTrialRound(user, classroomId, 'T1.6', 2, 7, '2.0')).questions as unknown as Q[];
    for (const q of second.filter((q) => q.ask === 't1MadeBy')) expect(q.instrument).toEqual(expect.any(String));
    const third = (await games.openTrialRound(user, classroomId, 'T1.6', 3, 7, '2.0')).questions as unknown as Q[];
    expect(third.every((q) => q.transfer)).toBe(true);
  });

  it.each([
    [2, 'T1-O21'],
    [3, 'T1-O22'],
  ] as const)(
    "T1.7 level %i (%s): each review item keeps its objective of origin and its family's competency",
    async (level, objective) => {
      const { token, classroomId, teacherId } = await teacherWithClassroom(app, `t1v2-review-${level}`);
      const user = { id: teacherId, kind: 'teacher' } as never;
      const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T1.7', level, 7, '2.0');
      expect(JSON.stringify(round)).not.toMatch(/correctIndex|correctSet|"targets"|seed/);
      expect(round.levels).toBe(3);
      // each review item says the part it takes up again; X2 is the level's own
      for (const q of round.questions as unknown as { ask?: string; reviewOf?: string }[]) {
        if (q.ask === 't1TwoChanged') expect(q.reviewOf).toBeUndefined();
        else expect(q.reviewOf).toMatch(/^T1\.[1-7]$/);
      }
      const grade = await answerRound(app, token, round.sessionId, 10);
      expect(grade).toMatchObject({ finished: true, correctCount: 10 });
      const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId } });
      const origins: Record<string, string> = {
        CL: 'T1-O01',
        AG: 'T1-O04',
        AA: 'T1-O05',
        DO: 'T1-O10',
        DC: 'T1-O10',
        TC: 'T1-O11',
        TL: 'T1-O11',
        II: 'T1-O15',
        B4: 'T1-O19',
        X1: 'T1-O20',
        ATO: 'T1-O06',
        TO: 'T1-O13',
      };
      for (const a of answers) {
        expect(a).toMatchObject({
          objectiveId: objective,
          originObjectiveId: a.family === 'X2' ? null : origins[a.family!],
          modality: 'auditory',
          result: 'correct',
        });
        expect(a.competencies).toEqual([T1_FAMILY_COMPETENCIES[a.family!]]);
      }
    },
  );

  it('X2: exactly two options; one of the two right is ~ with 1/2 kept, and the right pair comes back', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't1v2-x2');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T1.7', 3, 7, '2.0');
    const questions = round.questions as unknown as { ask: string; choose?: number }[];
    const position = questions.findIndex((q) => q.ask === 't1TwoChanged');
    expect(questions[position]!.choose).toBe(2);
    if (position > 0) await answerRound(app, token, round.sessionId, position, position);
    const send = (body: object) =>
      api(app).post(`/games/sessions/${round.sessionId}/answers`).auth(token, { type: 'bearer' }).send(body);
    await send({ position, optionIndex: 0 }).expect(400);
    await send({ position, optionIndexes: [1, 1] }).expect(400);
    const stored = await prisma.gameSession.findUnique({ where: { id: round.sessionId } });
    const drawn = (stored!.questions as unknown as { question: { correctSet: number[] } }[])[position]!.question;
    const out = [0, 1, 2].find((i) => !drawn.correctSet.includes(i))!;
    const { body } = await send({ position, optionIndexes: [out, drawn.correctSet[0]] }).expect(200);
    expect(body).toMatchObject({ result: 'partial', isCorrect: false, correctIndexes: drawn.correctSet });
    const answer = await prisma.answer.findFirst({ where: { gameSessionsId: round.sessionId, position } });
    expect(answer!.components).toEqual({ right: 1, total: 2 });
  });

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

  it('ATO and DO: one place right is ~, with the places right out of all recorded', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't1v2-build');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T1.3', 4, 7, '2.0');
    const questions = round.questions as unknown as { kind: string; places?: number }[];
    const position = questions.findIndex((q) => q.kind === 'soundSequence');
    if (position > 0) await answerRound(app, token, round.sessionId, position, position);
    const session = await prisma.gameSession.findUnique({ where: { id: round.sessionId } });
    const stored = (session!.questions as { question: { answer: number[] } }[])[position]!.question;
    // the first arrow right, the others turned
    const order = stored.answer.map((a, i) => (i === 0 ? a : (a + 1) % 3));
    const { body } = await api(app)
      .post(`/games/sessions/${round.sessionId}/answers`)
      .auth(token, { type: 'bearer' })
      .send({ position, order })
      .expect(200);
    expect(body).toMatchObject({ isCorrect: false, result: 'partial', correctOrder: stored.answer });
    const answer = await prisma.answer.findFirst({ where: { gameSessionsId: round.sessionId, position } });
    expect(answer).toMatchObject({ family: 'DO', components: { right: 1, total: stored.answer.length } });
  });

  it('every part of T1 is built in 2.0, but without asking for it a round is still 1.0', async () => {
    const { classroomId, teacherId } = await teacherWithClassroom(app, 't1v2-none');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const games = app.get(GamesService);
    await expect(games.openTrialRound(user, classroomId, 'T1.7', 4, 7, '2.0')).rejects.toThrow();
    const round = await games.openTrialRound(user, classroomId, 'T1.7', 1, 7);
    expect(await prisma.gameSession.findUnique({ where: { id: round.sessionId } })).toMatchObject({
      contentVersion: '1.0',
    });
  });
});
