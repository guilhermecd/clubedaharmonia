import {
  T5,
  T6,
  T7,
  T8,
  T9,
  STAGES,
  T9_FAMILY_OBJECTIVES,
  T9_MODALITIES,
  T9_OBJECTIVE_DIMENSIONS,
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

/** The 22 levels of T9 (sheet `CONFIGURACAO.yaml`). */
const LEVELS = T9.substages.flatMap((s) =>
  Array.from({ length: s.levels }, (_, i) => [s.id, i + 1, levelSpec(s.id, i + 1)!.objective] as const),
);
const SECRETS = /correctIndex|correctSet|"answer"|"matches"|"targets"|"targetSign"|seed/;

describe('stage T9 (built: open in homologação, closed in production)', () => {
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

  /** A class whose student has finished every part of T1 to T8 (as if played). */
  async function classAtT9(prefix: string) {
    const teacher = await teacherWithClassroom(app, prefix);
    const student = await joinAsStudent(app, teacher.inviteCode, 'Lia');
    const done = [...STAGES.slice(0, 4), T5, T6, T7, T8].flatMap((stage) =>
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

  it('in production no route opens T9: trail, release, trial, practice', async () => {
    const { teacher, student } = await classAtT9('t9-prod');
    const { token, classroomId } = teacher;
    expect((await get('/trail/availability', student.token).expect(200)).body).toEqual({
      stages: ['T1', 'T2', 'T3', 'T4'],
    });
    const map = await get('/trail', student.token).expect(200);
    expect(map.body.stages[8]).toMatchObject({ stage: 'T9', state: 'comingSoon' });
    expect(JSON.stringify(map.body)).not.toContain('T9.1');
    await post(`/classrooms/${classroomId}/trail/trial-rounds`, token, { substage: 'T9.1', level: 1 }).expect(404);
    await release(token, classroomId, ['T9.1']).expect(404);
    await post('/trail/rounds', student.token, { substage: 'T9.1', cardSeen: true }).expect(404);
    await post('/practice/rounds', student.token, { stage: 'T9', game: 'lightning' }).expect(409);
    expect(await prisma.stageProgress.count({ where: { stage: 'T9' } })).toBe(0);
  });

  describe('in homologação (every stage built), T9 works like the others', () => {
    beforeEach(() => homologation());

    it('who finishes T8 gets T9.1; 2 good rounds of its last level finish it and open T9.2, with its sticker', async () => {
      const { student } = await classAtT9('t9-play');
      expect((await get('/trail/availability', student.token).expect(200)).body.stages).toContain('T9');
      const stage = await get('/trail/stages/T9', student.token).expect(200);
      expect(stage.body.substages.map((s: { state: string }) => s.state)).toEqual([
        'open',
        ...Array.from({ length: 8 }, () => 'locked'),
      ]);
      const play = async (right: number) => {
        const round = await post('/trail/rounds', student.token, { substage: 'T9.1', cardSeen: true }).expect(200);
        expect(round.body).toMatchObject({ stage: 'T9', substage: 'T9.1' });
        expect(JSON.stringify(round.body)).not.toMatch(SECRETS);
        return (await answerRound(app, student.token, round.body.sessionId, right)).trail;
      };
      expect(await play(7)).toMatchObject({ outcome: 'repeat' });
      expect(await play(8)).toMatchObject({ outcome: 'levelUp' });
      expect(await play(9)).toMatchObject({ outcome: 'goodRound', goodRounds: 1 });
      expect(await play(10)).toMatchObject({ outcome: 'substageDone', nextSubstage: 'T9.2' });
      const stamps = await get('/trail/stamps', student.token).expect(200);
      expect(JSON.stringify(stamps.body).match(/T9\.1/g)).toHaveLength(1);
      const review = await get('/review', student.token).expect(200);
      expect(JSON.stringify(review.body)).toContain('T9.1');
      await post('/review/rounds', student.token, {}).expect(200);
    });

    it('an interrupted round of key signatures to write comes back the same, from where it stopped, recorded once', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't9-resume');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await release(token, classroomId, ['T9.5']).expect(200);
      const opened = await post('/trail/rounds', lia.token, { substage: 'T9.5', cardSeen: true }).expect(200);
      expect(opened.body.questions.every((q: { kind: string }) => q.kind === 'keySignature')).toBe(true);
      await answerRound(app, lia.token, opened.body.sessionId, 3, 5);
      const { body } = await get('/games/sessions/resumable?flow=trail&substage=T9.5', lia.token).expect(200);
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

    it('the teacher releases T9, opens a part for a student, gives a task and sees the report', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't9-teach');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      const teo = await joinAsStudent(app, inviteCode, 'Teo');
      await release(token, classroomId, ['T9.1', 'T9.7']).expect(200, { substages: ['T9.1', 'T9.7'] });
      await post('/trail/rounds', lia.token, { substage: 'T9.7', cardSeen: true }).expect(200);
      await post(`/classrooms/${classroomId}/trail/unlock`, token, {
        substage: 'T9.8',
        studentIds: [teo.studentId],
      }).expect(200, { opened: 1 });
      const heard = await post('/trail/rounds', teo.token, { substage: 'T9.8', cardSeen: true }).expect(200);
      await answerRound(app, teo.token, heard.body.sessionId, 6);
      const draft = await get(`/classrooms/${classroomId}/assignments/draft?stage=T9`, token).expect(200);
      expect(draft.body.parts).toHaveLength(9);
      await post(`/classrooms/${classroomId}/assignments`, token, {
        stage: 'T9',
        substages: ['T9.2', 'T9.3'],
        dueDate: '2099-01-01',
        openStage: true,
      }).expect(201);
      expect(JSON.stringify((await get('/trail', lia.token).expect(200)).body)).toContain('T9.2');
      const trail = await get(`/classrooms/${classroomId}/trail`, token).expect(200);
      expect(trail.body.stages[8].parts).toHaveLength(9);
      const report = await get(`/classrooms/${classroomId}/students/${teo.studentId}/report`, token).expect(200);
      expect(JSON.stringify(report.body)).toContain('T9');
    });

    it('Treino livre and the Desafio do dia reach T9, and never move the trail', async () => {
      onADayOfTheLatestStage();
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't9-modes');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await release(token, classroomId, ['T9.1', 'T9.8']).expect(200);
      await post('/trail/rounds', lia.token, { substage: 'T9.1', cardSeen: true }).expect(200);
      const practice = await get('/practice', lia.token).expect(200);
      const t9 = practice.body.stages[8];
      expect(t9).toMatchObject({ stage: 'T9', open: true });
      for (const game of ['lightning', 'listen']) {
        expect(
          t9.games.find((g: { game: string }) => g.game === game),
          game,
        ).toMatchObject({ available: true });
      }
      const round = await post('/practice/rounds', lia.token, { stage: 'T9', game: 'lightning' }).expect(200);
      expect(round.body.questions).toHaveLength(10);
      expect(JSON.stringify(round.body)).not.toMatch(SECRETS);
      const before = await prisma.stageProgress.findMany({ where: { stage: 'T9' } });
      await answerRound(app, lia.token, round.body.sessionId, 10);
      expect(await prisma.stageProgress.findMany({ where: { stage: 'T9' } })).toEqual(before);
      const challenge = await get('/daily-challenge', lia.token).expect(200);
      expect(challenge.body.substage).toMatch(/^T9\./);
      await post('/daily-challenge/rounds', lia.token, {}).expect(200);
    });

    it('a teacher tries every level, and no answer is sent', async () => {
      const { token, classroomId } = await teacherWithClassroom(app, 't9-try');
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
    '%s level %i: each answer keeps the objective of its family, its origin, the dimension of C21 and its modality',
    async (part, level) => {
      homologation();
      const { token, classroomId, teacherId } = await teacherWithClassroom(app, `t9-${part}-${level}`);
      const user = { id: teacherId, kind: 'teacher' } as never;
      const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, 31);
      const grade = await answerRound(app, token, round.sessionId, 10);
      expect(grade).toMatchObject({ finished: true, correctCount: 10 });
      const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId } });
      expect(answers).toHaveLength(10);
      for (const a of answers) {
        expect(a).toMatchObject({ result: 'correct', preparatory: false });
        const own = T9_FAMILY_OBJECTIVES[a.family!]!;
        if (part === 'T9.9') {
          expect(a.objectiveId).toMatch(/^T9-O2[45]$/);
          expect(a.originObjectiveId).toMatch(/^T9-O(0\d|1\d|2[0-3])$/);
        } else if (a.originObjectiveId) {
          // CC01: the recovery keeps its objective (O02, O03)
          expect(['T9.2', 'T9.3']).toContain(part);
          expect(a.objectiveId).toBe(a.originObjectiveId);
        } else if (a.family === 'AC53') {
          expect(['T9-O18', 'T9-O19']).toContain(a.objectiveId);
        } else {
          expect(a.objectiveId).toBe(own);
        }
        expect(a.competencies).toEqual([T9_OBJECTIVE_DIMENSIONS[a.originObjectiveId ?? a.objectiveId!]]);
        expect(a.modality).toBe(T9_MODALITIES[a.family!]);
      }
    },
  );

  it('writing a key signature: the signs after the given one; an empty one confirmed; extras are ✗', async () => {
    homologation();
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't9-write');
    const seed = Array.from({ length: 400 }, (_, i) => i + 1).find((s) => {
      const q = drawTrailRound('T9.5', 1, s)[0]!;
      return q.kind === 'keySignature' && q.answer.length === 2 && !q.given;
    })!;
    const q = drawTrailRound('T9.5', 1, seed)[0]! as Extract<TrailQuestion, { kind: 'keySignature' }>;
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T9.5', 1, seed);
    const shown = (
      await post(`/games/sessions/${round.sessionId}/answers`, token, {
        position: 0,
        keySigns: [{ sign: 'sharp', step: 20 }],
      })
    ).status;
    expect(shown).toBe(400);
    const inverted = await post(`/games/sessions/${round.sessionId}/answers`, token, {
      position: 0,
      keySigns: [...q.answer].reverse(),
    }).expect(200);
    expect(inverted.body).toMatchObject({ result: 'partial', isCorrect: false, correctSigns: q.answer });
  });
});
