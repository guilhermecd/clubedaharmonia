import { type TrailQuestion, drawTrailRound, findStage, findSubstage } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { api, createTestApp, joinAsStudent, resetDatabase, teacherWithClassroom } from './support/test-app.js';

describe('trail', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  const get = (token: string, path: string) => api(app).get(path).auth(token, { type: 'bearer' });
  const post = (token: string, path: string, body: object) =>
    api(app).post(path).auth(token, { type: 'bearer' }).send(body);
  const unlock = (token: string, classroomId: string, body: object) =>
    post(token, `/classrooms/${classroomId}/trail/unlock`, body);

  /** The body of a right (or wrong) answer to a question. */
  const answerTo = (q: TrailQuestion, right: boolean) => {
    if (q.kind !== 'find') return { optionIndex: right ? q.correctIndex : (q.correctIndex + 1) % q.options.length };
    if (right) return { keys: q.targets.slice(0, q.taps) };
    // a key that is not an answer: one semitone below the lowest target is never one
    return { keys: Array.from({ length: q.taps }, () => Math.min(...q.targets) - 1) };
  };

  /** Plays a whole trail round with this many right answers; returns the last grade. */
  const playRound = async (token: string, substage: string, right: number) => {
    const { body: round } = await post(token, '/trail/rounds', { substage }).expect(200);
    expect(JSON.stringify(round)).not.toMatch(/correctIndex|targets|seed/);
    const session = await app.get(PrismaService).gameSession.findUniqueOrThrow({ where: { id: round.sessionId } });
    const questions = drawTrailRound(substage, session.level!, session.seed!);
    let last: { body: Record<string, unknown> } = { body: {} };
    for (let position = 0; position < 10; position++) {
      const body = { position, ...answerTo(questions[position]!, position < right) };
      last = await post(token, `/games/sessions/${round.sessionId}/answers`, body).expect(200);
    }
    return { round, grade: last.body as { trail?: Record<string, unknown> } };
  };

  it('a new student starts with T1 open, at its first part, and plays Ouça e responda', async () => {
    const { inviteCode } = await teacherWithClassroom(app, 't1');
    const student = await joinAsStudent(app, inviteCode, 'Lia');
    const { body } = await get(student.token, '/trail').expect(200);
    expect(body.stages).toHaveLength(12);
    expect(body.stages.map((s: { state: string }) => s.state)).toEqual([
      'open',
      'locked',
      'locked',
      ...Array(9).fill('comingSoon'),
    ]);
    expect(body.current).toEqual({
      stage: 'T1',
      stageNumber: 1,
      substage: 'T1.1',
      substageNumber: 1,
      substageCount: 7,
      doneCount: 0,
    });

    const { body: t1 } = await get(student.token, '/trail/stages/T1').expect(200);
    expect(t1.substages.map((s: { state: string }) => s.state)).toEqual([
      'open',
      'locked',
      'locked',
      'locked',
      'locked',
      'locked',
      'locked',
    ]);
    expect(t1.substages[0]).toMatchObject({ game: 'listen', playable: true });
    // a listen round: sounds and answers, never the right one
    const { round } = await playRound(student.token, 'T1.1', 10);
    expect(round.questions[0]).toMatchObject({
      kind: 'listen',
      ask: 'singable',
      answers: [
        { kind: 'text', value: 'yes' },
        { kind: 'text', value: 'no' },
      ],
    });
    expect(round.questions[0].sounds[0].events[0]).toHaveProperty('duration');
    const { body: after } = await get(student.token, '/trail/stages/T1').expect(200);
    expect(after.substages[0]).toMatchObject({ level: 2 });
    await post(student.token, '/trail/rounds', { substage: 'T1.2' }).expect(409);
    // a locked part cannot be played either
    await post(student.token, '/trail/rounds', { substage: 'T3.1' }).expect(409);
    await get(student.token, '/trail/stages/T99').expect(404);
  });

  it('the teacher opens T3 by hand and the student goes through it until it is done', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 't2');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const teo = await joinAsStudent(app, inviteCode, 'Teo');

    const { body: opened } = await unlock(teacher, classroomId, { stage: 'T3', studentIds: [lia.studentId] }).expect(
      200,
    );
    expect(opened).toEqual({ opened: 1 });
    const row = await app.get(PrismaService).stageProgress.findFirstOrThrow({ where: { studentId: lia.studentId } });
    expect(row).toMatchObject({ substage: 'T3.1', unlockedBy: 'teacher', classroomsId: classroomId });

    // Teo was not chosen
    await post(teo.token, '/trail/rounds', { substage: 'T3.1' }).expect(409);
    // the start screen leads to the stage the teacher opened; Teo stays at T1
    expect((await get(lia.token, '/trail').expect(200)).body.current).toMatchObject({ stage: 'T3', substage: 'T3.1' });
    expect((await get(teo.token, '/trail').expect(200)).body.current).toMatchObject({ stage: 'T1' });

    // fewer than 8: stays, loses nothing
    const first = await playRound(lia.token, 'T3.1', 7);
    let grade = first.grade;
    const round = first.round;
    expect(round).toMatchObject({ stage: 'T3', substage: 'T3.1', level: 1, levels: 3, game: 'lightning' });
    expect(grade.trail).toMatchObject({ outcome: 'repeat', level: 1, goodRounds: 0, roundsNeeded: 2, passScore: 8 });
    // the parts before the review, done: the last level of the review is left
    await app.get(PrismaService).stageProgress.createMany({
      data: findStage('T3')!
        .substages.slice(1)
        .map((s) => ({
          studentId: lia.studentId,
          classroomsId: classroomId,
          stage: 'T3',
          substage: s.id,
          level: s.levels,
          goodRounds: 2,
          completedAt: s.id === 'T3.8' ? null : new Date(),
        })),
    });
    await app.get(PrismaService).stageProgress.updateMany({
      where: { studentId: lia.studentId, substage: 'T3.1' },
      data: { level: 3 },
    });

    // an abandoned round does not count
    const { body: abandoned } = await post(lia.token, '/trail/rounds', { substage: 'T3.1' }).expect(200);
    expect(abandoned.level).toBe(3);

    ({ grade } = await playRound(lia.token, 'T3.1', 9));
    expect(grade.trail).toMatchObject({ outcome: 'goodRound', goodRounds: 1 });

    ({ grade } = await playRound(lia.token, 'T3.1', 10));
    expect(grade.trail).toMatchObject({ outcome: 'substageDone' });
    ({ grade } = await playRound(lia.token, 'T3.8', 10));
    // once T3 is done, the start screen goes back to her place in the trail
    expect((await get(lia.token, '/trail').expect(200)).body.current).toMatchObject({ stage: 'T1' });
    // T3 is done; T4 has no parts yet: coming soon
    expect(grade.trail).toMatchObject({
      outcome: 'stageDone',
      stage: 'T3',
      nextStage: 'T4',
      nextStageReady: false,
      roundsInStage: 4,
    });

    const { body: map } = await get(lia.token, '/trail').expect(200);
    expect(map.stages[2]).toMatchObject({ stage: 'T3', state: 'done', doneCount: 8, openedByTeacher: true });
    await post(lia.token, '/trail/rounds', { substage: 'T3.1' }).expect(409);
  });

  it('opening the whole class counts only the students it opened for', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 't3');
    await joinAsStudent(app, inviteCode, 'Lia');
    await joinAsStudent(app, inviteCode, 'Teo');
    expect((await unlock(teacher, classroomId, { substage: 'T2.1' }).expect(200)).body).toEqual({ opened: 2 });
    expect((await unlock(teacher, classroomId, { substage: 'T2.1' }).expect(200)).body).toEqual({ opened: 0 });
    // both or none of stage/substage, unknown part
    expect((await unlock(teacher, classroomId, { substage: 'T1.6' }).expect(200)).body).toEqual({ opened: 2 });
    await unlock(teacher, classroomId, {}).expect(400);
    await unlock(teacher, classroomId, { stage: 'T2', substage: 'T2.1' }).expect(400);
    await unlock(teacher, classroomId, { stage: 'T5' }).expect(404);
  });

  it('only the teacher of the class opens parts for its students', async () => {
    const mine = await teacherWithClassroom(app, 't4');
    const other = await teacherWithClassroom(app, 't5');
    const lia = await joinAsStudent(app, mine.inviteCode, 'Lia');
    const stranger = await joinAsStudent(app, other.inviteCode, 'Duda');

    await unlock(other.token, mine.classroomId, { stage: 'T3' }).expect(404);
    await unlock(lia.token, mine.classroomId, { stage: 'T3' }).expect(403);
    await api(app).post(`/classrooms/${mine.classroomId}/trail/unlock`).send({ stage: 'T3' }).expect(401);
    // a student of another class cannot be named
    await unlock(mine.token, mine.classroomId, { stage: 'T3', studentIds: [stranger.studentId] }).expect(404);
    // teachers have no trail of their own
    await get(mine.token, '/trail').expect(403);
    await post(mine.token, '/trail/rounds', { substage: 'T3.1' }).expect(403);
  });

  it('opened in the middle of a stage, the next part is the one after it, not the first skipped', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'mid');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await unlock(teacher, classroomId, { substage: 'T2.3' }).expect(200);
    const last = findSubstage('T2.3')!.substage.levels;
    await app.get(PrismaService).stageProgress.updateMany({
      where: { substage: 'T2.3' },
      data: { level: last, goodRounds: 1 },
    });
    const { grade } = await playRound(lia.token, 'T2.3', 10);
    expect(grade.trail).toMatchObject({ outcome: 'substageDone', nextSubstage: 'T2.4' });
  });

  it('remembers that the card was seen', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 't6');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await unlock(teacher, classroomId, { stage: 'T3' }).expect(200);
    await post(lia.token, '/trail/rounds', { substage: 'T3.1', cardSeen: true }).expect(200);
    const row = await app.get(PrismaService).stageProgress.findFirstOrThrow({ where: { substage: 'T3.1' } });
    expect(row.cardSeenAt).not.toBeNull();
  });

  it('plays T2 on the keyboard: taps are graded by the API, level by level', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 't7');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    expect((await unlock(teacher, classroomId, { stage: 'T2' }).expect(200)).body).toEqual({ opened: 1 });

    // T2.1 level 1: groups of black keys; the round has a keyboard and no answers in it
    const { round, grade } = await playRound(lia.token, 'T2.1', 8);
    expect(round.questions[0]).toMatchObject({
      kind: 'find',
      keyboard: { first: { letter: 'C', octave: 4 }, whiteKeys: 7, labels: false, lit: [] },
      prompt: { type: 'group' },
      taps: 1,
    });
    expect(grade.trail).toMatchObject({ outcome: 'levelUp', level: 2 });
    const { round: next } = await playRound(lia.token, 'T2.1', 0);
    expect(next.level).toBe(2);
    expect(next.questions[0].prompt.type).toBe('neighbor');

    // every part of T2 can be played, T2.7 (Ouça e responda) too
    const { body: stage } = await get(lia.token, '/trail/stages/T2').expect(200);
    expect(stage.substages.every((s: { playable: boolean }) => s.playable)).toBe(true);
  });

  it('"todos os Dós": ✓ with both, ~ with one; a key answer has the right shape', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 't8');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await unlock(teacher, classroomId, { substage: 'T2.2' }).expect(200);
    const prisma = app.get(PrismaService);
    await prisma.stageProgress.updateMany({ where: { substage: 'T2.2' }, data: { level: 3 } });

    const { body: round } = await post(lia.token, '/trail/rounds', { substage: 'T2.2' }).expect(200);
    expect(round.level).toBe(3);
    expect(round.questions[0]).toMatchObject({ prompt: { type: 'allNotes', letter: 'C' }, taps: 2 });
    const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: round.sessionId } });
    const questions = drawTrailRound('T2.2', 3, session.seed!) as Extract<TrailQuestion, { kind: 'find' }>[];
    const send = (body: object) => post(lia.token, `/games/sessions/${round.sessionId}/answers`, body);

    const [low, high] = questions[0]!.targets as [number, number];
    // one key for a two-key question, or an option: refused
    await send({ position: 0, keys: [low] }).expect(400);
    await send({ position: 0, optionIndex: 1 }).expect(400);
    const { body: partial } = await send({ position: 0, keys: [low, low + 2] }).expect(200);
    expect(partial).toMatchObject({ isCorrect: false, result: 'partial', correctKeys: [low, high] });
    const [low1, high1] = questions[1]!.targets as [number, number];
    const { body: right } = await send({ position: 1, keys: [high1, low1] }).expect(200);
    expect(right).toMatchObject({ isCorrect: true, result: 'correct', correctCount: 1 });
    const stored = await prisma.answer.findFirstOrThrow({ where: { gameSessionsId: round.sessionId, position: 0 } });
    expect(stored.answer).toEqual({ keys: [low, low + 2], result: 'partial' });
  });
});
