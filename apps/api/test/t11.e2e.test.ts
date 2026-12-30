import {
  T5,
  T6,
  T7,
  T8,
  T9,
  T10,
  T11,
  STAGES,
  type TrailQuestion,
  drawTrailRound,
  gradeScaleSequence,
  levelSpec,
  plannedTrailRound,
  questionSignatures,
  t11Dimension,
  t11Modality,
} from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { readStoredRound } from '../src/games/stored-question.js';
import { GamesService } from '../src/games/games.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  answerRound,
  answerTo,
  api,
  createTestApp,
  joinAsStudent,
  onADayOfTheLatestStage,
  openPart,
  resetDatabase,
  stageAvailability,
  teacherWithClassroom,
} from './support/test-app.js';

/** The 23 levels of T11 (sheet `CONFIGURACAO.yaml`). */
const LEVELS = T11.substages.flatMap((s) =>
  Array.from({ length: s.levels }, (_, i) => [s.id, i + 1, levelSpec(s.id, i + 1)!.objective] as const),
);
const SECRETS = /correctIndex|correctSet|"answer"|"matches"|"targets"|"targetSign"|seed/;

describe('stage T11 (built: open in homologação, closed in production)', () => {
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

  /** A class whose student has finished every part of T1 to T10 (as if played). */
  async function classAtT11(prefix: string) {
    const teacher = await teacherWithClassroom(app, prefix);
    const student = await joinAsStudent(app, teacher.inviteCode, 'Lia');
    const done = [...STAGES.slice(0, 4), T5, T6, T7, T8, T9, T10].flatMap((stage) =>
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

  it('in production no route opens T11: trail, release, trial, practice', async () => {
    const { teacher, student } = await classAtT11('t11-prod');
    const { token, classroomId } = teacher;
    expect((await get('/trail/availability', student.token).expect(200)).body).toEqual({
      stages: ['T1', 'T2', 'T3', 'T4'],
    });
    const map = await get('/trail', student.token).expect(200);
    expect(map.body.stages[10]).toMatchObject({ stage: 'T11', state: 'comingSoon' });
    expect(JSON.stringify(map.body)).not.toContain('T11.1');
    await post(`/classrooms/${classroomId}/trail/trial-rounds`, token, { substage: 'T11.1', level: 1 }).expect(404);
    await release(token, classroomId, ['T11.1']).expect(404);
    await post('/trail/rounds', student.token, { substage: 'T11.1', cardSeen: true }).expect(404);
    await post('/practice/rounds', student.token, { stage: 'T11', game: 'lightning' }).expect(409);
    expect(await prisma.stageProgress.count({ where: { stage: 'T11' } })).toBe(0);
  });

  describe('in homologação (every stage built), T11 works like the others', () => {
    beforeEach(() => homologation());

    it('who finishes T10 gets T11.1; 2 good rounds of its last level finish it and open T11.2, with its sticker', async () => {
      const { student } = await classAtT11('t11-play');
      expect((await get('/trail/availability', student.token).expect(200)).body.stages).toContain('T11');
      const stage = await get('/trail/stages/T11', student.token).expect(200);
      expect(stage.body.substages.map((s: { state: string }) => s.state)).toEqual([
        'open',
        ...Array.from({ length: 9 }, () => 'locked'),
      ]);
      const play = async (right: number) => {
        const round = await post('/trail/rounds', student.token, { substage: 'T11.1', cardSeen: true }).expect(200);
        expect(round.body).toMatchObject({ stage: 'T11', substage: 'T11.1' });
        expect(JSON.stringify(round.body)).not.toMatch(SECRETS);
        return (await answerRound(app, student.token, round.body.sessionId, right)).trail;
      };
      expect(await play(7)).toMatchObject({ outcome: 'repeat' });
      expect(await play(8)).toMatchObject({ outcome: 'levelUp' });
      expect(await play(9)).toMatchObject({ outcome: 'goodRound', goodRounds: 1 });
      expect(await play(10)).toMatchObject({ outcome: 'substageDone', nextSubstage: 'T11.2' });
      const stamps = await get('/trail/stamps', student.token).expect(200);
      expect(JSON.stringify(stamps.body).match(/T11\.1/g)).toHaveLength(1);
      const review = await get('/review', student.token).expect(200);
      expect(JSON.stringify(review.body)).toContain('T11.1');
      await post('/review/rounds', student.token, {}).expect(200);
    });

    it('an interrupted round of notes to find and to read comes back the same, from where it stopped, recorded once', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't11-resume');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await release(token, classroomId, ['T11.7']).expect(200);
      const opened = await post('/trail/rounds', lia.token, { substage: 'T11.7', cardSeen: true }).expect(200);
      expect(new Set(opened.body.questions.map((q: { kind: string }) => q.kind)).size).toBeGreaterThan(1);
      await answerRound(app, lia.token, opened.body.sessionId, 3, 5);
      const { body } = await get('/games/sessions/resumable?flow=trail&substage=T11.7', lia.token).expect(200);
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

    it('the teacher releases T11, opens a part for a student, gives a task and sees the report', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't11-teach');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      const teo = await joinAsStudent(app, inviteCode, 'Teo');
      await release(token, classroomId, ['T11.1', 'T11.7']).expect(200, { substages: ['T11.1', 'T11.7'] });
      await post('/trail/rounds', lia.token, { substage: 'T11.7', cardSeen: true }).expect(200);
      await post(`/classrooms/${classroomId}/trail/unlock`, token, {
        substage: 'T11.8',
        studentIds: [teo.studentId],
      }).expect(200, { opened: 1 });
      const heard = await post('/trail/rounds', teo.token, { substage: 'T11.8', cardSeen: true }).expect(200);
      await answerRound(app, teo.token, heard.body.sessionId, 6);
      const draft = await get(`/classrooms/${classroomId}/assignments/draft?stage=T11`, token).expect(200);
      expect(draft.body.parts).toHaveLength(10);
      await post(`/classrooms/${classroomId}/assignments`, token, {
        stage: 'T11',
        substages: ['T11.2', 'T11.3'],
        dueDate: '2099-01-01',
        openStage: true,
      }).expect(201);
      expect(JSON.stringify((await get('/trail', lia.token).expect(200)).body)).toContain('T11.2');
      const trail = await get(`/classrooms/${classroomId}/trail`, token).expect(200);
      expect(trail.body.stages[10].parts).toHaveLength(10);
      const report = await get(`/classrooms/${classroomId}/students/${teo.studentId}/report`, token).expect(200);
      expect(JSON.stringify(report.body)).toContain('T11');
    });

    it('Treino livre and the Desafio do dia reach T11, and never move the trail', async () => {
      onADayOfTheLatestStage();
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't11-modes');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await release(token, classroomId, ['T11.1', 'T11.8']).expect(200);
      await post('/trail/rounds', lia.token, { substage: 'T11.1', cardSeen: true }).expect(200);
      const practice = await get('/practice', lia.token).expect(200);
      const t11 = practice.body.stages[10];
      expect(t11).toMatchObject({ stage: 'T11', open: true });
      for (const game of ['lightning', 'listen']) {
        expect(
          t11.games.find((g: { game: string }) => g.game === game),
          game,
        ).toMatchObject({ available: true });
      }
      const round = await post('/practice/rounds', lia.token, { stage: 'T11', game: 'lightning' }).expect(200);
      expect(round.body.questions).toHaveLength(10);
      expect(JSON.stringify(round.body)).not.toMatch(SECRETS);
      const before = await prisma.stageProgress.findMany({ where: { stage: 'T11' } });
      await answerRound(app, lia.token, round.body.sessionId, 10);
      expect(await prisma.stageProgress.findMany({ where: { stage: 'T11' } })).toEqual(before);
      const challenge = await get('/daily-challenge', lia.token).expect(200);
      expect(challenge.body.substage).toMatch(/^T11\./);
      await post('/daily-challenge/rounds', lia.token, {}).expect(200);
    });

    it('a teacher tries every level, and no answer is sent', async () => {
      const { token, classroomId } = await teacherWithClassroom(app, 't11-try');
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
    '%s level %i: each answer keeps the objective of its level, its origin, the dimension of C23 and its modality',
    async (part, level) => {
      homologation();
      const { token, classroomId, teacherId } = await teacherWithClassroom(app, `t11-${part}-${level}`);
      const user = { id: teacherId, kind: 'teacher' } as never;
      const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, 31);
      const grade = await answerRound(app, token, round.sessionId, 10);
      expect(grade).toMatchObject({ finished: true, correctCount: 10 });
      const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId } });
      expect(answers).toHaveLength(10);
      for (const a of answers) {
        expect(a).toMatchObject({ result: 'correct', preparatory: false, objectiveId: `${part}.N${level}` });
        // the review keeps the level each family comes from; a regular level is its own origin
        if (part === 'T11.10') expect(a.originObjectiveId).toMatch(/^T11\.\d\.N\d$/);
        else expect(a.originObjectiveId).toBeNull();
        expect(a.competencies).toEqual([t11Dimension(a.family!)]);
        expect(a.modality).toBe(t11Modality(a.family!));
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

  it('writing after a bar line: no sign is right and so is the one of precaution; the raised note is ~', async () => {
    type Place = Extract<TrailQuestion, { kind: 'place' }>;
    const { question, send } = await sender(
      't11-bar',
      ['T11.7', 2],
      (q): q is Place => q.kind === 'place' && q.context?.bar === true && q.context.sign === 'natural',
    );
    const step = question.targets[0]!;
    // the ♮ raised a note the key signature has flat
    expect(await send({ step, sign: 'none' })).toMatchObject({ result: 'correct', isCorrect: true });
    expect(await send({ step, sign: 'flat' })).toMatchObject({ result: 'correct', isCorrect: true });
    expect(await send({ step, sign: 'natural' })).toMatchObject({ result: 'partial', isCorrect: false });
  });

  it('a motif: every way that keeps its conditions is right, not only the stored one', async () => {
    type Sequence = Extract<TrailQuestion, { kind: 'scaleSequence' }>;
    const { question, send } = await sender(
      't11-motif',
      ['T11.9', 2],
      (q): q is Sequence => q.kind === 'scaleSequence' && q.motif?.order === 'changing',
    );
    const [a, b, c] = question.answer as [number, number, number];
    expect(await send({ order: [a, b, c] })).toMatchObject({ result: 'correct' });
    expect(await send({ order: [b, a, c] })).toMatchObject({ result: 'correct' });
    expect(await send({ order: [a, a, c] })).toMatchObject({ result: 'partial', isCorrect: false });
  });

  type Sequence = Extract<TrailQuestion, { kind: 'scaleSequence' }>;
  const isMotif = (q: TrailQuestion): q is Sequence => q.kind === 'scaleSequence' && q.ask === 'motif';
  /** Every order of the bank the API accepts as right for a motif. */
  function rightWays(q: Sequence): number[][] {
    const places = q.slots.filter((s) => s === null).length;
    const orders = Array.from({ length: places }).reduce<number[][]>(
      (all) => all.flatMap((order) => q.bank.map((_, card) => [...order, card])),
      [[]],
    );
    return orders.filter((order) => gradeScaleSequence(q, order) === 'correct');
  }

  it('every family keeps both signatures from the draw to the round recorded and read back', async () => {
    homologation();
    const { classroomId, teacherId } = await teacherWithClassroom(app, 't11-signatures');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const families = new Set<string>();
    const motifs = new Map<string, Sequence>();
    const differ: string[] = [];
    for (const [part, level] of LEVELS)
      for (const variant of part === 'T11.10' ? (['A', 'B', 'C'] as const) : [undefined])
        for (let seed = 1; seed <= 12; seed++) {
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
            const raw = (questions as unknown as { question: TrailQuestion }[])[i]!.question;
            for (const after of [questionSignatures(raw), questionSignatures(read.value[i]!.question)])
              if (after.arranged !== before.arranged || after.musical !== before.musical)
                differ.push(`${part} N${level} ${q.evidence!.family}`);
            families.add(q.evidence!.family);
            const kept = read.value[i]!.question;
            if (isMotif(kept)) motifs.set(questionSignatures(kept).musical, kept);
          });
        }
    expect([...new Set(differ)]).toEqual([]);
    expect(families.size).toBe(48);

    // a motif with many right ways is one question, whichever way is the one recorded
    const rules = new Set<string>();
    let manyWays = 0;
    for (const [signature, motif] of motifs) {
      rules.add(JSON.stringify(motif.motif));
      const ways = rightWays(motif);
      expect(ways.length).toBeGreaterThan(0);
      if (ways.length > 1) manyWays++;
      for (const answer of ways) {
        const other = questionSignatures({ ...motif, answer });
        expect(other.musical).toBe(signature);
        expect(other.arranged).toBe(questionSignatures(motif).arranged);
      }
    }
    expect(rules.size).toBe(6);
    expect(manyWays).toBeGreaterThan(0);
  }, 120_000);

  it('the memory of the rounds recognises a motif recorded and answered in another right way', async () => {
    homologation();
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 't11-memory');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await openPart(app, token, classroomId, 'T11.9');
    const drawn: TrailQuestion[][] = [];
    let otherWay = 0;
    for (let round = 0; round < 6; round++) {
      const { body } = await post('/trail/rounds', lia.token, { substage: 'T11.9', cardSeen: true }).expect(200);
      const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: body.sessionId } });
      // the round of the API (history read from the database) is the one of the questions as drawn
      const fresh = plannedTrailRound('T11.9', session.level!, session.seed!, round, 0, drawn.slice(-3).reverse());
      const read = readStoredRound(session.questions);
      expect(read.ok && read.value.map((q) => q.question)).toEqual(fresh.map((q) => q.question));
      for (const [position, { question }] of fresh.entries()) {
        // the motifs right, in another way than the recorded one; the rest wrong, to stay on the level
        const other = isMotif(question)
          ? rightWays(question).find((way) => way.join() !== question.answer.join())
          : undefined;
        const sent = await post(`/games/sessions/${body.sessionId}/answers`, lia.token, {
          position,
          ...(other ? { order: other } : answerTo(question, isMotif(question))),
        }).expect(200);
        expect(sent.body.result === 'correct').toBe(isMotif(question));
        if (other) otherWay++;
      }
      const after = await prisma.gameSession.findUniqueOrThrow({ where: { id: body.sessionId } });
      expect(after.questions).toEqual(session.questions);
      drawn.push(fresh.map((q) => q.question));
    }
    expect(otherWay).toBeGreaterThan(0);
  });
});
