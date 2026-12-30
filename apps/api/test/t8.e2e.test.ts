import {
  T5,
  T6,
  T7,
  T8,
  STAGES,
  T8_MODALITIES,
  T8_OBJECTIVE_COMPETENCIES,
  type TrailQuestion,
  drawTrailRound,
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

/** The 22 levels of T8 and their objectives (sheet `CONFIGURACAO.yaml`). */
const LEVELS = T8.substages.flatMap((s) =>
  Array.from({ length: s.levels }, (_, i) => [s.id, i + 1, levelSpec(s.id, i + 1)!.objective] as const),
);
const SECRETS = /correctIndex|"answer"|"matches"|"targets"|"targetSign"|seed/;

describe('stage T8 (built: open in homologação, closed in production)', () => {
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

  /** A class whose student has finished every part of T1 to T7 (as if played). */
  async function classAtT8(prefix: string) {
    const teacher = await teacherWithClassroom(app, prefix);
    const student = await joinAsStudent(app, teacher.inviteCode, 'Lia');
    const done = [...STAGES.slice(0, 4), T5, T6, T7].flatMap((stage) =>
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

  it('in production no route opens T8: trail, release, trial, practice', async () => {
    const { teacher, student } = await classAtT8('t8-prod');
    const { token, classroomId } = teacher;
    expect((await get('/trail/availability', student.token).expect(200)).body).toEqual({
      stages: ['T1', 'T2', 'T3', 'T4'],
    });
    const map = await get('/trail', student.token).expect(200);
    expect(map.body.stages[7]).toMatchObject({ stage: 'T8', state: 'comingSoon' });
    expect(JSON.stringify(map.body)).not.toContain('T8.1');
    await post(`/classrooms/${classroomId}/trail/trial-rounds`, token, { substage: 'T8.1', level: 1 }).expect(404);
    await release(token, classroomId, ['T8.1']).expect(404);
    await post('/trail/rounds', student.token, { substage: 'T8.1', cardSeen: true }).expect(404);
    await post('/practice/rounds', student.token, { stage: 'T8', game: 'lightning' }).expect(409);
    expect(await prisma.stageProgress.count({ where: { stage: 'T8' } })).toBe(0);
  });

  describe('in homologação (every stage built), T8 works like the others', () => {
    beforeEach(() => homologation());

    it('who finishes T7 gets T8.1; 2 good rounds of its last level finish it and open T8.2, with its sticker', async () => {
      const { student } = await classAtT8('t8-play');
      expect((await get('/trail/availability', student.token).expect(200)).body.stages).toContain('T8');
      const stage = await get('/trail/stages/T8', student.token).expect(200);
      expect(stage.body.substages.map((s: { state: string }) => s.state)).toEqual([
        'open',
        ...Array.from({ length: 9 }, () => 'locked'),
      ]);
      const play = async (right: number) => {
        const round = await post('/trail/rounds', student.token, { substage: 'T8.1', cardSeen: true }).expect(200);
        expect(round.body).toMatchObject({ stage: 'T8', substage: 'T8.1' });
        expect(JSON.stringify(round.body)).not.toMatch(SECRETS);
        return (await answerRound(app, student.token, round.body.sessionId, right)).trail;
      };
      // level 1: below 8 stays, 8 passes; level 2 (the last of the part): two good rounds
      expect(await play(7)).toMatchObject({ outcome: 'repeat' });
      expect(await play(8)).toMatchObject({ outcome: 'levelUp' });
      expect(await play(9)).toMatchObject({ outcome: 'goodRound', goodRounds: 1 });
      expect(await play(10)).toMatchObject({ outcome: 'substageDone', nextSubstage: 'T8.2' });
      const stamps = await get('/trail/stamps', student.token).expect(200);
      expect(JSON.stringify(stamps.body).match(/T8\.1/g)).toHaveLength(1);
      const review = await get('/review', student.token).expect(200);
      expect(JSON.stringify(review.body)).toContain('T8.1');
      await post('/review/rounds', student.token, {}).expect(200);
    });

    it('an interrupted round with a scale to build comes back the same, from where it stopped, recorded once', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't8-resume');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await release(token, classroomId, ['T8.4']).expect(200);
      const opened = await post('/trail/rounds', lia.token, { substage: 'T8.4', cardSeen: true }).expect(200);
      const kinds = opened.body.questions.map((q: { kind: string; prompt?: { type: string } }) =>
        q.kind === 'find' ? q.prompt?.type : q.kind,
      );
      expect(kinds).toContain('scaleSequence');
      expect(kinds).toContain('scalePath');
      await answerRound(app, lia.token, opened.body.sessionId, 3, 5);
      const { body } = await get('/games/sessions/resumable?flow=trail&substage=T8.4', lia.token).expect(200);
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

    it('the teacher releases T8, opens a part for a student, gives a task and sees the report', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't8-teach');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      const teo = await joinAsStudent(app, inviteCode, 'Teo');
      await release(token, classroomId, ['T8.1', 'T8.7']).expect(200, { substages: ['T8.1', 'T8.7'] });
      await post('/trail/rounds', lia.token, { substage: 'T8.7', cardSeen: true }).expect(200);
      await post(`/classrooms/${classroomId}/trail/unlock`, token, {
        substage: 'T8.8',
        studentIds: [teo.studentId],
      }).expect(200, { opened: 1 });
      const heard = await post('/trail/rounds', teo.token, { substage: 'T8.8', cardSeen: true }).expect(200);
      await answerRound(app, teo.token, heard.body.sessionId, 6);
      const draft = await get(`/classrooms/${classroomId}/assignments/draft?stage=T8`, token).expect(200);
      expect(draft.body.parts).toHaveLength(10);
      await post(`/classrooms/${classroomId}/assignments`, token, {
        stage: 'T8',
        substages: ['T8.2', 'T8.3'],
        dueDate: '2099-01-01',
        openStage: true,
      }).expect(201);
      expect(JSON.stringify((await get('/trail', lia.token).expect(200)).body)).toContain('T8.2');
      const trail = await get(`/classrooms/${classroomId}/trail`, token).expect(200);
      expect(trail.body.stages[7].parts).toHaveLength(10);
      const report = await get(`/classrooms/${classroomId}/students/${teo.studentId}/report`, token).expect(200);
      expect(JSON.stringify(report.body)).toContain('T8');
    });

    it('Treino livre and the Desafio do dia reach T8, and never move the trail', async () => {
      onADayOfTheLatestStage();
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't8-modes');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await release(token, classroomId, ['T8.2', 'T8.8']).expect(200);
      await post('/trail/rounds', lia.token, { substage: 'T8.2', cardSeen: true }).expect(200);
      const practice = await get('/practice', lia.token).expect(200);
      const t8 = practice.body.stages[7];
      expect(t8).toMatchObject({ stage: 'T8', open: true });
      for (const game of ['find', 'lightning', 'listen']) {
        expect(
          t8.games.find((g: { game: string }) => g.game === game),
          game,
        ).toMatchObject({ available: true });
      }
      // T8.2 builds the formula only from its level 2: not yet for who is on level 1
      expect(t8.games.find((g: { game: string }) => g.game === 'sequence')).toMatchObject({
        available: false,
        blocked: 'notOpenYet',
      });
      await post('/practice/rounds', lia.token, { stage: 'T8', game: 'sequence' }).expect(409);
      const round = await post('/practice/rounds', lia.token, { stage: 'T8', game: 'find' }).expect(200);
      expect(round.body.questions).toHaveLength(10);
      const before = await prisma.stageProgress.findMany({ where: { stage: 'T8' } });
      await answerRound(app, lia.token, round.body.sessionId, 10);
      expect(await prisma.stageProgress.findMany({ where: { stage: 'T8' } })).toEqual(before);
      const challenge = await get('/daily-challenge', lia.token).expect(200);
      expect(challenge.body.substage).toMatch(/^T8\./);
      await post('/daily-challenge/rounds', lia.token, {}).expect(200);
    });

    it('a teacher tries every level, and no answer is sent', async () => {
      const { token, classroomId } = await teacherWithClassroom(app, 't8-try');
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
    '%s level %i: each answer keeps %s, its family, the dimension of C20 of its origin and its modality',
    async (part, level, objective) => {
      homologation();
      const { token, classroomId, teacherId } = await teacherWithClassroom(app, `t8-${part}-${level}`);
      const user = { id: teacherId, kind: 'teacher' } as never;
      const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, 31);
      const grade = await answerRound(app, token, round.sessionId, 10);
      expect(grade).toMatchObject({ finished: true, correctCount: 10 });
      const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId } });
      expect(answers).toHaveLength(10);
      for (const a of answers) {
        expect(a).toMatchObject({ objectiveId: objective, result: 'correct', preparatory: false });
        if (part === 'T8.10') expect(a.originObjectiveId).toMatch(/^T8\.\d\.N\d$/);
        else expect(a.originObjectiveId).toBeNull();
        expect(a.competencies).toEqual(T8_OBJECTIVE_COMPETENCIES[a.originObjectiveId ?? objective]);
        expect(a.modality).toBe(T8_MODALITIES[a.family!]);
        const q = a.question as unknown as TrailQuestion;
        if (q.kind === 'scaleSequence') {
          const places = q.slots.filter((s) => s === null).length;
          expect(a.components).toEqual({ right: places, total: places });
        }
        if (q.kind === 'find' && (q.prompt.type === 'path' || q.prompt.type === 'scalePath'))
          expect(a.components).toEqual({ right: q.taps, total: q.taps });
        if (q.kind === 'place' && q.signs) expect(a.components).toEqual({ place: true, sign: true });
      }
    },
  );

  it('Escreva o grau (EM40): the place and the sign; the place with another sign is ~, never ✓', async () => {
    homologation();
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't8-write');
    const seed = Array.from({ length: 400 }, (_, i) => i + 1).find((s) => {
      const q = drawTrailRound('T8.7', 2, s)[0]!;
      return q.kind === 'place' && q.targetSign !== undefined && q.targetSign !== 'none';
    })!;
    const q = drawTrailRound('T8.7', 2, seed)[0]! as Extract<TrailQuestion, { kind: 'place' }>;
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T8.7', 2, seed);
    const step = q.targets[0]!;
    await post(`/games/sessions/${round.sessionId}/answers`, token, { position: 0, step }).expect(400);
    const near = await post(`/games/sessions/${round.sessionId}/answers`, token, {
      position: 0,
      step,
      sign: 'none',
    }).expect(200);
    expect(near.body).toMatchObject({ result: 'partial', isCorrect: false, correctSign: q.targetSign });
  });
});
