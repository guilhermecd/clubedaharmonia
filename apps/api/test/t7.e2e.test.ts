import {
  T5,
  T6,
  T7,
  TRAIL,
  T7_OBJECTIVE_COMPETENCIES,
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

/** The 23 levels of T7 and their objectives (sheet `CONFIGURACAO.yaml`). */
const LEVELS = T7.substages.flatMap((s) =>
  Array.from({ length: s.levels }, (_, i) => [s.id, i + 1, levelSpec(s.id, i + 1)!.objective] as const),
);
/** Families heard (D1, D2, L1–L9) and built (P4, Q1, Q2, Q4, Q5) in the sheet; the others are by eye. */
const AUDITORY = ['D1', 'D2', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9'];
const CONSTRUCTIVE = ['P4', 'Q1', 'Q2', 'Q4', 'Q5'];

describe('stage T7 (built: open in homologação, closed in production)', () => {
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

  /** A class whose student has finished every part of T1 to T6 (as if played). */
  async function classAtT7(prefix: string) {
    const teacher = await teacherWithClassroom(app, prefix);
    const student = await joinAsStudent(app, teacher.inviteCode, 'Lia');
    const done = [...TRAIL.slice(0, 4), T5, T6].flatMap((stage) =>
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

  it('in production no route opens T7: trail, release, trial, practice', async () => {
    const { teacher, student } = await classAtT7('t7-prod');
    const { token, classroomId } = teacher;
    expect((await get('/trail/availability', student.token).expect(200)).body).toEqual({
      stages: ['T1', 'T2', 'T3', 'T4'],
    });
    const map = await get('/trail', student.token).expect(200);
    expect(map.body.stages[6]).toMatchObject({ stage: 'T7', state: 'comingSoon' });
    expect(JSON.stringify(map.body)).not.toContain('T7.1');
    await post(`/classrooms/${classroomId}/trail/trial-rounds`, token, { substage: 'T7.1', level: 1 }).expect(404);
    await release(token, classroomId, ['T7.1']).expect(404);
    await post('/trail/rounds', student.token, { substage: 'T7.1', cardSeen: true }).expect(404);
    await post('/practice/rounds', student.token, { stage: 'T7', game: 'find' }).expect(409);
    expect(await prisma.stageProgress.count({ where: { stage: 'T7' } })).toBe(0);
  });

  describe('in homologação (every stage built), T7 works like the others', () => {
    beforeEach(() => homologation());

    it('who finishes T6 gets T7.1; 2 good rounds finish it and open T7.2, with its stamp; the mistakes go to Revisão', async () => {
      const { student } = await classAtT7('t7-play');
      expect((await get('/trail/availability', student.token).expect(200)).body.stages).toContain('T7');
      const stage = await get('/trail/stages/T7', student.token).expect(200);
      expect(stage.body.substages.map((s: { state: string }) => s.state)).toEqual([
        'open',
        ...Array.from({ length: 10 }, () => 'locked'),
      ]);
      const round = await post('/trail/rounds', student.token, { substage: 'T7.1', cardSeen: true }).expect(200);
      expect(round.body).toMatchObject({ stage: 'T7', substage: 'T7.1', level: 1 });
      expect(JSON.stringify(round.body)).not.toMatch(/correctIndex|"answer"|"matches"|"targets"|seed/);
      expect((await answerRound(app, student.token, round.body.sessionId, 7)).trail).toMatchObject({
        outcome: 'repeat',
      });
      const second = await post('/trail/rounds', student.token, { substage: 'T7.1', cardSeen: true }).expect(200);
      expect((await answerRound(app, student.token, second.body.sessionId, 8)).trail).toMatchObject({
        outcome: 'goodRound',
        goodRounds: 1,
      });
      const third = await post('/trail/rounds', student.token, { substage: 'T7.1', cardSeen: true }).expect(200);
      const done = await answerRound(app, student.token, third.body.sessionId, 10);
      expect(done.trail).toMatchObject({ outcome: 'substageDone', nextSubstage: 'T7.2' });
      const stamps = await get('/trail/stamps', student.token).expect(200);
      expect(JSON.stringify(stamps.body).match(/T7\.1/g)).toHaveLength(1);
      const review = await get('/review', student.token).expect(200);
      expect(JSON.stringify(review.body)).toContain('T7.1');
      await post('/review/rounds', student.token, {}).expect(200);
    });

    it('an interrupted Caminho das notas comes back the same, from where it stopped, recorded once', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't7-resume');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await release(token, classroomId, ['T7.10']).expect(200);
      const opened = await post('/trail/rounds', lia.token, { substage: 'T7.10', cardSeen: true }).expect(200);
      const paths = opened.body.questions.filter(
        (q: { kind: string; prompt?: { type: string } }) => q.kind === 'find' && q.prompt?.type === 'path',
      );
      expect(paths.length).toBeGreaterThan(0);
      await answerRound(app, lia.token, opened.body.sessionId, 3, 4);
      const { body } = await get('/games/sessions/resumable?flow=trail&substage=T7.10', lia.token).expect(200);
      expect(body.round).toMatchObject({ sessionId: opened.body.sessionId, status: 'open' });
      expect(body.round.questions.map((q: { question: unknown }) => q.question)).toEqual(opened.body.questions);
      expect(JSON.stringify(body.round.questions)).not.toMatch(/correctIndex|"answer"|"targets"|"seed"/);
      expect(body.round.answers.map((a: { position: number }) => a.position)).toEqual([0, 1, 2, 3]);
      // an answer sent again is the same answer, never a second one
      const again = await post(`/games/sessions/${opened.body.sessionId}/answers`, lia.token, {
        position: 3,
        ...body.round.answers[3].answer,
      });
      expect([200, 409]).toContain(again.status);
      expect(await prisma.gameSession.count({ where: { studentId: lia.studentId } })).toBe(1);
      expect(await prisma.answer.count({ where: { gameSessionsId: opened.body.sessionId } })).toBe(4);
    });

    it('the teacher releases T7, opens a part for a student, gives a task and sees the report', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't7-teach');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      const teo = await joinAsStudent(app, inviteCode, 'Teo');
      await release(token, classroomId, ['T7.1', 'T7.5']).expect(200, { substages: ['T7.1', 'T7.5'] });
      await post('/trail/rounds', lia.token, { substage: 'T7.5', cardSeen: true }).expect(200);
      await post(`/classrooms/${classroomId}/trail/unlock`, token, {
        substage: 'T7.9',
        studentIds: [teo.studentId],
      }).expect(200, { opened: 1 });
      const heard = await post('/trail/rounds', teo.token, { substage: 'T7.9', cardSeen: true }).expect(200);
      await answerRound(app, teo.token, heard.body.sessionId, 6);
      const draft = await get(`/classrooms/${classroomId}/assignments/draft?stage=T7`, token).expect(200);
      expect(draft.body.parts).toHaveLength(11);
      await post(`/classrooms/${classroomId}/assignments`, token, {
        stage: 'T7',
        substages: ['T7.6', 'T7.7'],
        dueDate: '2099-01-01',
        openStage: true,
      }).expect(201);
      expect(JSON.stringify((await get('/trail', lia.token).expect(200)).body)).toContain('T7.6');
      const trail = await get(`/classrooms/${classroomId}/trail`, token).expect(200);
      expect(trail.body.stages[6].parts).toHaveLength(11);
      const report = await get(`/classrooms/${classroomId}/students/${teo.studentId}/report`, token).expect(200);
      expect(JSON.stringify(report.body)).toContain('T7');
    });

    it('Treino livre (the stage and one part) and the Desafio do dia reach T7, and never move the trail', async () => {
      onADayOfTheLatestStage();
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't7-modes');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await release(token, classroomId, ['T7.2', 'T7.10']).expect(200);
      await post('/trail/rounds', lia.token, { substage: 'T7.2', cardSeen: true }).expect(200);
      const practice = await get('/practice', lia.token).expect(200);
      const t7 = practice.body.stages[6];
      expect(t7).toMatchObject({ stage: 'T7', open: true });
      for (const game of ['find', 'lightning', 'sequence']) {
        expect(
          t7.games.find((g: { game: string }) => g.game === game),
          game,
        ).toMatchObject({ available: true });
      }
      const round = await post('/practice/rounds', lia.token, { stage: 'T7', game: 'find' }).expect(200);
      expect(round.body.questions).toHaveLength(10);
      const before = await prisma.stageProgress.findMany({ where: { stage: 'T7' } });
      await answerRound(app, lia.token, round.body.sessionId, 10);
      expect(await prisma.stageProgress.findMany({ where: { stage: 'T7' } })).toEqual(before);
      const challenge = await get('/daily-challenge', lia.token).expect(200);
      expect(challenge.body.substage).toMatch(/^T7\./);
      await post('/daily-challenge/rounds', lia.token, {}).expect(200);
    });

    it('a teacher tries every level, and no answer is sent', async () => {
      const { token, classroomId } = await teacherWithClassroom(app, 't7-try');
      for (const [part, level] of LEVELS) {
        const { body } = await post(`/classrooms/${classroomId}/trail/trial-rounds`, token, {
          substage: part,
          level,
        }).expect(200);
        expect(body.questions, `${part} ${level}`).toHaveLength(10);
        expect(JSON.stringify(body)).not.toMatch(/correctIndex|"answer"|"matches"|"targets"|seed/);
      }
    });
  });

  it.each(LEVELS)(
    '%s level %i: each answer keeps %s, its family, one listed competency and its modality',
    async (part, level, objective) => {
      homologation();
      const { token, classroomId, teacherId } = await teacherWithClassroom(app, `t7-${part}-${level}`);
      const user = { id: teacherId, kind: 'teacher' } as never;
      const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, 29);
      const grade = await answerRound(app, token, round.sessionId, 10);
      expect(grade).toMatchObject({ finished: true, correctCount: 10 });
      const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId } });
      expect(answers).toHaveLength(10);
      for (const a of answers) {
        expect(a).toMatchObject({ objectiveId: objective, result: 'correct', preparatory: false });
        const listed = a.originObjectiveId
          ? T7_OBJECTIVE_COMPETENCIES[a.originObjectiveId]!
          : levelSpec(part, level)!.objectiveCompetencies;
        if (part === 'T7.11') expect(a.originObjectiveId).not.toBeNull();
        else expect(a.originObjectiveId).toBeNull();
        // the central competency only (a conservative reading of the sheet, as F5 of T6)
        expect(a.competencies).toHaveLength(1);
        // C17 alone stands under its dimensions (T5 and T6 of T7.2.N2, pending T7-I01)
        const c = a.competencies[0]!;
        expect(
          listed.some((l) => l === c || l === c.split('.')[0] || l.startsWith(`${c}.`)),
          c,
        ).toBe(true);
        expect(a.modality).toBe(
          AUDITORY.includes(a.family!) ? 'auditory' : CONSTRUCTIVE.includes(a.family!) ? 'constructive' : 'visual',
        );
        const q = a.question as unknown as TrailQuestion;
        if (q.kind === 'pathSequence') expect(a.components).toEqual({ right: q.steps.length, total: q.steps.length });
        if (q.kind === 'notePairs') expect(a.components).toEqual({ right: 3, total: 3 });
        if (q.kind === 'find' && q.prompt.type === 'path')
          expect(a.components).toEqual({ right: q.prompt.steps.length, total: q.prompt.steps.length });
        if (q.kind === 'place' && q.signs) expect(a.components).toEqual({ place: true, sign: true });
      }
    },
  );

  it('Escreva o Lá♭ (P4): the place and the sign; another sign or the same sound under another name is ~, never ✓', async () => {
    homologation();
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't7-write');
    const seed = Array.from({ length: 400 }, (_, i) => i + 1).find((s) => {
      const q = drawTrailRound('T7.5', 3, s)[0]!;
      return q.kind === 'place' && q.prompt.type === 'spelled' && q.prompt.sign !== 'natural';
    })!;
    const q = drawTrailRound('T7.5', 3, seed)[0]! as Extract<TrailQuestion, { kind: 'place' }>;
    if (q.prompt.type !== 'spelled') throw new Error('P4');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T7.5', 3, seed);
    const step = q.targets[0]!;
    // a sign is part of the answer: the place alone is refused
    await post(`/games/sessions/${round.sessionId}/answers`, token, { position: 0, step }).expect(400);
    const other = q.prompt.sign === 'sharp' ? 'flat' : 'sharp';
    const near = await post(`/games/sessions/${round.sessionId}/answers`, token, {
      position: 0,
      step,
      sign: other,
    }).expect(200);
    expect(near.body).toMatchObject({ result: 'partial', isCorrect: false, correctSign: q.prompt.sign });
    expect(near.body.correctSteps).toEqual([step]);
  });
});
