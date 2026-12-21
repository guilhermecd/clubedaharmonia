import { readFileSync } from 'node:fs';
import type { TrailQuestion } from '@clube/games';
import { midiOf } from '@clube/theory';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  api,
  createTestApp,
  joinAsStudent,
  resetDatabase,
  teacherWithClassroom,
  answerTo,
  questionsOf,
} from './support/test-app.js';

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
    const questions = await questionsOf(app, round.sessionId);
    const answer = (position: number, body: object) =>
      post(lia.token, `/games/sessions/${round.sessionId}/answers`, { position, ...body });
    /** Goes to the first question that fits, answering the ones before it right. */
    const goTo = async (fits: (q: TrailQuestion) => boolean) => {
      const at = questions.findIndex(fits);
      for (let i = 0; i < at; i++) await answer(i, answerTo(questions[i]!, true)).expect(200);
      return at;
    };
    return { lia, teacher, classroomId, round, questions, answer, goTo };
  };

  it('T3.1: words on a staff without a clef; an error goes to the Revisão by part and level', async () => {
    const { lia, round, questions, answer, goTo } = await openRound('T3.1', 1);
    const at = await goTo((x) => x.kind === 'staffText' && x.ask === 'whichLine');
    const q = questions[at] as Extract<TrailQuestion, { kind: 'staffText' }>;
    expect(round.questions[at]).toEqual({
      kind: 'staffText',
      index: at,
      ask: 'whichLine',
      clef: false,
      notes: [{ note: { letter: q.notes[0]!.note.letter, accidental: 0 }, octave: q.notes[0]!.octave }],
      options: q.options,
      // 2.0: a staff without a clef shows places, not pitches: nothing sounds
      silent: true,
    });
    await answer(at, { optionIndex: 4 }).expect(400);
    const { body } = await answer(at, { optionIndex: (q.correctIndex + 1) % 4 }).expect(200);
    expect(body).toMatchObject({ isCorrect: false, correctIndex: q.correctIndex });
    const { body: review } = await get(lia.token, '/review').expect(200);
    expect(review.items).toEqual([expect.objectContaining({ substage: 'T3.1', level: 1, misses: 1 })]);
    const { body: again } = await post(lia.token, '/review/rounds', {}).expect(200);
    expect(again.questions[0]).toMatchObject({ question: { kind: 'staffText' }, substage: 'T3.1' });
  });

  it('two notes on the staff: the place or the note asked goes with the question, never the answer', async () => {
    const places = await openRound('T3.1', 2);
    const at = places.questions.findIndex((q) => q.kind === 'staffText' && q.ask === 'noteAt');
    expect(places.round.questions[at]).toMatchObject({
      place: expect.stringMatching(/^(line|space)\d$/),
      options: ['note1', 'note2'],
    });
    expect(places.round.questions[at].notes).toHaveLength(2);
    const names = await openRound('T3.4', 1);
    const which = names.questions.findIndex((q) => q.kind === 'staffText' && q.ask === 'whichNote');
    expect(names.round.questions[which]).toMatchObject({
      letter: expect.stringMatching(/^[A-G]$/),
      options: ['note1', 'note2'],
    });
    const taps = await openRound('T3.6', 1);
    const pair = taps.questions.findIndex((q) => q.kind === 'find' && q.prompt.type === 'staffPair');
    expect(taps.round.questions[pair].prompt).toEqual({
      type: 'staffPair',
      direction: expect.stringMatching(/^(up|down)$/),
      notes: [
        { note: { letter: expect.any(String), accidental: 0 }, octave: expect.any(Number) },
        { note: { letter: expect.any(String), accidental: 0 }, octave: expect.any(Number) },
      ],
    });
  });

  it('T3.6: the staff note is tapped on the keyboard, octave and all, and counts in the report', async () => {
    const { lia, teacher, classroomId, round, questions, answer, goTo } = await openRound('T3.6', 3);
    const at = await goTo((x) => x.kind === 'find' && x.prompt.type === 'staff');
    const q = questions[at] as Extract<TrailQuestion, { kind: 'find' }>;
    if (q.prompt.type !== 'staff') throw new Error('staff prompt');
    expect(round.questions[at]).toMatchObject({
      kind: 'find',
      keyboard: {
        first: { note: { letter: 'C' }, octave: expect.any(Number) },
        whiteKeys: expect.any(Number),
        lit: [],
      },
      prompt: { type: 'staff', note: { note: { letter: q.prompt.note.note.letter }, octave: q.prompt.note.octave } },
      taps: 1,
    });
    const right = midiOf(q.prompt.note);
    const { body } = await answer(at, { keys: [right + 12] }).expect(200);
    expect(body).toMatchObject({ isCorrect: false, correctKeys: [right] });
    const { body: review } = await get(lia.token, '/review').expect(200);
    expect(review.items[0]).toMatchObject({ substage: 'T3.6', level: null });
    expect(review.items[0].question.prompt.note.note.letter).toBe(q.prompt.note.note.letter);
    // "Onde a turma trava" reads the note of any staff question
    const stored = await prisma.answer.findFirstOrThrow({ where: { gameSessionsId: round.sessionId, position: at } });
    expect(stored.question).toMatchObject({
      note: { letter: q.prompt.note.note.letter, accidental: 0, octave: q.prompt.note.octave },
    });
    await get(teacher, `/classrooms/${classroomId}/weekly-report`).expect(200);
  });

  it('T3.7: the answers are two small staves', async () => {
    const { round, questions, answer, goTo } = await openRound('T3.7', 1);
    // the 2.0 mixes its families in any order: the first melody with two staves to choose from
    const at = await goTo((q) => q.kind === 'listen' && q.prompt === 'staffMelody');
    expect(at).toBeGreaterThanOrEqual(0);
    const first = round.questions[at];
    expect(first).toMatchObject({ kind: 'listen', prompt: 'staffMelody' });
    expect(first.options).toHaveLength(2);
    for (const a of first.options) {
      expect(a.kind).toBe('staff');
      expect(a.value.length).toBeGreaterThanOrEqual(3);
      expect(a.value[0]).toEqual({ note: { letter: expect.any(String), accidental: 0 }, octave: expect.any(Number) });
    }
    const q = questions[at] as Extract<TrailQuestion, { kind: 'listen' }>;
    expect((await answer(at, { optionIndex: q.correctIndex }).expect(200)).body.isCorrect).toBe(true);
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
