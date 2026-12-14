import { readFileSync } from 'node:fs';
import { type TrailQuestion, drawTrailRound } from '@clube/games';
import { midiOf } from '@clube/theory';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { api, createTestApp, joinAsStudent, resetDatabase, teacherWithClassroom } from './support/test-app.js';

describe('T3: the staff', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  const get = (token: string, path: string) => api(app).get(path).auth(token, { type: 'bearer' });
  const post = (token: string, path: string, body: object) =>
    api(app).post(path).auth(token, { type: 'bearer' }).send(body);

  /** A student with one part of T3 open at a level, and a round of it. */
  const openRound = async (substage: string, level: number) => {
    const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, `t3-${substage}-${level}`);
    const lia = await joinAsStudent(app, inviteCode, 'Lia');
    await post(teacher, `/classrooms/${classroomId}/trail/unlock`, { substage }).expect(200);
    await prisma.stageProgress.updateMany({ where: { substage }, data: { level } });
    const { body: round } = await post(lia.token, '/trail/rounds', { substage }).expect(200);
    expect(JSON.stringify(round)).not.toMatch(/correctIndex|targets|seed/);
    const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: round.sessionId } });
    const questions = drawTrailRound(substage, level, session.seed!);
    const answer = (position: number, body: object) =>
      post(lia.token, `/games/sessions/${round.sessionId}/answers`, { position, ...body });
    return { lia, teacher, classroomId, round, questions, answer };
  };

  it('T3.1: words on a staff without a clef; an error goes to the Revisão by part and level', async () => {
    const { lia, round, questions, answer } = await openRound('T3.1', 2);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'staffText' }>;
    expect(round.questions[0]).toEqual({
      kind: 'staffText',
      index: 0,
      ask: 'whichLine',
      clef: false,
      notes: [{ letter: q.notes[0]!.note.letter, accidental: 0, octave: q.notes[0]!.octave }],
      choices: q.options,
    });
    await answer(0, { optionIndex: 4 }).expect(400);
    const { body } = await answer(0, { optionIndex: (q.correctIndex + 1) % 4 }).expect(200);
    expect(body).toMatchObject({ isCorrect: false, correctIndex: q.correctIndex });
    const { body: review } = await get(lia.token, '/review').expect(200);
    expect(review.items).toEqual([expect.objectContaining({ substage: 'T3.1', level: 2, misses: 1 })]);
    const { body: again } = await post(lia.token, '/review/rounds', {}).expect(200);
    expect(again.questions[0]).toMatchObject({ kind: 'staffText', substage: 'T3.1' });
  });

  it('T3.6: the staff note is tapped on the keyboard, octave and all, and counts in the report', async () => {
    const { lia, teacher, classroomId, round, questions, answer } = await openRound('T3.6', 3);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'find' }>;
    if (q.prompt.type !== 'staff') throw new Error('staff prompt');
    expect(round.questions[0]).toMatchObject({
      kind: 'find',
      keyboard: { first: { letter: 'C', octave: 4 }, whiteKeys: 12, lit: [] },
      prompt: { type: 'staff', note: { letter: q.prompt.note.note.letter, octave: q.prompt.note.octave } },
      taps: 1,
    });
    const right = midiOf(q.prompt.note);
    const { body } = await answer(0, { keys: [right + 12] }).expect(200);
    expect(body).toMatchObject({ isCorrect: false, correctKeys: [right] });
    const { body: review } = await get(lia.token, '/review').expect(200);
    expect(review.items[0]).toMatchObject({ substage: 'T3.6', level: null });
    expect(review.items[0].question.prompt.note.letter).toBe(q.prompt.note.note.letter);
    // "Onde a turma trava" reads the note of any staff question
    const stored = await prisma.answer.findFirstOrThrow({ where: { gameSessionsId: round.sessionId } });
    expect(stored.question).toMatchObject({
      note: { letter: q.prompt.note.note.letter, accidental: 0, octave: q.prompt.note.octave },
    });
    await get(teacher, `/classrooms/${classroomId}/weekly-report`).expect(200);
  });

  it('T3.7: the answers are two small staves', async () => {
    const { round, questions, answer } = await openRound('T3.7', 1);
    const [first] = round.questions;
    expect(first).toMatchObject({ kind: 'listen', ask: 'staffMelody' });
    expect(first.answers).toHaveLength(2);
    for (const a of first.answers) {
      expect(a.kind).toBe('staff');
      expect(a.notes.length).toBeGreaterThanOrEqual(3);
      expect(a.notes[0]).toEqual({ letter: expect.any(String), accidental: 0, octave: expect.any(Number) });
    }
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    expect((await answer(0, { optionIndex: q.correctIndex }).expect(200)).body.isCorrect).toBe(true);
  });

  it('the migration: a finished provisional T3 stays finished; an unfinished one starts at T3.1', async () => {
    const { classroomId, inviteCode } = await teacherWithClassroom(app, 't3-migration');
    const done = await joinAsStudent(app, inviteCode, 'Lia');
    const halfway = await joinAsStudent(app, inviteCode, 'Teo');
    const base = { classroomsId: classroomId, stage: 'T3', substage: 'T3.1' };
    const finishedAt = new Date('2026-12-13T12:00:00Z');
    await prisma.stageProgress.createMany({
      data: [
        { ...base, studentId: done.studentId, goodRounds: 2, completedAt: finishedAt, cardSeenAt: finishedAt },
        { ...base, studentId: halfway.studentId, goodRounds: 1, cardSeenAt: finishedAt },
      ],
    });
    const session = { ...base, studentId: halfway.studentId, game: 'lightning', level: 1, seed: 7 };
    const old = await prisma.gameSession.create({ data: { ...session, mode: 'trail', finishedAt } });
    const open = await prisma.gameSession.create({ data: { ...session, mode: 'trail' } });
    const mixed = await prisma.gameSession.create({
      data: {
        ...session,
        mode: 'daily_challenge',
        dailyChallengeDate: new Date('2026-12-13'),
        questions: [{ substage: 'T3.1', level: 1 }],
      },
    });
    await prisma.reviewItem.create({
      data: {
        ...base,
        studentId: halfway.studentId,
        target: 'staff:C5',
        source: 'trail',
        question: {},
        lastAnswer: {},
      },
    });

    const file = new URL('../prisma/migrations/20261214150000_t3_full_stage/migration.sql', import.meta.url);
    const sql = readFileSync(file, 'utf8').replace(/^--.*$/gm, '');
    for (const statement of sql.split(';').filter((s) => s.trim())) await prisma.$executeRawUnsafe(statement);

    const { body: liaTrail } = await get(done.token, '/trail').expect(200);
    expect(liaTrail.stages[2]).toMatchObject({ stage: 'T3', state: 'done', doneCount: 8 });
    const { body: teoTrail } = await get(halfway.token, '/trail/stages/T3').expect(200);
    expect(teoTrail.substages.map((s: { state: string }) => s.state)).toEqual(['open', ...Array(7).fill('locked')]);
    const row = await prisma.stageProgress.findFirstOrThrow({ where: { studentId: halfway.studentId, stage: 'T3' } });
    expect(row).toMatchObject({ level: 1, goodRounds: 0, cardSeenAt: null, completedAt: null });

    const sessionOf = (id: string) => prisma.gameSession.findUniqueOrThrow({ where: { id } });
    expect(await sessionOf(old.id)).toMatchObject({ substage: 'T3.5', level: 2, seed: 7 });
    expect((await sessionOf(mixed.id)).questions).toEqual([{ substage: 'T3.5', level: 1 }]);
    await post(halfway.token, `/games/sessions/${open.id}/answers`, { position: 0, optionIndex: 0 }).expect(409);
    expect(await prisma.reviewItem.findFirstOrThrow()).toMatchObject({ substage: 'T3.5', target: 'staff:C5' });
  });
});
