import { AUTHORIZED_STAGES, STAGES, STAGE_IDS, type StageId } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  answerRound,
  api,
  createTestApp,
  joinAsStudent,
  resetDatabase,
  stageAvailability,
  teacherWithClassroom,
} from './support/test-app.js';

/*
 * The stages open by environment (docs/arquitetura.md, "Etapas abertas por ambiente"): none
 * authorized, some, and every one as in homologação. No screen may fail for lack of a stage.
 */

const TOMORROW = '2099-01-01';

function calls(app: INestApplication) {
  return {
    get: (token: string, path: string) => api(app).get(path).auth(token, { type: 'bearer' }),
    post: (token: string, path: string, body: object = {}) =>
      api(app).post(path).auth(token, { type: 'bearer' }).send(body),
    put: (token: string, path: string, body: object) => api(app).put(path).auth(token, { type: 'bearer' }).send(body),
  };
}

describe('no stage authorized (the list of production today)', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp(AUTHORIZED_STAGES)));
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  it("every screen of the student opens, with nothing to play, and nothing is written on the student's trail", async () => {
    const { get, post } = calls(app);
    const { inviteCode } = await teacherWithClassroom(app, 'none-1');
    const { token } = await joinAsStudent(app, inviteCode, 'Lia');
    expect((await get(token, '/trail/availability').expect(200)).body).toEqual({ stages: [] });
    const trail = (await get(token, '/trail').expect(200)).body;
    expect(trail).toMatchObject({ current: null, assignment: null });
    expect(trail.stages.map((s: { state: string }) => s.state)).toEqual(STAGE_IDS.map(() => 'comingSoon'));
    expect((await get(token, '/trail/stages/T1').expect(200)).body).toMatchObject({
      state: 'comingSoon',
      substages: [],
    });
    expect((await get(token, '/trail/stamps').expect(200)).body).toEqual({ stamps: [], stages: [] });
    const practice = (await get(token, '/practice').expect(200)).body;
    expect(practice.stages.some((s: { open: boolean }) => s.open)).toBe(false);
    expect((await get(token, '/daily-challenge').expect(200)).body).toMatchObject({ substage: null, played: null });
    expect((await get(token, '/students/me/summary').expect(200)).body).toMatchObject({ reviewCount: 0 });
    await get(token, '/games/sessions/resumable?flow=daily_challenge').expect(200);

    // what cannot be done is refused, never a failure of the server
    await post(token, '/trail/rounds', { substage: 'T1.1', cardSeen: true }).expect(404);
    await post(token, '/practice/rounds', { stage: 'T1', game: 'listen' }).expect(409);
    await post(token, '/daily-challenge/rounds').expect(409);
    expect(await app.get(PrismaService).stageProgress.count()).toBe(0);
  });

  it('every screen of the teacher opens, and nothing can be released, tried or given as a task', async () => {
    const { get, post, put } = calls(app);
    const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'none-2');
    const { studentId } = await joinAsStudent(app, inviteCode, 'Lia');
    const room = `/classrooms/${classroomId}`;
    const trail = (await get(token, `${room}/trail`).expect(200)).body;
    expect(trail.stages.every((s: { parts: unknown[] }) => s.parts.length === 0)).toBe(true);
    expect(trail.students).toEqual([expect.objectContaining({ studentId, nextSubstage: null })]);
    expect((await get(token, `${room}/students/${studentId}/report`).expect(200)).body).toMatchObject({
      place: null,
      nextSubstage: null,
    });
    expect((await get(token, `${room}/today`).expect(200)).body).toMatchObject({ challengeSubstage: null });
    await get(token, `${room}/weekly-report`).expect(200);
    await get(token, `${room}/assignments`).expect(200);
    await get(token, '/classrooms').expect(200);
    expect((await get(token, `${room}/assignments/draft?stage=T2`).expect(200)).body.parts).toEqual([]);

    await post(token, `${room}/trail/unlock`, { substage: 'T1.1' }).expect(404);
    await put(token, `${room}/trail/released`, { substages: ['T1.1'], released: true }).expect(404);
    await post(token, `${room}/trail/trial-rounds`, { substage: 'T1.1', level: 1 }).expect(404);
    await post(token, '/trail/trial-rounds', { substage: 'T1.1', level: 1 }).expect(404);
    await post(token, `${room}/assignments`, {
      stage: 'T1',
      substages: ['T1.1'],
      dueDate: TOMORROW,
      openStage: true,
    }).expect(400);
  });

  it('what a student already had is kept, and the screens still open', async () => {
    const { get } = calls(app);
    const prisma = app.get(PrismaService);
    const { classroomId, inviteCode, token: teacher } = await teacherWithClassroom(app, 'none-3');
    const { token, studentId } = await joinAsStudent(app, inviteCode, 'Lia');
    const key = { studentId, classroomsId: classroomId, stage: 'T1' };
    await prisma.stageProgress.createMany({
      data: [
        { ...key, substage: 'T1.1', level: 1, completedAt: new Date() },
        { ...key, substage: 'T1.2', level: 1 },
      ],
    });
    const before = await prisma.stageProgress.findMany({ orderBy: { substage: 'asc' } });
    expect((await get(token, '/trail').expect(200)).body.current).toBeNull();
    for (const path of ['/practice', '/daily-challenge', '/trail/stamps']) await get(token, path).expect(200);
    await get(teacher, `/classrooms/${classroomId}/trail`).expect(200);
    await get(teacher, `/classrooms/${classroomId}/students/${studentId}/report`).expect(200);
    expect(await prisma.stageProgress.findMany({ orderBy: { substage: 'asc' } })).toEqual(before);
  });
});

