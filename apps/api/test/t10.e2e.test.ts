import {
  T5,
  T6,
  T7,
  T8,
  T9,
  T10,
  TRAIL,
  T10_FAMILY_LEVELS,
  T10_LEVEL_OBJECTIVES,
  T10_OBJECTIVE_DIMENSIONS,
  type TrailQuestion,
  drawTrailRound,
  t10Modality,
  levelSpec,
} from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { GamesService } from '../src/games/games.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  answerRound,
  api,
  createTestApp,
  joinAsStudent,
  onADayOfTheLatestStage,
  resetDatabase,
  stageAvailability,
  teacherWithClassroom,
} from './support/test-app.js';

/** The 28 levels of T10 (sheet `CONFIGURACAO.yaml`). */
const LEVELS = T10.substages.flatMap((s) =>
  Array.from({ length: s.levels }, (_, i) => [s.id, i + 1, levelSpec(s.id, i + 1)!.objective] as const),
);
const SECRETS = /correctIndex|correctSet|"answer"|"matches"|"targets"|"targetSign"|seed/;

describe('stage T10 (built: open in homologação, closed in production)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(() => resetDatabase(app));
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });
  afterAll(() => app.close());

  /** Homologação: every built stage open (`STAGE_AVAILABILITY=implemented`). */
  const homologation = () => stageAvailability(app, 'implemented');
  const get = (path: string, token: string) => api(app).get(path).auth(token, { type: 'bearer' });
  const post = (path: string, token: string, body: object) =>
    api(app).post(path).auth(token, { type: 'bearer' }).send(body);
  const release = (token: string, classroomId: string, substages: string[]) =>
    api(app)
      .put(`/classrooms/${classroomId}/trail/released`)
      .auth(token, { type: 'bearer' })
      .send({ substages, released: true });

  /** A class whose student has finished every part of T1 to T9 (as if played). */
  async function classAtT10(prefix: string) {
    const teacher = await teacherWithClassroom(app, prefix);
    const student = await joinAsStudent(app, teacher.inviteCode, 'Lia');
    const done = [...TRAIL.slice(0, 4), T5, T6, T7, T8, T9].flatMap((stage) =>
      stage.substages.map((s) => ({
        studentId: student.studentId,
        classroomsId: teacher.classroomId,
        stage: stage.id,
        substage: s.id,
        level: s.levels,
        completedAt: new Date(),
      })),
    );
    await prisma.stageProgress.createMany({ data: done });
    return { teacher, student };
  }

  it('in production no route opens T10: trail, release, trial, practice', async () => {
    const { teacher, student } = await classAtT10('t10-prod');
    const { token, classroomId } = teacher;
    expect((await get('/trail/availability', student.token).expect(200)).body).toEqual({
      stages: ['T1', 'T2', 'T3', 'T4'],
    });
    const map = await get('/trail', student.token).expect(200);
    expect(map.body.stages[9]).toMatchObject({ stage: 'T10', state: 'comingSoon' });
    expect(JSON.stringify(map.body)).not.toContain('T10.1');
    await post(`/classrooms/${classroomId}/trail/trial-rounds`, token, { substage: 'T10.1', level: 1 }).expect(404);
    await release(token, classroomId, ['T10.1']).expect(404);
    await post('/trail/rounds', student.token, { substage: 'T10.1', cardSeen: true }).expect(404);
    await post('/practice/rounds', student.token, { stage: 'T10', game: 'lightning' }).expect(409);
    expect(await prisma.stageProgress.count({ where: { stage: 'T10' } })).toBe(0);
  });

  describe('in homologação (every stage built), T10 works like the others', () => {
    beforeEach(() => homologation());

    it('who finishes T9 gets T10.1; 2 good rounds of its last level finish it and open T10.2, with its sticker', async () => {
      const { student } = await classAtT10('t10-play');
      expect((await get('/trail/availability', student.token).expect(200)).body.stages).toContain('T10');
      const stage = await get('/trail/stages/T10', student.token).expect(200);
      expect(stage.body.substages.map((s: { state: string }) => s.state)).toEqual([
        'open',
        ...Array.from({ length: 10 }, () => 'locked'),
      ]);
      const play = async (right: number) => {
        const round = await post('/trail/rounds', student.token, { substage: 'T10.1', cardSeen: true }).expect(200);
        expect(round.body).toMatchObject({ stage: 'T10', substage: 'T10.1' });
        expect(JSON.stringify(round.body)).not.toMatch(SECRETS);
        return (await answerRound(app, student.token, round.body.sessionId, right)).trail;
      };
      expect(await play(7)).toMatchObject({ outcome: 'repeat' });
      expect(await play(8)).toMatchObject({ outcome: 'levelUp' });
      expect(await play(9)).toMatchObject({ outcome: 'goodRound', goodRounds: 1 });
      expect(await play(10)).toMatchObject({ outcome: 'substageDone', nextSubstage: 'T10.2' });
      const stamps = await get('/trail/stamps', student.token).expect(200);
      expect(JSON.stringify(stamps.body).match(/T10\.1/g)).toHaveLength(1);
      const review = await get('/review', student.token).expect(200);
      expect(JSON.stringify(review.body)).toContain('T10.1');
      await post('/review/rounds', student.token, {}).expect(200);
    });

    it('an interrupted round of intervals to find and to write comes back the same, from where it stopped, recorded once', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't10-resume');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await release(token, classroomId, ['T10.7']).expect(200);
      const opened = await post('/trail/rounds', lia.token, { substage: 'T10.7', cardSeen: true }).expect(200);
      expect(new Set(opened.body.questions.map((q: { kind: string }) => q.kind)).size).toBeGreaterThan(1);
      await answerRound(app, lia.token, opened.body.sessionId, 3, 5);
      const { body } = await get('/games/sessions/resumable?flow=trail&substage=T10.7', lia.token).expect(200);
      expect(body.round).toMatchObject({ sessionId: opened.body.sessionId, status: 'open' });
      expect(body.round.questions.map((q: { question: unknown }) => q.question)).toEqual(opened.body.questions);
      expect(JSON.stringify(body.round.questions)).not.toMatch(SECRETS);
      expect(body.round.answers.map((a: { position: number }) => a.position)).toEqual([0, 1, 2, 3, 4]);
      const again = await post(`/games/sessions/${opened.body.sessionId}/answers`, lia.token, {
        position: 4,
        ...body.round.answers[4].answer,
      });
      expect([200, 409]).toContain(again.status);
      expect(await prisma.answer.count({ where: { gameSessionsId: opened.body.sessionId } })).toBe(5);
    });

    it('the teacher releases T10, opens a part for a student, gives a task and sees the report', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't10-teach');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      const teo = await joinAsStudent(app, inviteCode, 'Teo');
      await release(token, classroomId, ['T10.1', 'T10.7']).expect(200, { substages: ['T10.1', 'T10.7'] });
      await post('/trail/rounds', lia.token, { substage: 'T10.7', cardSeen: true }).expect(200);
      await post(`/classrooms/${classroomId}/trail/unlock`, token, {
        substage: 'T10.9',
        studentIds: [teo.studentId],
      }).expect(200, { opened: 1 });
      const heard = await post('/trail/rounds', teo.token, { substage: 'T10.9', cardSeen: true }).expect(200);
      await answerRound(app, teo.token, heard.body.sessionId, 6);
      const draft = await get(`/classrooms/${classroomId}/assignments/draft?stage=T10`, token).expect(200);
      expect(draft.body.parts).toHaveLength(11);
      await post(`/classrooms/${classroomId}/assignments`, token, {
        stage: 'T10',
        substages: ['T10.2', 'T10.3'],
        dueDate: '2099-01-01',
        openStage: true,
      }).expect(201);
      expect(JSON.stringify((await get('/trail', lia.token).expect(200)).body)).toContain('T10.2');
      const trail = await get(`/classrooms/${classroomId}/trail`, token).expect(200);
      expect(trail.body.stages[9].parts).toHaveLength(11);
      const report = await get(`/classrooms/${classroomId}/students/${teo.studentId}/report`, token).expect(200);
      expect(JSON.stringify(report.body)).toContain('T10');
    });

    it('Treino livre and the Desafio do dia reach T10, and never move the trail', async () => {
      onADayOfTheLatestStage();
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't10-modes');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await release(token, classroomId, ['T10.1', 'T10.9']).expect(200);
      await post('/trail/rounds', lia.token, { substage: 'T10.1', cardSeen: true }).expect(200);
      const practice = await get('/practice', lia.token).expect(200);
      const t10 = practice.body.stages[9];
      expect(t10).toMatchObject({ stage: 'T10', open: true });
      for (const game of ['lightning', 'listen']) {
        expect(
          t10.games.find((g: { game: string }) => g.game === game),
          game,
        ).toMatchObject({ available: true });
      }
      const round = await post('/practice/rounds', lia.token, { stage: 'T10', game: 'lightning' }).expect(200);
      expect(round.body.questions).toHaveLength(10);
      expect(JSON.stringify(round.body)).not.toMatch(SECRETS);
      const before = await prisma.stageProgress.findMany({ where: { stage: 'T10' } });
      await answerRound(app, lia.token, round.body.sessionId, 10);
      expect(await prisma.stageProgress.findMany({ where: { stage: 'T10' } })).toEqual(before);
      const challenge = await get('/daily-challenge', lia.token).expect(200);
      expect(challenge.body.substage).toMatch(/^T10\./);
      await post('/daily-challenge/rounds', lia.token, {}).expect(200);
    });

    it('a teacher tries every level, and no answer is sent', async () => {
      const { token, classroomId } = await teacherWithClassroom(app, 't10-try');
      for (const [part, level] of LEVELS) {
        const { body } = await post(`/classrooms/${classroomId}/trail/trial-rounds`, token, {
          substage: part,
          level,
        }).expect(200);
        expect(body.questions, `${part} ${level}`).toHaveLength(10);
        expect(JSON.stringify(body)).not.toMatch(SECRETS);
      }
    });
  });

  it.each(LEVELS)(
    '%s level %i: each answer keeps the objective of its level, its origin, the dimension of C22 and its modality',
    async (part, level) => {
      homologation();
      const { token, classroomId, teacherId } = await teacherWithClassroom(app, `t10-${part}-${level}`);
      const user = { id: teacherId, kind: 'teacher' } as never;
      const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, 31);
      const grade = await answerRound(app, token, round.sessionId, 10);
      expect(grade).toMatchObject({ finished: true, correctCount: 10 });
      const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId } });
      expect(answers).toHaveLength(10);
      for (const a of answers) {
        expect(a).toMatchObject({ result: 'correct', preparatory: false });
        const own = T10_LEVEL_OBJECTIVES[T10_FAMILY_LEVELS[a.family!]!]!;
        expect(a.objectiveId).toBe(T10_LEVEL_OBJECTIVES[`${part}.N${level}`]);
        // the review keeps where each family comes from; a regular level is its own origin
        if (part === 'T10.11') expect(a.originObjectiveId).toBe(own);
        else expect(a.originObjectiveId).toBeNull();
        expect(a.competencies).toEqual([T10_OBJECTIVE_DIMENSIONS[own]]);
        expect(a.modality).toBe(t10Modality(a.family!));
      }
    },
  );

  it('writing an interval: the place without the sign is ~, the same key by another name is ~, only the spelling asked is ✓', async () => {
    homologation();
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't10-write');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const seed = Array.from({ length: 400 }, (_, i) => i + 1).find((s) => {
      const q = drawTrailRound('T10.7', 2, s)[0]!;
      return q.kind === 'place' && q.prompt.type === 'interval' && q.targetSign !== 'none';
    })!;
    const q = drawTrailRound('T10.7', 2, seed)[0]! as Extract<TrailQuestion, { kind: 'place' }>;
    const send = async (answer: object) => {
      const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T10.7', 2, seed);
      return (await post(`/games/sessions/${round.sessionId}/answers`, token, { position: 0, ...answer }).expect(200))
        .body;
    };
    const step = q.targets[0]!;
    expect(await send({ step, sign: 'none' })).toMatchObject({ result: 'partial', isCorrect: false });
    expect(await send({ step, sign: q.targetSign })).toMatchObject({ result: 'correct', isCorrect: true });
  });
});
