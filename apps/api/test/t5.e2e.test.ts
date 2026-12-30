import {
  T5,
  STAGES,
  T5_OBJECTIVE_COMPETENCIES,
  VARIANT_NAMES,
  type VariantName,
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
  answerTo,
  api,
  createTestApp,
  joinAsStudent,
  questionsOf,
  resetDatabase,
  onADayOfTheLatestStage,
  stageAvailability,
  teacherWithClassroom,
} from './support/test-app.js';

/** The questions of a variant of the final review, by objective of origin and family ("O01/PR"). */
const sourcesOf = (variant: VariantName) =>
  levelSpec('T5.8', 2)!
    .variants![VARIANT_NAMES.indexOf(variant)]!.map((line) => `${line.origin!.slice(3)}/${line.id}`)
    .sort();

/** The 19 levels of T5 and their objectives (sheet `CONFIGURACAO.yaml`). */
const LEVELS = T5.substages.flatMap((s) =>
  Array.from({ length: s.levels }, (_, i) => [s.id, i + 1, levelSpec(s.id, i + 1)!.objective] as const),
);
const AUDITORY = ['PC', 'PI', 'PR', 'REG', 'AI', 'AS', 'AL', 'LA', 'RS'];

describe('stage T5 (built: open in homologação, closed in production)', () => {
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
  const tryPart = (token: string, classroomId: string, substage: string, level = 1) =>
    api(app)
      .post(`/classrooms/${classroomId}/trail/trial-rounds`)
      .auth(token, { type: 'bearer' })
      .send({ substage, level });
  const as = (token: string) => ({ type: 'bearer' as const, token });
  const get = (path: string, token: string) => api(app).get(path).auth(as(token).token, as(token));
  const post = (path: string, token: string, body: object) =>
    api(app).post(path).auth(as(token).token, as(token)).send(body);

  /** A class whose student has finished every part of T1 to T4 (as if played). */
  async function classAtT5(prefix: string) {
    const teacher = await teacherWithClassroom(app, prefix);
    const student = await joinAsStudent(app, teacher.inviteCode, 'Lia');
    const done = STAGES.slice(0, 4).flatMap((stage) =>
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

  describe('in production (only the stages authorized)', () => {
    it('the API says T1 to T4, and no route opens T5: trail, release, task, trial, practice', async () => {
      const { teacher, student } = await classAtT5('t5-prod');
      const { token, classroomId } = teacher;
      const open = await get('/trail/availability', student.token).expect(200);
      expect(open.body).toEqual({ stages: ['T1', 'T2', 'T3', 'T4'] });
      await get('/trail/availability', token).expect(200);
      // who finished T4 does not get T5: it is "em breve"
      const map = await get('/trail', student.token).expect(200);
      expect(map.body.stages[4]).toMatchObject({ stage: 'T5', state: 'comingSoon' });
      expect(JSON.stringify(map.body)).not.toContain('T5.1');
      expect(await prisma.stageProgress.count({ where: { stage: 'T5' } })).toBe(0);
      await tryPart(token, classroomId, 'T5.1').expect(404);
      await api(app)
        .put(`/classrooms/${classroomId}/trail/released`)
        .auth(token, { type: 'bearer' })
        .send({ substages: ['T5.1'], released: true })
        .expect(404);
      await post(`/classrooms/${classroomId}/trail/unlock`, token, { substage: 'T5.1' }).expect(404);
      await post(`/classrooms/${classroomId}/trail/unlock`, token, { stage: 'T5' }).expect(404);
      // like T6 today: a stage "em breve" has no part to choose
      const draft = await get(`/classrooms/${classroomId}/assignments/draft?stage=T5`, token).expect(200);
      expect(draft.body.parts).toEqual([]);
      await post(`/classrooms/${classroomId}/assignments`, token, {
        stage: 'T5',
        substages: ['T5.1'],
        dueDate: '2099-01-01',
        openStage: true,
      }).expect(400);
      const round = await post('/trail/rounds', student.token, { substage: 'T5.1', cardSeen: true });
      expect(round.status).toBe(404);
      await post('/practice/rounds', student.token, { stage: 'T5', game: 'fill' }).expect(409);
      const practice = await get('/practice', student.token).expect(200);
      expect(practice.body.stages[4]).toMatchObject({ stage: 'T5', open: false });
      // a fixed seed (tests and checks) only where every built stage is open
      await tryPart(token, classroomId, 'T1.1').expect(200);
      await api(app)
        .post(`/classrooms/${classroomId}/trail/trial-rounds`)
        .auth(token, { type: 'bearer' })
        .send({ substage: 'T1.1', level: 1, seed: 5 })
        .expect(403);
    });

    it('who reached T5 in homologação and is then in production still opens every screen, without T5', async () => {
      const { teacher, student } = await classAtT5('t5-back');
      homologation();
      await get('/trail', student.token).expect(200);
      expect(await prisma.stageProgress.count({ where: { stage: 'T5' } })).toBe(1);
      vi.restoreAllMocks();
      const map = await get('/trail', student.token).expect(200);
      expect(map.body.stages[4]).toMatchObject({ stage: 'T5', state: 'comingSoon' });
      await get('/practice', student.token).expect(200);
      await get('/review', student.token).expect(200);
      await get('/daily-challenge', student.token).expect(200);
      await get(`/classrooms/${teacher.classroomId}/trail`, teacher.token).expect(200);
      await get(`/classrooms/${teacher.classroomId}/students/${student.studentId}/report`, teacher.token).expect(200);
    });
  });

  describe('a change of policy (homologação → production): history kept, nothing closed offered', () => {
    it('the errors of T5 stay recorded but leave the Revisão, and come back if T5 opens again', async () => {
      const { student } = await classAtT5('t5-shift-review');
      homologation();
      await get('/trail', student.token).expect(200);
      const round = await post('/trail/rounds', student.token, { substage: 'T5.1', cardSeen: true }).expect(200);
      await answerRound(app, student.token, round.body.sessionId, 2);
      const kept = await prisma.reviewItem.count({ where: { stage: 'T5' } });
      expect(kept).toBeGreaterThan(0);
      vi.restoreAllMocks();
      expect((await get('/review', student.token).expect(200)).body.items).toEqual([]);
      expect((await get('/students/me/summary', student.token).expect(200)).body.reviewCount).toBe(0);
      await post('/review/rounds', student.token, {}).expect(409);
      // the record and its answers are untouched
      expect(await prisma.reviewItem.count({ where: { stage: 'T5' } })).toBe(kept);
      expect(await prisma.answer.count({ where: { gameSessionsId: round.body.sessionId } })).toBe(10);
      homologation();
      expect((await get('/review', student.token).expect(200)).body.items).toHaveLength(kept);
    });

    it('a round of T5 begun in homologação cannot be answered on in production, and stays as it was', async () => {
      const { student } = await classAtT5('t5-shift-round');
      homologation();
      await get('/trail', student.token).expect(200);
      const round = await post('/trail/rounds', student.token, { substage: 'T5.1', cardSeen: true }).expect(200);
      const sessionId = round.body.sessionId as string;
      await answerRound(app, student.token, sessionId, 3, 3);
      const progress = await prisma.stageProgress.findMany({ where: { stage: 'T5' } });
      vi.restoreAllMocks();
      const [question] = (await questionsOf(app, sessionId)).slice(3);
      await post(`/games/sessions/${sessionId}/answers`, student.token, {
        position: 3,
        ...answerTo(question!, true),
      }).expect(409);
      // nothing deleted, nothing counted
      expect(await prisma.gameSession.findUnique({ where: { id: sessionId } })).toMatchObject({ finishedAt: null });
      expect(await prisma.answer.count({ where: { gameSessionsId: sessionId } })).toBe(3);
      expect(await prisma.stageProgress.findMany({ where: { stage: 'T5' } })).toEqual(progress);
    });

    it('a Desafio do dia fixed on T5 in homologação gives way, in production, to one of an open stage', async () => {
      // before any login: the tokens follow the clock
      onADayOfTheLatestStage();
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't5-shift-challenge');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      const bia = await joinAsStudent(app, inviteCode, 'Bia');
      homologation();
      await api(app)
        .put(`/classrooms/${classroomId}/trail/released`)
        .auth(token, { type: 'bearer' })
        .send({ substages: ['T5.6'], released: true })
        .expect(200);
      const fixed = await post('/daily-challenge/rounds', lia.token, {}).expect(200);
      expect((await get('/daily-challenge', lia.token).expect(200)).body.substage).toMatch(/^T5\./);
      vi.restoreAllMocks();
      const today = await get('/daily-challenge', bia.token).expect(200);
      expect(today.body.substage).toMatch(/^T[1-4]\./);
      expect(today.body.game).not.toBeNull();
      await post('/daily-challenge/rounds', bia.token, {}).expect(200);
      // Lia's try stays hers: played today, not offered again
      expect((await get('/daily-challenge', lia.token).expect(200)).body.played).not.toBeNull();
      expect(await prisma.gameSession.count({ where: { id: fixed.body.sessionId } })).toBe(1);
    });
  });

  describe('in homologação (every stage built), T5 works like T1 to T4', () => {
    beforeEach(() => homologation());

    it('the API says T1 to T5; who finishes T4 gets T5.1, and the map shows T5 open', async () => {
      const { student } = await classAtT5('t5-next');
      const open = await get('/trail/availability', student.token).expect(200);
      expect(open.body).toEqual({
        stages: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'],
      });
      const map = await get('/trail', student.token).expect(200);
      expect(map.body.stages[4]).toMatchObject({ stage: 'T5', state: 'open', currentNumber: 1 });
      const stage = await get('/trail/stages/T5', student.token).expect(200);
      expect(stage.body).toMatchObject({ stage: 'T5', stageNumber: 5, state: 'open' });
      expect(stage.body.substages.map((s: { state: string }) => s.state)).toEqual([
        'open',
        ...Array.from({ length: 7 }, () => 'locked'),
      ]);
    });

    it('a student plays T5.1: 8 or more passes, the next part opens, the answers keep their evidence', async () => {
      const { student } = await classAtT5('t5-play');
      await get('/trail', student.token).expect(200);
      const round = await post('/trail/rounds', student.token, { substage: 'T5.1', cardSeen: true }).expect(200);
      expect(round.body).toMatchObject({ stage: 'T5', substage: 'T5.1', level: 1 });
      // T5.1 has 1 level: 2 good rounds finish it (D11)
      const first = await answerRound(app, student.token, round.body.sessionId, 8);
      expect(first.trail).toMatchObject({ outcome: 'goodRound', goodRounds: 1, roundsNeeded: 2 });
      const again = await post('/trail/rounds', student.token, { substage: 'T5.1', cardSeen: true }).expect(200);
      const second = await answerRound(app, student.token, again.body.sessionId, 9);
      expect(second.trail).toMatchObject({ outcome: 'substageDone', nextSubstage: 'T5.2' });
      const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.body.sessionId } });
      expect(answers).toHaveLength(10);
      for (const a of answers) expect(a).toMatchObject({ objectiveId: 'T5-O01', modality: 'auditory' });
      // the mistakes go to Revisão
      const review = await get('/review', student.token).expect(200);
      expect(JSON.stringify(review.body)).toContain('T5.1');
    });

    it('the teacher releases T5 to the class, opens it for a student and gives a task, like any stage', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't5-teach');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      const teo = await joinAsStudent(app, inviteCode, 'Teo');
      await api(app)
        .put(`/classrooms/${classroomId}/trail/released`)
        .auth(token, { type: 'bearer' })
        .send({ substages: ['T5.1', 'T5.2'], released: true })
        .expect(200, { substages: ['T5.1', 'T5.2'] });
      await post('/trail/rounds', lia.token, { substage: 'T5.2', cardSeen: true }).expect(200);
      await post(`/classrooms/${classroomId}/trail/unlock`, token, {
        substage: 'T5.6',
        studentIds: [teo.studentId],
      }).expect(200, { opened: 1 });
      await post('/trail/rounds', teo.token, { substage: 'T5.6', cardSeen: true }).expect(200);
      const draft = await get(`/classrooms/${classroomId}/assignments/draft?stage=T5`, token).expect(200);
      expect(draft.body.parts.every((p: { ready: boolean }) => p.ready)).toBe(true);
      await post(`/classrooms/${classroomId}/assignments`, token, {
        stage: 'T5',
        substages: ['T5.3', 'T5.4'],
        dueDate: '2099-01-01',
        openStage: true,
      }).expect(201);
      // the task reaches the student's trail
      const liaTrail = await get('/trail', lia.token).expect(200);
      expect(JSON.stringify(liaTrail.body)).toContain('T5.3');
      const trail = await get(`/classrooms/${classroomId}/trail`, token).expect(200);
      expect(trail.body.stages[4].parts).toHaveLength(8);
      const report = await get(`/classrooms/${classroomId}/students/${teo.studentId}/report`, token).expect(200);
      expect(JSON.stringify(report.body)).toContain('T5');
    });

    it('Treino livre and Desafio do dia reach T5 when the class has it', async () => {
      // before any login: the tokens follow the clock
      onADayOfTheLatestStage();
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't5-modes');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await api(app)
        .put(`/classrooms/${classroomId}/trail/released`)
        .auth(token, { type: 'bearer' })
        .send({ substages: ['T5.6'], released: true })
        .expect(200);
      await post('/trail/rounds', lia.token, { substage: 'T5.6', cardSeen: true }).expect(200);
      const practice = await get('/practice', lia.token).expect(200);
      const t5 = practice.body.stages[4];
      expect(t5).toMatchObject({ stage: 'T5', open: true });
      expect(t5.games.find((g: { game: string }) => g.game === 'fill')).toMatchObject({ available: true });
      const round = await post('/practice/rounds', lia.token, { stage: 'T5', game: 'fill' }).expect(200);
      expect(round.body.questions).toHaveLength(10);
      // the class has T5 released: on a day of its latest stage, the challenge comes from T5
      const challenge = await get('/daily-challenge', lia.token).expect(200);
      expect(challenge.body.substage).toMatch(/^T5\./);
    });

    it('a teacher tries every level, and no answer is sent', async () => {
      const { token, classroomId } = await teacherWithClassroom(app, 't5-try');
      for (const [part, level] of LEVELS) {
        const { body } = await tryPart(token, classroomId, part, level).expect(200);
        expect(body.questions, `${part} ${level}`).toHaveLength(10);
        expect(JSON.stringify(body)).not.toMatch(/correctIndex|matches|"answer"|seed/);
      }
    });
  });

  it.each(LEVELS)(
    '%s level %i: each answer keeps %s, its family, competencies and modality',
    async (part, level, objective) => {
      homologation();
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
    homologation();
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
      homologation();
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
      expect(sources.sort()).toEqual(sourcesOf(variant));
      expect(await prisma.stageProgress.count({ where: { classroomsId: classroomId } })).toBe(0);
    },
  );

  it('a variant only where the level has variants', async () => {
    homologation();
    const { token, classroomId } = await teacherWithClassroom(app, 't5-try-variant-wrong');
    const send = (data: object) =>
      api(app).post(`/classrooms/${classroomId}/trail/trial-rounds`).auth(token, { type: 'bearer' }).send(data);
    await send({ substage: 'T5.8', level: 1, variant: 'B' }).expect(400);
    await send({ substage: 'T5.1', level: 1, variant: 'A' }).expect(400);
    await send({ substage: 'T5.8', level: 2, variant: 'D' }).expect(400);
  });

  describe('a student in T5.8 (homologação)', () => {
    beforeEach(() => homologation());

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
      expect(sources.sort()).toEqual(sourcesOf(variant));
    });
  });
});
