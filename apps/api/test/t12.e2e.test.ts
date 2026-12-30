import {
  T5,
  T6,
  T7,
  T8,
  T9,
  T10,
  T11,
  T12,
  STAGES,
  type TrailQuestion,
  drawTrailRound,
  plannedTrailRound,
  questionSignatures,
  t12Dimension,
  t12Modality,
} from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { readStoredRound } from '../src/games/stored-question.js';
import { GamesService } from '../src/games/games.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  answerRound,
  api,
  createTestApp,
  joinAsStudent,
  onADayOfTheLatestStage,
  openPart,
  resetDatabase,
  stageAvailability,
  teacherWithClassroom,
} from './support/test-app.js';

/** What a level records: T12-O01 to O25. */
const objectiveOf = (part: string, level: number) => plannedTrailRound(part, level, 1, 0, 0)[0]!.evidence!.objective;

/** The 25 levels of T12 (sheet `CONFIGURACAO.yaml`). */
const LEVELS = T12.substages.flatMap((s) =>
  Array.from({ length: s.levels }, (_, i) => [s.id, i + 1, objectiveOf(s.id, i + 1)] as const),
);
const SECRETS = /correctIndex|correctSet|"answer"|"matches"|"targets"|"targetSign"|seed/;

describe('stage T12 (built: open in homologação, closed in production)', () => {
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

  /** A class whose student has finished every part of T1 to T11 (as if played). */
  async function classAtT12(prefix: string) {
    const teacher = await teacherWithClassroom(app, prefix);
    const student = await joinAsStudent(app, teacher.inviteCode, 'Lia');
    const done = [...STAGES.slice(0, 4), T5, T6, T7, T8, T9, T10, T11].flatMap((stage) =>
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

  it('in production no route opens T12: trail, release, trial, practice', async () => {
    const { teacher, student } = await classAtT12('t12-prod');
    const { token, classroomId } = teacher;
    expect((await get('/trail/availability', student.token).expect(200)).body).toEqual({
      stages: ['T1', 'T2', 'T3', 'T4'],
    });
    const map = await get('/trail', student.token).expect(200);
    expect(map.body.stages[11]).toMatchObject({ stage: 'T12', state: 'comingSoon' });
    expect(JSON.stringify(map.body)).not.toContain('T12.1');
    await post(`/classrooms/${classroomId}/trail/trial-rounds`, token, { substage: 'T12.1', level: 1 }).expect(404);
    await release(token, classroomId, ['T12.1']).expect(404);
    await post('/trail/rounds', student.token, { substage: 'T12.1', cardSeen: true }).expect(404);
    await post('/practice/rounds', student.token, { stage: 'T12', game: 'lightning' }).expect(409);
    expect(await prisma.stageProgress.count({ where: { stage: 'T12' } })).toBe(0);
  });

  describe('in homologação (every stage built), T12 works like the others', () => {
    beforeEach(() => homologation());

    it('who finishes T11 gets T12.1; 2 good rounds of its last level finish it and open T12.2, with its sticker', async () => {
      const { student } = await classAtT12('t12-play');
      expect((await get('/trail/availability', student.token).expect(200)).body.stages).toContain('T12');
      const stage = await get('/trail/stages/T12', student.token).expect(200);
      expect(stage.body.substages.map((s: { state: string }) => s.state)).toEqual([
        'open',
        ...Array.from({ length: 10 }, () => 'locked'),
      ]);
      const play = async (right: number) => {
        const round = await post('/trail/rounds', student.token, { substage: 'T12.1', cardSeen: true }).expect(200);
        expect(round.body).toMatchObject({ stage: 'T12', substage: 'T12.1' });
        expect(JSON.stringify(round.body)).not.toMatch(SECRETS);
        return (await answerRound(app, student.token, round.body.sessionId, right)).trail;
      };
      expect(await play(7)).toMatchObject({ outcome: 'repeat' });
      expect(await play(8)).toMatchObject({ outcome: 'levelUp' });
      expect(await play(9)).toMatchObject({ outcome: 'goodRound', goodRounds: 1 });
      expect(await play(10)).toMatchObject({ outcome: 'substageDone', nextSubstage: 'T12.2' });
      const stamps = await get('/trail/stamps', student.token).expect(200);
      expect(JSON.stringify(stamps.body).match(/T12\.1/g)).toHaveLength(1);
      const review = await get('/review', student.token).expect(200);
      expect(JSON.stringify(review.body)).toContain('T12.1');
      await post('/review/rounds', student.token, {}).expect(200);
    });

    it('an interrupted round of sounds and names comes back the same, from where it stopped, recorded once', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't12-resume');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await release(token, classroomId, ['T12.1']).expect(200);
      const opened = await post('/trail/rounds', lia.token, { substage: 'T12.1', cardSeen: true }).expect(200);
      expect(new Set(opened.body.questions.map((q: { kind: string }) => q.kind)).size).toBeGreaterThan(1);
      await answerRound(app, lia.token, opened.body.sessionId, 3, 5);
      const { body } = await get('/games/sessions/resumable?flow=trail&substage=T12.1', lia.token).expect(200);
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

    it('the teacher releases T12, opens a part for a student, gives a task and sees the report', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't12-teach');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      const teo = await joinAsStudent(app, inviteCode, 'Teo');
      await release(token, classroomId, ['T12.1', 'T12.7']).expect(200, { substages: ['T12.1', 'T12.7'] });
      await post('/trail/rounds', lia.token, { substage: 'T12.7', cardSeen: true }).expect(200);
      await post(`/classrooms/${classroomId}/trail/unlock`, token, {
        substage: 'T12.8',
        studentIds: [teo.studentId],
      }).expect(200, { opened: 1 });
      const heard = await post('/trail/rounds', teo.token, { substage: 'T12.8', cardSeen: true }).expect(200);
      await answerRound(app, teo.token, heard.body.sessionId, 6);
      const draft = await get(`/classrooms/${classroomId}/assignments/draft?stage=T12`, token).expect(200);
      expect(draft.body.parts).toHaveLength(11);
      await post(`/classrooms/${classroomId}/assignments`, token, {
        stage: 'T12',
        substages: ['T12.2', 'T12.3'],
        dueDate: '2099-01-01',
        openStage: true,
      }).expect(201);
      expect(JSON.stringify((await get('/trail', lia.token).expect(200)).body)).toContain('T12.2');
      const trail = await get(`/classrooms/${classroomId}/trail`, token).expect(200);
      expect(trail.body.stages[11].parts).toHaveLength(11);
      const report = await get(`/classrooms/${classroomId}/students/${teo.studentId}/report`, token).expect(200);
      expect(JSON.stringify(report.body)).toContain('T12');
    });

    it('Treino livre and the Desafio do dia reach T12, and never move the trail', async () => {
      onADayOfTheLatestStage();
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't12-modes');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await release(token, classroomId, ['T12.1', 'T12.8']).expect(200);
      await post('/trail/rounds', lia.token, { substage: 'T12.1', cardSeen: true }).expect(200);
      const practice = await get('/practice', lia.token).expect(200);
      const t12 = practice.body.stages[11];
      expect(t12).toMatchObject({ stage: 'T12', open: true });
      for (const game of ['lightning', 'listen']) {
        expect(
          t12.games.find((g: { game: string }) => g.game === game),
          game,
        ).toMatchObject({ available: true });
      }
      const round = await post('/practice/rounds', lia.token, { stage: 'T12', game: 'lightning' }).expect(200);
      expect(round.body.questions).toHaveLength(10);
      expect(JSON.stringify(round.body)).not.toMatch(SECRETS);
      const before = await prisma.stageProgress.findMany({ where: { stage: 'T12' } });
      await answerRound(app, lia.token, round.body.sessionId, 10);
      expect(await prisma.stageProgress.findMany({ where: { stage: 'T12' } })).toEqual(before);
      const challenge = await get('/daily-challenge', lia.token).expect(200);
      expect(challenge.body.substage).toMatch(/^T12\./);
      await post('/daily-challenge/rounds', lia.token, {}).expect(200);
    });

    it('a teacher tries every level, and no answer is sent', async () => {
      const { token, classroomId } = await teacherWithClassroom(app, 't12-try');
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
    '%s level %i: each answer keeps the objective of its level, its origin, the dimension of C24 and its modality',
    async (part, level, objective) => {
      homologation();
      const { token, classroomId, teacherId } = await teacherWithClassroom(app, `t12-${part}-${level}`);
      const user = { id: teacherId, kind: 'teacher' } as never;
      const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, 31);
      const grade = await answerRound(app, token, round.sessionId, 10);
      expect(grade).toMatchObject({ finished: true, correctCount: 10 });
      const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId } });
      expect(answers).toHaveLength(10);
      for (const a of answers) {
        expect(a).toMatchObject({ result: 'correct', preparatory: false, objectiveId: objective });
        // the review keeps the level each family comes from; a regular level is its own origin
        if (part === 'T12.11') expect(a.originObjectiveId).toMatch(/^T12\.\d+\.N\d$/);
        else expect(a.originObjectiveId).toBeNull();
        expect(a.competencies).toEqual([t12Dimension(a.family!)]);
        expect(a.modality).toBe(t12Modality(a.family!));
      }
    },
  );

  /** One question of a level alone on the API: its first question, sent as a new round each time. */
  async function sender<T extends TrailQuestion>(
    prefix: string,
    [part, level]: readonly [string, number],
    fits: (q: TrailQuestion) => q is T,
  ) {
    homologation();
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, prefix);
    const user = { id: teacherId, kind: 'teacher' } as never;
    const seed = Array.from({ length: 1000 }, (_, i) => i + 1).find((s) => fits(drawTrailRound(part, level, s)[0]!))!;
    const question = drawTrailRound(part, level, seed)[0] as T;
    const send = async (answer: object) => {
      const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, seed);
      return (await post(`/games/sessions/${round.sessionId}/answers`, token, { position: 0, ...answer }).expect(200))
        .body;
    };
    return { question, send };
  }

  it('a chord on the keys: two right in any order, one right ~, none or three ✗, and the lit root is not an answer', async () => {
    type Find = Extract<TrailQuestion, { kind: 'find' }>;
    const { question, send } = await sender('t12-find', ['T12.3', 2], (q): q is Find => q.kind === 'find');
    const [a, b] = question.targets as [number, number];
    expect(await send({ keys: [b, a] })).toMatchObject({ result: 'correct', isCorrect: true });
    expect(await send({ keys: [a] })).toMatchObject({ result: 'partial', isCorrect: false });
    expect(await send({ keys: [a, b + 1] })).toMatchObject({ result: 'partial', isCorrect: false });
    expect(await send({ keys: [a, b, b + 1] })).toMatchObject({ result: 'wrong', isCorrect: false });
  });

  it('a chord on the staff: the third and the fifth in any order, and the same key by another name is wrong', async () => {
    type Place = Extract<TrailQuestion, { kind: 'place' }>;
    const { question, send } = await sender('t12-write', ['T12.7', 4], (q): q is Place => q.kind === 'place');
    const [third, fifth] = question.targets.map((step, i) => ({ step, sign: question.targetSigns![i]! })) as [
      { step: number; sign: string },
      { step: number; sign: string },
    ];
    expect(await send({ notes: [fifth, third] })).toMatchObject({ result: 'correct', isCorrect: true });
    const wrong = { step: fifth.step, sign: fifth.sign === 'sharp' ? 'flat' : 'sharp' };
    expect(await send({ notes: [third, wrong] })).toMatchObject({ result: 'partial', isCorrect: false });
  });

  it('an answer that does not fit the chord is refused, never graded', async () => {
    homologation();
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't12-refuse');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const seed = Array.from({ length: 1000 }, (_, i) => i + 1).find(
      (s) => drawTrailRound('T12.7', 4, s)[0]!.kind === 'place',
    )!;
    const { targets } = drawTrailRound('T12.7', 4, seed)[0] as Extract<TrailQuestion, { kind: 'place' }>;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T12.7', 4, seed);
    const refused = [
      { notes: [{ step: targets[0]!, sign: 'none' }] },
      { notes: targets.map(() => ({ step: targets[0]!, sign: 'none' })) },
      { notes: targets.map((step) => ({ step, sign: 'doubleSharp' })) },
      { optionIndex: 0 },
    ];
    for (const answer of refused)
      await post(`/games/sessions/${round.sessionId}/answers`, token, { position: 0, ...answer }).expect(400);
    expect(await prisma.answer.count({ where: { gameSessionsId: round.sessionId } })).toBe(0);
  });

  it('every family keeps both signatures from the draw to the round recorded and read back', async () => {
    homologation();
    const { classroomId, teacherId } = await teacherWithClassroom(app, 't12-signatures');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const families = new Set<string>();
    const differ: string[] = [];
    for (const [part, level] of LEVELS)
      for (const variant of part === 'T12.11' ? (['A', 'B', 'C'] as const) : [undefined])
        for (let seed = 1; seed <= 4; seed++) {
          const good = variant ? ['A', 'B', 'C'].indexOf(variant) : 0;
          const fresh = plannedTrailRound(part, level, seed, 0, good);
          const { sessionId } = await app
            .get(GamesService)
            .openTrialRound(user, classroomId, part, level, seed, variant);
          const { questions } = await prisma.gameSession.findUniqueOrThrow({ where: { id: sessionId } });
          const read = readStoredRound(questions);
          if (!read.ok) throw new Error(`${part} N${level}: the recorded round is not read back`);
          fresh.forEach((q, i) => {
            const before = questionSignatures(q.question);
            const after = questionSignatures(read.value[i]!.question);
            if (after.arranged !== before.arranged || after.musical !== before.musical)
              differ.push(`${part} N${level} ${q.evidence!.family}`);
            families.add(q.evidence!.family);
          });
        }
    expect([...new Set(differ)]).toEqual([]);
    expect(families.size).toBe(73);
  }, 60_000);

  it('the round of a student is the one of the three rounds before it, read from the database', async () => {
    homologation();
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't12-memory');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await openPart(app, token, classroomId, 'T12.8');
    const drawn: TrailQuestion[][] = [];
    for (let round = 0; round < 5; round++) {
      const { body } = await post('/trail/rounds', lia.token, { substage: 'T12.8', cardSeen: true }).expect(200);
      const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: body.sessionId } });
      const fresh = plannedTrailRound('T12.8', session.level!, session.seed!, round, 0, drawn.slice(-3).reverse());
      const read = readStoredRound(session.questions);
      expect(read.ok && read.value.map((q) => q.question)).toEqual(fresh.map((q) => q.question));
      await answerRound(app, lia.token, body.sessionId, 5);
      drawn.push(fresh.map((q) => q.question));
    }
  });
});
