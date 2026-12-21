import {
  type Substage,
  T5,
  T5_OBJECTIVE_COMPETENCIES,
  T5_REVIEW_SOURCES,
  type TrailQuestion,
  drawTrailRound,
  levelSpec,
} from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { GamesService } from '../src/games/games.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  answerRound,
  answerTo,
  api,
  createTestApp,
  joinAsStudent,
  questionsOf,
  resetDatabase,
  teacherWithClassroom,
} from './support/test-app.js';

/** The 19 levels of T5 and their objectives (sheet `CONFIGURACAO.yaml`). */
const LEVELS = T5.substages.flatMap((s) =>
  Array.from({ length: s.levels }, (_, i) => [s.id, i + 1, levelSpec(s.id, i + 1)!.objective] as const),
);
const AUDITORY = ['PC', 'PI', 'PR', 'REG', 'AI', 'AS', 'AL', 'LA', 'RS'];

describe('stage T5 (in preview)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(() => resetDatabase(app));
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => app.close());

  const preview = () => {
    const config = app.get(ConfigService);
    const get = config.get.bind(config) as (key: string, options?: object) => unknown;
    vi.spyOn(config, 'get').mockImplementation(((key: string, options?: object) =>
      key === 'PREVIEW_PARTS' ? true : get(key, options)) as never);
  };
  const tryPart = (token: string, classroomId: string, substage: string, level = 1) =>
    api(app)
      .post(`/classrooms/${classroomId}/trail/trial-rounds`)
      .auth(token, { type: 'bearer' })
      .send({ substage, level });

  it('no route opens it: not to the class, a student, a task, nor a teacher without the preview', async () => {
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't5-closed');
    const student = await joinAsStudent(app, inviteCode, 'Lia');
    await tryPart(token, classroomId, 'T5.1').expect(409);
    await api(app)
      .put(`/classrooms/${classroomId}/trail/released`)
      .auth(token, { type: 'bearer' })
      .send({ substages: ['T5.1'], released: true })
      .expect(400);
    await api(app)
      .post(`/classrooms/${classroomId}/trail/unlock`)
      .auth(token, { type: 'bearer' })
      .send({ substage: 'T5.1', studentIds: [student.studentId] })
      .expect(400);
    const round = await api(app)
      .post('/trail/rounds')
      .auth(student.token, { type: 'bearer' })
      .send({ substage: 'T5.1', cardSeen: true });
    expect(round.status).toBeGreaterThanOrEqual(400);
    // the map still shows T5 as "em breve"
    const map = await api(app).get('/trail').auth(student.token, { type: 'bearer' }).expect(200);
    expect(JSON.stringify(map.body)).not.toContain('T5.1');
  });

  it('with the preview on, a teacher tries every level, and no answer is sent', async () => {
    preview();
    const { token, classroomId } = await teacherWithClassroom(app, 't5-try');
    for (const [part, level] of LEVELS) {
      const { body } = await tryPart(token, classroomId, part, level).expect(200);
      expect(body.questions, `${part} ${level}`).toHaveLength(10);
      expect(JSON.stringify(body)).not.toMatch(/correctIndex|matches|"answer"|seed/);
    }
  });

  it.each(LEVELS)(
    '%s level %i: each answer keeps %s, its family, competencies and modality',
    async (part, level, objective) => {
      preview();
      const { token, classroomId, teacherId } = await teacherWithClassroom(app, `t5-${part}-${level}`);
      const user = { id: teacherId, kind: 'teacher' } as never;
      const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, 17);
      const grade = await answerRound(app, token, round.sessionId, 10);
      expect(grade).toMatchObject({ finished: true, correctCount: 10 });
      const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId } });
      expect(answers).toHaveLength(10);
      for (const a of answers) {
        expect(a).toMatchObject({ objectiveId: objective, result: 'correct', preparatory: false });
        const listed = a.originObjectiveId
          ? T5_OBJECTIVE_COMPETENCIES[a.originObjectiveId]!
          : levelSpec(part, level)!.objectiveCompetencies;
        if (part === 'T5.8') expect(a.originObjectiveId).toMatch(/^T5-O(0\d|1[0-7])$/);
        else expect(a.originObjectiveId).toBeNull();
        expect(a.competencies.length).toBeGreaterThan(0);
        for (const c of a.competencies) expect(listed).toContain(c);
        expect(a.modality).toBe(
          AUDITORY.includes(a.family!) ? 'auditory' : a.family === 'FILL' ? 'constructive' : 'visual',
        );
        const q = a.question as unknown as TrailQuestion;
        if (q.kind === 'fill') {
          expect(a.components).toEqual({ units: q.units, total: q.units, rests: q.rests, restsAsked: q.rests });
        } else if (q.kind === 'rhythmSequence') {
          expect(a.components).toEqual({ right: q.places, total: q.places });
        } else if (q.kind === 'rhythmPairs') {
          expect(a.components).toEqual({ right: 3, total: 3 });
        } else {
          expect(a.components).toBeNull();
        }
      }
    },
  );

  it('Complete os tempos: ✓ any right way, ~ near, ✗ far; the answer shows one right way', async () => {
    preview();
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't5-fill');
    const seed = Array.from({ length: 300 }, (_, i) => i + 1).find((s) => {
      const q = drawTrailRound('T5.6', 1, s);
      return q[0]!.kind === 'fill' && q[1]!.kind === 'fill';
    })!;
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T5.6', 1, seed);
    const [first, second] = (await questionsOf(app, round.sessionId)) as Extract<TrailQuestion, { kind: 'fill' }>[];
    const right = answerTo(first!, true) as { order: number[] };
    const ok = await api(app)
      .post(`/games/sessions/${round.sessionId}/answers`)
      .auth(token, { type: 'bearer' })
      .send({ position: 0, order: [...right.order].reverse() })
      .expect(200);
    expect(ok.body).toMatchObject({ isCorrect: true, result: 'correct' });
    // the wrong number of pieces is not an answer
    await api(app)
      .post(`/games/sessions/${round.sessionId}/answers`)
      .auth(token, { type: 'bearer' })
      .send({ position: 1, order: Array.from({ length: second!.pieces + 1 }, () => 2) })
      .expect(400);
    const far = await api(app)
      .post(`/games/sessions/${round.sessionId}/answers`)
      .auth(token, { type: 'bearer' })
      .send({ position: 1, ...answerTo(second!, false) })
      .expect(200);
    expect(far.body.isCorrect).toBe(false);
    expect(far.body.correctOrder).toHaveLength(second!.pieces);
  });

  it.each(['A', 'B', 'C'] as const)(
    'the teacher tries O19 variant %s, and nothing is recorded as a good round',
    async (variant) => {
      preview();
      const { token, classroomId } = await teacherWithClassroom(app, `t5-try-o19-${variant}`);
      const { body } = await api(app)
        .post(`/classrooms/${classroomId}/trail/trial-rounds`)
        .auth(token, { type: 'bearer' })
        .send({ substage: 'T5.8', level: 2, variant })
        .expect(200);
      const stored = await prisma.gameSession.findUniqueOrThrow({ where: { id: body.sessionId } });
      expect(stored.isTeacherTrial).toBe(true);
      const sources = (stored.questions as { evidence: { origin: string; family: string } }[]).map(
        (q) => `${q.evidence.origin.slice(3)}/${q.evidence.family}`,
      );
      expect(sources.sort()).toEqual([...T5_REVIEW_SOURCES[variant]].sort());
      expect(await prisma.stageProgress.count({ where: { classroomsId: classroomId } })).toBe(0);
    },
  );

  it('a variant only where the level has variants', async () => {
    preview();
    const { token, classroomId } = await teacherWithClassroom(app, 't5-try-variant-wrong');
    const send = (data: object) =>
      api(app).post(`/classrooms/${classroomId}/trail/trial-rounds`).auth(token, { type: 'bearer' }).send(data);
    await send({ substage: 'T5.8', level: 1, variant: 'B' }).expect(400);
    await send({ substage: 'T5.1', level: 1, variant: 'A' }).expect(400);
    await send({ substage: 'T5.8', level: 2, variant: 'D' }).expect(400);
  });

  describe('a student in T5.8 (the parts opened for this test only)', () => {
    const ready = T5.substages.map((s) => s.assetsReady);
    beforeEach(() => T5.substages.forEach((s: Substage) => Object.assign(s, { assetsReady: true })));
    afterEach(() => T5.substages.forEach((s: Substage, i) => Object.assign(s, { assetsReady: ready[i] })));

    it.each([
      [0, 'A'],
      [1, 'B'],
      [2, 'C'],
    ] as const)('O19 with %i good round(s) plays variant %s', async (goodRounds, variant) => {
      const { classroomId, inviteCode } = await teacherWithClassroom(app, `t5-o19-${variant}`);
      const { token, studentId } = await joinAsStudent(app, inviteCode, 'Lia');
      await prisma.stageProgress.create({
        data: { studentId, classroomsId: classroomId, stage: 'T5', substage: 'T5.8', level: 2, goodRounds },
      });
      const { body } = await api(app)
        .post('/trail/rounds')
        .auth(token, { type: 'bearer' })
        .send({ substage: 'T5.8', cardSeen: true })
        .expect(200);
      expect(body.level).toBe(2);
      const stored = await prisma.gameSession.findUniqueOrThrow({ where: { id: body.sessionId } });
      const sources = (stored.questions as { evidence: { origin: string; family: string } }[]).map(
        (q) => `${q.evidence.origin.slice(3)}/${q.evidence.family}`,
      );
      expect(sources.sort()).toEqual([...T5_REVIEW_SOURCES[variant]].sort());
    });
  });
});
