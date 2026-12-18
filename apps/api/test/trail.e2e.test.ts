import { readFileSync } from 'node:fs';
import { type TrailQuestion, findStage, findSubstage } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  answerRound,
  answerTo,
  api,
  createTestApp,
  joinAsStudent,
  questionsOf,
  resetDatabase,
  teacherWithClassroom,
} from './support/test-app.js';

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

  /** Plays a whole trail round with this many right answers; returns the last grade. */
  const playRound = async (token: string, substage: string, right: number) => {
    const { body: round } = await post(token, '/trail/rounds', { substage }).expect(200);
    expect(JSON.stringify(round)).not.toMatch(/correctIndex|targets|seed/);
    return { round, grade: await answerRound(app, token, round.sessionId, right) };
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
      'locked',
      ...Array(8).fill('comingSoon'),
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
    const singable = round.questions.find((q: { ask: string }) => q.ask === 'singable');
    expect(singable).toMatchObject({
      kind: 'listen',
      answers: [
        { kind: 'text', value: 'yes' },
        { kind: 'text', value: 'no' },
      ],
    });
    expect(singable.sounds[0].events[0]).toHaveProperty('duration');
    const { body: after } = await get(student.token, '/trail/stages/T1').expect(200);
    expect(after.substages[0]).toMatchObject({ level: 1, levels: 1, goodRounds: 1 });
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
    expect(round).toMatchObject({ stage: 'T3', substage: 'T3.1', level: 1, levels: 2, game: 'lightning' });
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
      data: { level: 2 },
    });

    // an abandoned round does not count
    const { body: abandoned } = await post(lia.token, '/trail/rounds', { substage: 'T3.1' }).expect(200);
    expect(abandoned.level).toBe(2);

    ({ grade } = await playRound(lia.token, 'T3.1', 9));
    expect(grade.trail).toMatchObject({ outcome: 'goodRound', goodRounds: 1 });

    ({ grade } = await playRound(lia.token, 'T3.1', 10));
    expect(grade.trail).toMatchObject({ outcome: 'substageDone' });
    ({ grade } = await playRound(lia.token, 'T3.8', 10));
    // once T3 is done, the start screen goes back to her place in the trail
    expect((await get(lia.token, '/trail').expect(200)).body.current).toMatchObject({ stage: 'T1' });
    // T3 is done: T4 opens at its first part
    expect(grade.trail).toMatchObject({
      outcome: 'stageDone',
      stage: 'T3',
      nextStage: 'T4',
      nextStageReady: true,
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

  describe('released to the whole class', () => {
    const release = (token: string, classroomId: string, substages: string[], released = true) =>
      api(app)
        .put(`/classrooms/${classroomId}/trail/released`)
        .auth(token, { type: 'bearer' })
        .send({ substages, released });
    const stateOf = async (token: string, substage: string) => {
      const { body } = await get(token, `/trail/stages/${substage.split('.')[0]}`).expect(200);
      return body.substages.find((s: { substage: string }) => s.substage === substage).state;
    };

    it('opens and closes many parts in one call; who joins later has them too', async () => {
      const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'rel1');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      const { body } = await release(teacher, classroomId, ['T2.3', 'T2.1', 'T2.2', 'T2.1']).expect(200);
      expect(body).toEqual({ substages: ['T2.1', 'T2.2', 'T2.3'] });
      const late = await joinAsStudent(app, inviteCode, 'Teo');
      for (const student of [lia, late]) {
        expect(await stateOf(student.token, 'T2.3')).toBe('open');
        expect(await stateOf(student.token, 'T2.4')).toBe('locked');
        expect((await get(student.token, '/trail').expect(200)).body.current).toMatchObject({ substage: 'T2.1' });
      }
      // kept on the class, not one row per student
      const prisma = app.get(PrismaService);
      expect(await prisma.stageProgress.count({ where: { classroomsId: classroomId, stage: 'T2' } })).toBe(0);

      expect((await release(teacher, classroomId, ['T2.1', 'T2.3'], false).expect(200)).body).toEqual({
        substages: ['T2.2'],
      });
      expect(await stateOf(late.token, 'T2.3')).toBe('locked');
      await post(late.token, '/trail/rounds', { substage: 'T2.3' }).expect(409);
    });

    it('closing keeps what was played; it opens again where the student stopped', async () => {
      const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'rel2');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      await release(teacher, classroomId, ['T2.4']).expect(200);
      await playRound(lia.token, 'T2.4', 9); // on to level 2
      const prisma = app.get(PrismaService);
      const kept = () =>
        prisma.stageProgress.findFirstOrThrow({ where: { studentId: lia.studentId, substage: 'T2.4' } });
      const before = await kept();
      expect(before).toMatchObject({ level: 2, unlockedBy: 'classroom' });

      await release(teacher, classroomId, ['T2.4'], false).expect(200);
      expect(await stateOf(lia.token, 'T2.4')).toBe('locked');
      await post(lia.token, '/trail/rounds', { substage: 'T2.4' }).expect(409);
      expect(await kept()).toEqual(before);
      expect(await prisma.gameSession.count({ where: { studentId: lia.studentId } })).toBe(1);

      await release(teacher, classroomId, ['T2.4']).expect(200);
      const { body: round } = await post(lia.token, '/trail/rounds', { substage: 'T2.4' }).expect(200);
      expect(round.level).toBe(2);
    });

    it('closing does not touch a part the student reached, or one opened only for them', async () => {
      const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'rel3');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      const all = ['T2.1', 'T2.2', 'T2.3', 'T2.4', 'T2.5'];
      await release(teacher, classroomId, all).expect(200);
      await unlock(teacher, classroomId, { substage: 'T2.5', studentIds: [lia.studentId] }).expect(200);
      // Lia finishes T2.2 and reaches T2.3 by herself
      await post(lia.token, '/trail/rounds', { substage: 'T2.2' }).expect(200);
      await app.get(PrismaService).stageProgress.updateMany({
        where: { studentId: lia.studentId, substage: 'T2.2' },
        data: { level: findSubstage('T2.2')!.substage.levels, goodRounds: 1 },
      });
      const { grade } = await playRound(lia.token, 'T2.2', 10);
      expect(grade.trail).toMatchObject({ outcome: 'substageDone', nextSubstage: 'T2.3' });

      await release(teacher, classroomId, all, false).expect(200);
      const states = await Promise.all(all.map((id) => stateOf(lia.token, id)));
      expect(states).toEqual(['locked', 'done', 'open', 'locked', 'open']);
    });

    it('the first stage of the ones released together comes first; undoing a closing keeps the date', async () => {
      const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'rel4');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      const current = async () => (await get(lia.token, '/trail').expect(200)).body.current.substage;
      await release(teacher, classroomId, ['T3.1', 'T2.1']).expect(200);
      expect(await current()).toBe('T2.1');
      await release(teacher, classroomId, ['T3.2']).expect(200);
      expect(await current()).toBe('T3.1');
      await release(teacher, classroomId, ['T2.1'], false).expect(200);
      await release(teacher, classroomId, ['T2.1']).expect(200);
      expect(await current()).toBe('T3.1');
    });

    it('only the class teacher, and only parts that are ready', async () => {
      const mine = await teacherWithClassroom(app, 'rel5');
      const other = await teacherWithClassroom(app, 'rel6');
      const lia = await joinAsStudent(app, mine.inviteCode, 'Lia');
      await release(other.token, mine.classroomId, ['T2.1']).expect(404);
      await release(lia.token, mine.classroomId, ['T2.1']).expect(403);
      await release(mine.token, mine.classroomId, ['T9.1']).expect(404);
      await release(mine.token, mine.classroomId, []).expect(400);
      await release(mine.token, mine.classroomId, ['anything']).expect(400);
      await api(app)
        .put(`/classrooms/${mine.classroomId}/trail/released`)
        .send({ substages: ['T2.1'], released: true })
        .expect(401);
    });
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

  it('each round keeps its content version and passing model; each answer its ✓/~/✗', async () => {
    const { inviteCode } = await teacherWithClassroom(app, 'v2');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const { round } = await playRound(lia.token, 'T1.1', 9);
    const prisma = app.get(PrismaService);
    const session = await prisma.gameSession.findUniqueOrThrow({
      where: { id: round.sessionId },
      include: { answers: { orderBy: { position: 'asc' } } },
    });
    expect(session).toMatchObject({ contentVersion: '1.0', progressionModel: 'd11', evidenceKind: 'learning' });
    expect(session.answers.map((a) => a.result)).toEqual([...Array(9).fill('correct'), 'wrong']);
    expect(session.answers.every((a) => a.independent && a.valid && a.help === 'none')).toBe(true);
  });

  it('hybrid model of the class: one good round ends the last level; going back to D11 keeps it', async () => {
    const { classroomId, inviteCode } = await teacherWithClassroom(app, 'pilot');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const prisma = app.get(PrismaService);
    // only by authorization: no route switches it, so the test sets it in the database
    await prisma.classroom.update({ where: { id: classroomId }, data: { progressionModel: 'pilot' } });
    // T1.1 has one level: under D11 it needs 2 good rounds, under the pilot 1
    const { grade } = await playRound(lia.token, 'T1.1', 8);
    expect(grade.trail).toMatchObject({ outcome: 'substageDone', goodRounds: 1 });
    expect(await prisma.gameSession.findFirst({ where: { substage: 'T1.1' } })).toMatchObject({
      progressionModel: 'pilot',
    });
    // back to D11: the part already finished stays finished, the next one follows D11
    await prisma.classroom.update({ where: { id: classroomId }, data: { progressionModel: 'd11' } });
    const { grade: next } = await playRound(lia.token, 'T1.2', 10);
    expect(next.trail).toMatchObject({ outcome: 'levelUp' });
    const { body: t1 } = await get(lia.token, '/trail/stages/T1').expect(200);
    expect(t1.substages[0]).toMatchObject({ state: 'done' });
  });

  it('a round of another content version never moves this version’s progress', async () => {
    const { inviteCode } = await teacherWithClassroom(app, 'mix');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const prisma = app.get(PrismaService);
    const { body: round } = await post(lia.token, '/trail/rounds', { substage: 'T1.1' }).expect(200);
    // the stage moved to 2.0 while the round was open
    await prisma.stageProgress.updateMany({ where: { substage: 'T1.1' }, data: { contentVersion: '2.0' } });
    const grade = await answerRound(app, lia.token, round.sessionId, 10);
    expect(grade.trail).toMatchObject({ outcome: 'repeat', goodRounds: 0 });
    expect(await prisma.stageProgress.findFirst({ where: { substage: 'T1.1' } })).toMatchObject({
      goodRounds: 0,
      completedAt: null,
    });
  });

  it('a row on a level the part no longer has plays the last level that exists', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 't9');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await unlock(teacher, classroomId, { substage: 'T2.2' }).expect(200);
    const prisma = app.get(PrismaService);
    await prisma.stageProgress.updateMany({ where: { substage: 'T2.2' }, data: { level: 3, goodRounds: 1 } });
    const { round, grade } = await playRound(lia.token, 'T2.2', 8);
    expect(round.level).toBe(1);
    expect(grade.trail).toMatchObject({ outcome: 'substageDone', level: 1, goodRounds: 2 });
  });

  it('the migration: levels that are gone, and the errors of one subject become one', async () => {
    const { classroomId, inviteCode } = await teacherWithClassroom(app, 't10');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    const prisma = app.get(PrismaService);
    const base = { studentId: lia.studentId, classroomsId: classroomId, stage: 'T2' };
    const done = new Date('2026-12-13T12:00:00Z');
    await prisma.stageProgress.createMany({
      data: [
        { ...base, substage: 'T2.1', level: 2, goodRounds: 2, completedAt: done },
        { ...base, substage: 'T2.2', level: 3, goodRounds: 1 },
        { ...base, substage: 'T2.3', level: 3, goodRounds: 1 },
      ],
    });
    const error = { ...base, source: 'trail' as const, question: {}, lastAnswer: {} };
    await prisma.reviewItem.createMany({
      data: [
        { ...error, substage: 'T2.2', target: 'find:note:C', misses: 2, resolvedAt: done },
        { ...error, substage: 'T2.2', target: 'find:allNotes:C', misses: 1 },
        { ...error, substage: 'T3.1', stage: 'T3', target: 'staff:L2', misses: 1 },
        { ...error, substage: 'T3.1', stage: 'T3', target: 'staff:L3', misses: 4 },
        { ...error, substage: 'T2.5', target: 'name:after:E:F', misses: 1 },
      ],
    });

    const file = new URL('../prisma/migrations/20261214170000_variety_in_rounds/migration.sql', import.meta.url);
    const sql = readFileSync(file, 'utf8').replace(/^--.*$/gm, '');
    // one connection: the migration uses a temporary table
    await prisma.$transaction(async (tx) => {
      for (const statement of sql.split(';').filter((x) => x.trim())) await tx.$executeRawUnsafe(statement);
    });

    const rows = await prisma.stageProgress.findMany({ where: { stage: 'T2' }, orderBy: { substage: 'asc' } });
    expect(rows).toMatchObject([
      { substage: 'T2.1', level: 1, goodRounds: 2, completedAt: done },
      { substage: 'T2.2', level: 1, goodRounds: 1, completedAt: null },
      { substage: 'T2.3', level: 3, goodRounds: 1 },
    ]);
    const items = await prisma.reviewItem.findMany({ orderBy: [{ substage: 'asc' }, { target: 'asc' }] });
    expect(items).toMatchObject([
      { target: 'note:C', misses: 3, resolvedAt: null },
      { target: 'name:after:E:F', misses: 1 },
      { target: 'staff:L1', misses: 1 },
      { target: 'staff:L2', misses: 4 },
    ]);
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

    // T2.1 has one level: 2 good rounds on it; the round has a keyboard and no answers in it
    const { round, grade } = await playRound(lia.token, 'T2.1', 8);
    expect(round).toMatchObject({ level: 1, levels: 1 });
    const group = round.questions.find((q: { prompt?: { type: string } }) => q.prompt?.type === 'group');
    expect(group).toMatchObject({ kind: 'find', keyboard: { whiteKeys: 8, labels: false, lit: [] }, taps: 1 });
    const count = round.questions.find((q: { ask?: string }) => q.ask === 'countBlacks');
    expect(count).toMatchObject({ kind: 'keyChoice', choices: ['2', '3'] });
    expect(JSON.stringify(round)).not.toMatch(/correctIndex|targets/);
    expect(grade.trail).toMatchObject({ outcome: 'goodRound', level: 1, goodRounds: 1 });
    const { grade: second } = await playRound(lia.token, 'T2.1', 9);
    expect(second.trail).toMatchObject({ outcome: 'substageDone', nextSubstage: 'T2.2' });

    // every part of T2 can be played, T2.7 (Ouça e responda) too
    const { body: stage } = await get(lia.token, '/trail/stages/T2').expect(200);
    expect(stage.substages.every((s: { playable: boolean }) => s.playable)).toBe(true);
  });

  it('"todos os Dós" of T2.6: ~ with some of them; a key answer has the right shape', async () => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 't8');
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await unlock(teacher, classroomId, { substage: 'T2.6' }).expect(200);
    const prisma = app.get(PrismaService);

    const { body: round } = await post(lia.token, '/trail/rounds', { substage: 'T2.6' }).expect(200);
    const questions = await questionsOf(app, round.sessionId);
    const send = (body: object) => post(lia.token, `/games/sessions/${round.sessionId}/answers`, body);
    const at = questions.findIndex((q) => q.kind === 'find' && q.prompt.type === 'allNotes');
    for (let i = 0; i < at; i++) await send({ position: i, ...answerTo(questions[i]!, true) }).expect(200);
    const targets = (questions[at] as Extract<TrailQuestion, { kind: 'find' }>).targets;
    expect(round.questions[at]).toMatchObject({ prompt: { type: 'allNotes', letter: 'C' }, taps: targets.length });

    const [low] = targets as [number];
    // too few keys, or an option: refused
    await send({ position: at, keys: [low] }).expect(400);
    await send({ position: at, optionIndex: 1 }).expect(400);
    const keys = [low, ...targets.slice(1).map((_, i) => low + 2 + i)];
    const { body: partial } = await send({ position: at, keys }).expect(200);
    expect(partial).toMatchObject({ isCorrect: false, result: 'partial', correctKeys: targets, correctCount: at });
    const stored = await prisma.answer.findFirstOrThrow({ where: { gameSessionsId: round.sessionId, position: at } });
    expect(stored.answer).toEqual({ keys, result: 'partial' });
  });
});