describe.each<[string, StageId[], string]>([
  ['only the first stage', ['T1'], 'T1.1'],
  ['some stages, without the first one', ['T3', 'T4'], 'T3.1'],
])('a partial authorization: %s', (_, authorized, first) => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp(authorized)));
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  it('the student starts on its first part, plays it, and nothing out of the list opens', async () => {
    const { get, post } = calls(app);
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, `some-${authorized[0]}`);
    const { token } = await joinAsStudent(app, inviteCode, 'Lia');
    expect((await get(token, '/trail/availability').expect(200)).body).toEqual({ stages: authorized });
    const trail = (await get(token, '/trail').expect(200)).body;
    expect(trail.current).toMatchObject({ substage: first });
    const open = trail.stages.filter((s: { state: string }) => s.state !== 'comingSoon');
    expect(open.map((s: { stage: string }) => s.stage)).toEqual(authorized);
    expect((await get(token, '/daily-challenge').expect(200)).body.substage).toBe(first);
    const round = (await post(token, '/trail/rounds', { substage: first, cardSeen: true }).expect(200)).body;
    expect((await answerRound(app, token, round.sessionId, 10)).trail).toMatchObject({ substage: first });
    await post(token, '/daily-challenge/rounds').expect(200);
    await post(token, '/trail/rounds', { substage: 'T5.1', cardSeen: true }).expect(404);
    await post(teacher, `/classrooms/${classroomId}/trail/unlock`, { stage: 'T5' }).expect(404);
  });
});

describe('homologação: every built stage, with none authorized', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp(AUTHORIZED_STAGES)));
  beforeEach(async () => {
    await resetDatabase(app);
    stageAvailability(app, 'implemented');
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => app.close());

  it('T1 to T12 open in every flow: trial, release, task, trail, Treino livre and Desafio do dia', async () => {
    const { get, post, put } = calls(app);
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'all-1');
    const { token } = await joinAsStudent(app, inviteCode, 'Lia');
    const room = `/classrooms/${classroomId}`;
    expect((await get(token, '/trail/availability').expect(200)).body).toEqual({ stages: [...STAGE_IDS] });
    expect((await get(token, '/trail').expect(200)).body.current).toMatchObject({ substage: 'T1.1' });
    for (const stage of STAGES) {
      const part = stage.substages[0]!;
      await post(teacher, `${room}/trail/trial-rounds`, { substage: part.id, level: 1 }).expect(200);
      await put(teacher, `${room}/trail/released`, { substages: [part.id], released: true }).expect(200);
      await post(teacher, `${room}/assignments`, {
        stage: stage.id,
        substages: [part.id],
        dueDate: TOMORROW,
        openStage: true,
      }).expect(201);
      const round = (await post(token, '/trail/rounds', { substage: part.id, cardSeen: true }).expect(200)).body;
      expect((await answerRound(app, token, round.sessionId, 10)).trail, part.id).toMatchObject({ substage: part.id });
      await post(token, '/practice/rounds', { stage: stage.id, substage: part.id }).expect(200);
    }
    expect((await get(token, '/daily-challenge').expect(200)).body.substage).not.toBeNull();
    await post(token, '/daily-challenge/rounds').expect(200);
    await get(teacher, `${room}/trail`).expect(200);
  }, 60_000);
});
