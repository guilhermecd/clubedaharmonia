import {
  T5,
  T6,
  STAGES,
  T6_OBJECTIVE_COMPETENCIES,
  type TrailQuestion,
  drawTrailRound,
  fillSolutions,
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

/** The 20 levels of T6 and their objectives (sheet `CONFIGURACAO.yaml`). */
const LEVELS = T6.substages.flatMap((s) =>
  Array.from({ length: s.levels }, (_, i) => [s.id, i + 1, levelSpec(s.id, i + 1)!.objective] as const),
);
/** Families heard (A) and built (V+P) in the sheet; the others are by eye. */
const AUDITORY = ['A1', 'A2', 'A4', 'A5', 'L2', 'L5', 'P4', 'O1', 'O2', 'O3', 'O4', 'O5', 'O6'];
const CONSTRUCTIVE = ['M1', 'P5', 'E4'];

describe('stage T6 (built: open in homologação, closed in production)', () => {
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
  const as = (token: string) => ({ type: 'bearer' as const, token });
  const get = (path: string, token: string) => api(app).get(path).auth(as(token).token, as(token));
  const post = (path: string, token: string, body: object) =>
    api(app).post(path).auth(as(token).token, as(token)).send(body);
  const tryPart = (token: string, classroomId: string, substage: string, level = 1) =>
    post(`/classrooms/${classroomId}/trail/trial-rounds`, token, { substage, level });

  /** A class whose student has finished every part of T1 to T5 (as if played). */
  async function classAtT6(prefix: string) {
    const teacher = await teacherWithClassroom(app, prefix);
    const student = await joinAsStudent(app, teacher.inviteCode, 'Lia');
    const done = [...STAGES.slice(0, 4), T5].flatMap((stage) =>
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

  it('in production no route opens T6: trail, release, trial, practice', async () => {
    const { teacher, student } = await classAtT6('t6-prod');
    const { token, classroomId } = teacher;
    expect((await get('/trail/availability', student.token).expect(200)).body).toEqual({
      stages: ['T1', 'T2', 'T3', 'T4'],
    });
    const map = await get('/trail', student.token).expect(200);
    expect(map.body.stages[5]).toMatchObject({ stage: 'T6', state: 'comingSoon' });
    expect(JSON.stringify(map.body)).not.toContain('T6.1');
    await tryPart(token, classroomId, 'T6.1').expect(404);
    await api(app)
      .put(`/classrooms/${classroomId}/trail/released`)
      .auth(token, { type: 'bearer' })
      .send({ substages: ['T6.1'], released: true })
      .expect(404);
    await post('/trail/rounds', student.token, { substage: 'T6.1', cardSeen: true }).expect(404);
    await post('/practice/rounds', student.token, { stage: 'T6', game: 'lightning' }).expect(409);
    expect(await prisma.stageProgress.count({ where: { stage: 'T6' } })).toBe(0);
  });

  describe('in homologação (every stage built), T6 works like the others', () => {
    beforeEach(() => homologation());

    it('who finishes T5 gets T6.1; 2 good rounds finish it and open T6.2; the mistakes go to Revisão', async () => {
      const { student } = await classAtT6('t6-play');
      const open = await get('/trail/availability', student.token).expect(200);
      expect(open.body.stages).toContain('T6');
      const stage = await get('/trail/stages/T6', student.token).expect(200);
      expect(stage.body.substages.map((s: { state: string }) => s.state)).toEqual([
        'open',
        ...Array.from({ length: 8 }, () => 'locked'),
      ]);
      const round = await post('/trail/rounds', student.token, { substage: 'T6.1', cardSeen: true }).expect(200);
      expect(round.body).toMatchObject({ stage: 'T6', substage: 'T6.1', level: 1 });
      expect(JSON.stringify(round.body)).not.toMatch(/correctIndex|"answer"|seed/);
      const first = await answerRound(app, student.token, round.body.sessionId, 7);
      expect(first.trail).toMatchObject({ outcome: 'repeat' });
      const second = await post('/trail/rounds', student.token, { substage: 'T6.1', cardSeen: true }).expect(200);
      expect((await answerRound(app, student.token, second.body.sessionId, 8)).trail).toMatchObject({
        outcome: 'goodRound',
        goodRounds: 1,
      });
      const third = await post('/trail/rounds', student.token, { substage: 'T6.1', cardSeen: true }).expect(200);
      expect((await answerRound(app, student.token, third.body.sessionId, 10)).trail).toMatchObject({
        outcome: 'substageDone',
        nextSubstage: 'T6.2',
      });
      // the stamp of the part, once
      const stamps = await get('/trail/stamps', student.token).expect(200);
      expect(JSON.stringify(stamps.body)).toContain('T6.1');
      const review = await get('/review', student.token).expect(200);
      expect(JSON.stringify(review.body)).toContain('T6.1');
      await post('/review/rounds', student.token, {}).expect(200);
    });

    it('an interrupted round of Monte o compasso comes back the same, from where it stopped, recorded once', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't6-resume');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await api(app)
        .put(`/classrooms/${classroomId}/trail/released`)
        .auth(token, { type: 'bearer' })
        .send({ substages: ['T6.4'], released: true })
        .expect(200);
      const opened = await post('/trail/rounds', lia.token, { substage: 'T6.4', cardSeen: true }).expect(200);
      expect(opened.body.questions.some((q: { kind: string; time?: unknown }) => q.kind === 'fill' && q.time)).toBe(
        true,
      );
      await answerRound(app, lia.token, opened.body.sessionId, 3, 4);
      // the page reloaded: the same questions in the same order, never the answers; nothing drawn again
      const { body } = await get('/games/sessions/resumable?flow=trail&substage=T6.4', lia.token).expect(200);
      expect(body.round).toMatchObject({ sessionId: opened.body.sessionId, status: 'open' });
      expect(body.round.questions.map((q: { question: unknown }) => q.question)).toEqual(opened.body.questions);
      expect(JSON.stringify(body.round.questions)).not.toMatch(/correctIndex|"answer"|"seed"/);
      expect(body.round.answers.map((a: { position: number }) => a.position)).toEqual([0, 1, 2, 3]);
      expect(await prisma.gameSession.count({ where: { studentId: lia.studentId } })).toBe(1);
      expect(await prisma.answer.count({ where: { gameSessionsId: opened.body.sessionId } })).toBe(4);
    });

    it('the teacher releases T6, opens a part for a student, gives a task and sees the report', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't6-teach');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      const teo = await joinAsStudent(app, inviteCode, 'Teo');
      await api(app)
        .put(`/classrooms/${classroomId}/trail/released`)
        .auth(token, { type: 'bearer' })
        .send({ substages: ['T6.1', 'T6.4'], released: true })
        .expect(200, { substages: ['T6.1', 'T6.4'] });
      await post('/trail/rounds', lia.token, { substage: 'T6.4', cardSeen: true }).expect(200);
      await post(`/classrooms/${classroomId}/trail/unlock`, token, {
        substage: 'T6.8',
        studentIds: [teo.studentId],
      }).expect(200, { opened: 1 });
      const heard = await post('/trail/rounds', teo.token, { substage: 'T6.8', cardSeen: true }).expect(200);
      await answerRound(app, teo.token, heard.body.sessionId, 6);
      const draft = await get(`/classrooms/${classroomId}/assignments/draft?stage=T6`, token).expect(200);
      expect(draft.body.parts).toHaveLength(9);
      await post(`/classrooms/${classroomId}/assignments`, token, {
        stage: 'T6',
        substages: ['T6.6', 'T6.7'],
        dueDate: '2099-01-01',
        openStage: true,
      }).expect(201);
      expect(JSON.stringify((await get('/trail', lia.token).expect(200)).body)).toContain('T6.6');
      const trail = await get(`/classrooms/${classroomId}/trail`, token).expect(200);
      expect(trail.body.stages[5].parts).toHaveLength(9);
      const report = await get(`/classrooms/${classroomId}/students/${teo.studentId}/report`, token).expect(200);
      expect(JSON.stringify(report.body)).toContain('T6');
    });

    it('Treino livre (the stage and one part) and the Desafio do dia reach T6', async () => {
      onADayOfTheLatestStage();
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't6-modes');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await api(app)
        .put(`/classrooms/${classroomId}/trail/released`)
        .auth(token, { type: 'bearer' })
        .send({ substages: ['T6.4', 'T6.8'], released: true })
        .expect(200);
      await post('/trail/rounds', lia.token, { substage: 'T6.4', cardSeen: true }).expect(200);
      const practice = await get('/practice', lia.token).expect(200);
      const t6 = practice.body.stages[5];
      expect(t6).toMatchObject({ stage: 'T6', open: true });
      for (const game of ['fill', 'lightning', 'listen']) {
        expect(
          t6.games.find((g: { game: string }) => g.game === game),
          game,
        ).toMatchObject({ available: true });
      }
      // Monte a sequência is only in T6.8 level 3: not open yet at level 1, and never a 500
      expect(t6.games.find((g: { game: string }) => g.game === 'sequence')).toMatchObject({
        available: false,
        blocked: 'notOpenYet',
      });
      await post('/practice/rounds', lia.token, { stage: 'T6', game: 'sequence' }).expect(409);
      const round = await post('/practice/rounds', lia.token, { stage: 'T6', game: 'fill' }).expect(200);
      expect(round.body.questions).toHaveLength(10);
      const before = await prisma.stageProgress.findMany({ where: { stage: 'T6' } });
      await answerRound(app, lia.token, round.body.sessionId, 10);
      expect(await prisma.stageProgress.findMany({ where: { stage: 'T6' } })).toEqual(before);
      const challenge = await get('/daily-challenge', lia.token).expect(200);
      expect(challenge.body.substage).toMatch(/^T6\./);
      await post('/daily-challenge/rounds', lia.token, {}).expect(200);
    });

    it('a teacher tries every level, and no answer is sent', async () => {
      const { token, classroomId } = await teacherWithClassroom(app, 't6-try');
      for (const [part, level] of LEVELS) {
        const { body } = await tryPart(token, classroomId, part, level).expect(200);
        expect(body.questions, `${part} ${level}`).toHaveLength(10);
        expect(JSON.stringify(body)).not.toMatch(/correctIndex|"answer"|seed/);
      }
    });
  });

  it.each(LEVELS)(
    '%s level %i: each answer keeps %s, its family, competencies and modality',
    async (part, level, objective) => {
      homologation();
      const { token, classroomId, teacherId } = await teacherWithClassroom(app, `t6-${part}-${level}`);
      const user = { id: teacherId, kind: 'teacher' } as never;
      const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, 23);
      const grade = await answerRound(app, token, round.sessionId, 10);
      expect(grade).toMatchObject({ finished: true, correctCount: 10 });
      const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId } });
      expect(answers).toHaveLength(10);
      for (const a of answers) {
        expect(a).toMatchObject({ objectiveId: objective, result: 'correct', preparatory: false });
        const listed = a.originObjectiveId
          ? T6_OBJECTIVE_COMPETENCIES[a.originObjectiveId]!
          : levelSpec(part, level)!.objectiveCompetencies;
        if (part === 'T6.9') expect(a.originObjectiveId).not.toBeNull();
        else expect(a.originObjectiveId).toBeNull();
        expect(a.competencies.length).toBeGreaterThan(0);
        for (const c of a.competencies) expect(listed).toContain(c);
        expect(a.modality).toBe(
          AUDITORY.includes(a.family!) ? 'auditory' : CONSTRUCTIVE.includes(a.family!) ? 'constructive' : 'visual',
        );
        const q = a.question as unknown as TrailQuestion;
        if (q.kind === 'rhythmSequence') expect(a.components).toEqual({ right: q.places, total: q.places });
      }
    },
  );

  it('Monte o compasso of T6.7: ✓ needs the dotted figure; the plain one in its place is ~, never ✓', async () => {
    homologation();
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't6-fill');
    const seed = Array.from({ length: 300 }, (_, i) => i + 1).find(
      (s) => drawTrailRound('T6.7', 2, s)[0]!.kind === 'fill',
    )!;
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T6.7', 2, seed);
    const q = drawTrailRound('T6.7', 2, seed)[0]! as Extract<TrailQuestion, { kind: 'fill' }>;
    expect(q.dotted).toBe(1);
    const right = fillSolutions(q)[0]!;
    // the dotted figure without its dot: short by half its value (½ or 1 beat)
    const order = right.map((i) => {
      const piece = q.bank[i]!;
      return piece.dotted ? q.bank.findIndex((p) => p.figure === piece.figure && !p.dotted && !p.rest) : i;
    });
    expect(order.every((i) => i >= 0)).toBe(true);
    const near = await post(`/games/sessions/${round.sessionId}/answers`, token, { position: 0, order }).expect(200);
    expect(near.body).toMatchObject({ result: 'partial', isCorrect: false });
    expect(near.body.correctOrder).toHaveLength(q.pieces);
  });
});
