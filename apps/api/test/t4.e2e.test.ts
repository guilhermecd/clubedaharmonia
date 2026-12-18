import {
  type FindQuestion,
  type PairsQuestion,
  type PlaceQuestion,
  type SequenceQuestion,
  type Stage,
  type TrailQuestion,
  T3,
  T4,
  TRAIL,
  drawTrailRound,
  levelSpecV2,
  T4_OBJECTIVE_COMPETENCIES,
} from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { afterAll, beforeAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { GamesService } from '../src/games/games.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  answerRound,
  answerTo,
  api,
  createTestApp,
  joinAsStudent,
  resetDatabase,
  teacherWithClassroom,
} from './support/test-app.js';

describe('stage T4', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(() => resetDatabase(app));
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => app.close());

  const preview = () => {
    const config = app.get(ConfigService);
    const get = config.get.bind(config) as (key: string, options?: object) => unknown;
    vi.spyOn(config, 'get').mockImplementation(((key: string, options?: object) =>
      key === 'PREVIEW_PARTS' ? true : get(key, options)) as never);
  };
  const tryPart = (token: string, classroomId: string, substage: string, level = 1) =>
    api(app)
      .post(`/classrooms/${classroomId}/trail/trial-rounds`)
      .auth(token, { type: 'bearer' })
      .send({ substage, level });

  describe('a stage being built (T4 before it opened, or closed again)', () => {
    const open = TRAIL[3]!;
    const stages = TRAIL as Stage[];
    const ready = T4.substages.map((s) => s.assetsReady);
    const setReady = (value: (i: number) => boolean) =>
      T4.substages.forEach((s, i) => Object.assign(s, { assetsReady: value(i) }));
    beforeEach(() => {
      stages[3] = { id: 'T4', block: 'A', games: [], substages: [] };
      setReady(() => false);
    });
    afterEach(() => {
      stages[3] = open;
      setReady((i) => ready[i]!);
    });

    it('is closed to the class, the student and the teacher', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'p1');
      const student = await joinAsStudent(app, inviteCode, 'Lia');
      await tryPart(token, classroomId, 'T4.1').expect(409);
      await api(app)
        .put(`/classrooms/${classroomId}/trail/released`)
        .auth(token, { type: 'bearer' })
        .send({ substages: ['T4.1'], released: true })
        .expect(400);
      const round = await api(app)
        .post('/trail/rounds')
        .auth(student.token, { type: 'bearer' })
        .send({ substage: 'T4.1', cardSeen: true });
      expect(round.status).toBeGreaterThanOrEqual(400);
    });

    it('with the preview on, a teacher can try it', async () => {
      preview();
      const { token, classroomId } = await teacherWithClassroom(app, 'p0');
      await tryPart(token, classroomId, 'T4.1').expect(200);
    });

    it('who played it before it closed again still opens the map', async () => {
      const { token: teacher, classroomId, inviteCode } = await teacherWithClassroom(app, 'p16');
      const { token, studentId } = await joinAsStudent(app, inviteCode, 'Lia');
      await prisma.stageProgress.create({
        data: { studentId, classroomsId: classroomId, stage: 'T4', substage: 'T4.1' },
      });
      await api(app).get('/trail').auth(token, { type: 'bearer' }).expect(200);
      await api(app).get('/practice').auth(token, { type: 'bearer' }).expect(200);
      await api(app).get(`/classrooms/${classroomId}/trail`).auth(teacher, { type: 'bearer' }).expect(200);
    });
  });

  it('a teacher tries every part, and no answer is sent', async () => {
    const { token, classroomId } = await teacherWithClassroom(app, 'p2');
    const ready = ['T4.1', 'T4.2', 'T4.3', 'T4.4', 'T4.5', 'T4.6', 'T4.7', 'T4.8', 'T4.9'].map(
      (part) => [part, 1] as const,
    );
    for (const [part, level] of [...ready, ['T4.5', 2] as const, ['T4.7', 2] as const, ['T4.9', 2] as const]) {
      const { body } = await tryPart(token, classroomId, part, level).expect(200);
      expect(body.questions).toHaveLength(10);
      expect(JSON.stringify(body)).not.toMatch(/correctIndex|targets|matches|"answer"|seed/);
    }
  });

  describe('version 2.0, tried before it is switched on', () => {
    it.each([
      ['T4.1', 1, 'T4-O01'],
      ['T4.2', 1, 'T4-O02'],
      ['T4.2', 2, 'T4-O03'],
      ['T4.3', 1, 'T4-O04'],
      ['T4.4', 1, 'T4-O05'],
      ['T4.5', 1, 'T4-O06'],
      ['T4.5', 2, 'T4-O07'],
      ['T4.6', 1, 'T4-O08'],
      ['T4.6', 2, 'T4-O09'],
      ['T4.7', 1, 'T4-O10'],
      ['T4.7', 2, 'T4-O11'],
      ['T4.8', 1, 'T4-O12'],
      ['T4.9', 1, 'T4-O13'],
      ['T4.9', 2, 'T4-O14'],
    ] as const)(
      '%s level %i: the round is of 2.0 and each answer keeps %s and its family',
      async (part, level, objective) => {
        const { token, classroomId, teacherId } = await teacherWithClassroom(app, `v2-${part}-${level}`);
        const user = { id: teacherId, kind: 'teacher' } as never;
        const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, 11, '2.0');
        expect(await prisma.gameSession.findUnique({ where: { id: round.sessionId } })).toMatchObject({
          contentVersion: '2.0',
        });
        const grade = await answerRound(app, token, round.sessionId, 10);
        expect(grade).toMatchObject({ finished: true, correctCount: 10 });
        const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId } });
        expect(answers).toHaveLength(10);
        for (const a of answers) {
          expect(a).toMatchObject({ objectiveId: objective, result: 'correct' });
          // a review keeps the objective each question comes from
          if (part === 'T4.9') expect(a.originObjectiveId).toMatch(/^T4-O(0\d|1[0-2])$/);
          else expect(a.originObjectiveId).toBeNull();
          expect(a.family).toMatch(/^[A-Z]+(-[A-Z]+)?$/);
          // each family its own competencies (table of 18/12), always inside the objective's (in a
          // review, the objective of origin's)
          const spec = levelSpecV2(part, level)!;
          const listed = a.originObjectiveId
            ? T4_OBJECTIVE_COMPETENCIES[a.originObjectiveId]!
            : spec.objectiveCompetencies;
          expect(a.competencies).toEqual(expect.arrayContaining([...spec.evidencedByAll]));
          for (const c of a.competencies) expect(listed).toContain(c);
          expect(a.competencies.length).toBeGreaterThan(0);
          // by ear only in T4.8
          expect(a.modality).toBe(part === 'T4.8' || ['AP', 'PA', 'AR'].includes(a.family!) ? 'auditory' : 'visual');
          const question = a.question as { kind: string; targets?: number[] };
          if (question.kind === 'keySequence') {
            const total = question.targets!.length;
            expect(a.components).toEqual({ right: total, named: total, total });
          } else {
            expect(a.components).toBeNull();
          }
        }
      },
    );

    it('every part of T4 is built in 2.0; a level the part does not have is refused', async () => {
      const { classroomId, teacherId } = await teacherWithClassroom(app, 'v2-none');
      const user = { id: teacherId, kind: 'teacher' } as never;
      await expect(app.get(GamesService).openTrialRound(user, classroomId, 'T4.8', 2, 11, '2.0')).rejects.toThrow(
        /has 1 level/,
      );
    });

    it('the route refuses another version where parts cannot be previewed', async () => {
      const { token, classroomId } = await teacherWithClassroom(app, 'v2-route');
      await api(app)
        .post(`/classrooms/${classroomId}/trail/trial-rounds`)
        .auth(token, { type: 'bearer' })
        .send({ substage: 'T4.1', level: 1, contentVersion: '2.0' })
        .expect(403);
    });
  });

  it('"Qual Ã© a clave?" goes without the clef, and the answer is told only after it', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 'p3');
    const seed = Array.from({ length: 500 }, (_, i) => i + 1).find((s) => {
      const q = drawTrailRound('T4.1', 1, s)[0]!;
      return q.kind === 'staffText' && q.ask === 'whichClef' && q.options[q.correctIndex] === 'bass';
    })!;
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T4.1', 1, seed);
    const question = round.questions[0]!;
    expect(question).toMatchObject({ ask: 'whichClef', clef: false, choices: ['treble', 'bass'] });
    expect(question).not.toHaveProperty('clefSign');
    const { body } = await api(app)
      .post(`/games/sessions/${round.sessionId}/answers`)
      .auth(token, { type: 'bearer' })
      .send({ position: 0, optionIndex: 1 })
      .expect(200);
    expect(body).toMatchObject({ isCorrect: true, correctIndex: 1 });
  });

  it('Ache o erro: 4 cards, not told which is wrong; the answer is the card, about its note', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 'p5');
    const seed = Array.from({ length: 500 }, (_, i) => i + 1).find(
      (s) => drawTrailRound('T4.4', 1, s)[0]!.kind === 'spot',
    )!;
    const drawn = drawTrailRound('T4.4', 1, seed)[0]!;
    if (drawn.kind !== 'spot') throw new Error('spot');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T4.4', 1, seed);
    expect(round.questions[0]).toMatchObject({ kind: 'spot', clefSign: 'bass' });
    expect(round.questions[0]!.cards).toHaveLength(4);
    expect(round.questions[0]).not.toHaveProperty('correctIndex');
    const answer = (optionIndex: number) =>
      api(app)
        .post(`/games/sessions/${round.sessionId}/answers`)
        .auth(token, { type: 'bearer' })
        .send({ position: 0, optionIndex });
    const { body } = await answer((drawn.correctIndex + 1) % 4).expect(200);
    expect(body).toMatchObject({ isCorrect: false, result: 'wrong', correctIndex: drawn.correctIndex });
    const stored = await prisma.answer.findFirstOrThrow({ where: { gameSessionsId: round.sessionId } });
    const { note } = drawn.options[drawn.correctIndex]!;
    expect((stored.question as { note: object }).note).toMatchObject({
      ...note.note,
      octave: note.octave,
      clef: 'bass',
    });
  });

  /** A trial round whose first question is the one wanted, and a way to answer it. */
  const openAt = async (name: string, part: string, level: number, wanted: (q: TrailQuestion) => boolean) => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, name);
    const seed = Array.from({ length: 500 }, (_, i) => i + 1).find((s) => wanted(drawTrailRound(part, level, s)[0]!))!;
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, seed);
    const answer = (body: object) =>
      api(app)
        .post(`/games/sessions/${round.sessionId}/answers`)
        .auth(token, { type: 'bearer' })
        .send({ position: 0, ...body });
    const stored = async () => {
      const row = await prisma.answer.findFirstOrThrow({ where: { gameSessionsId: round.sessionId } });
      return { answer: row.answer, note: (row.question as { note: object }).note };
    };
    return { drawn: drawTrailRound(part, level, seed)[0]!, question: round.questions[0]!, answer, stored };
  };

  it('Pares, level 2: the same 3 notes on the other clef, and the answer is the pairs', async () => {
    const { drawn, question, answer, stored } = await openAt('p8', 'T4.5', 2, (q) => q.kind === 'pairs');
    if (drawn.kind !== 'pairs') throw new Error('pairs');
    expect(question).toMatchObject({ kind: 'pairs', names: [] });
    expect(question.partners!.map((card) => card.clefSign)).toEqual(['bass', 'bass', 'bass']);
    const { body } = await answer(answerTo(drawn, false)).expect(200);
    expect(body).toMatchObject({ isCorrect: false, correctPairs: drawn.matches });
    expect((await stored()).note).toMatchObject({ letter: drawn.cards[0]!.note.note.letter });
  });

  it('"Qual pauta mostra a mesma nota?" and the two clefs compared', async () => {
    const same = await openAt('p9', 'T4.5', 2, (q) => q.kind === 'sameNote');
    expect(same.question.staves).toHaveLength(2);
    const { body } = await same.answer(answerTo(same.drawn, true)).expect(200);
    expect(body).toMatchObject({ isCorrect: true });
    const compared = await openAt('p10', 'T4.5', 2, (q) => q.kind === 'staffText');
    expect(compared.question).toMatchObject({ ask: 'compareClefs', choices: ['same', 'lower', 'higher'] });
  });

  it('T4.8: the cards have stems, and nothing says which one is wrong', async () => {
    const { drawn, question, answer } = await openAt('p11', 'T4.8', 1, (q) => q.kind === 'stemSpot');
    expect(question.stemCards).toHaveLength(4);
    expect(Object.keys(question).sort()).toEqual(['index', 'kind', 'stemCards']);
    const { body } = await answer(answerTo(drawn, false)).expect(200);
    expect(body).toMatchObject({ isCorrect: false, result: 'wrong' });
    const side = await openAt('p12', 'T4.8', 1, (q) => q.kind === 'staffText' && q.ask === 'stemSide');
    expect(side.question).toMatchObject({ choices: ['left', 'right'] });
    expect(side.question.direction).toMatch(/up|down/);
  });

  it('Ponha na pauta: the answer is a place; the right name in another octave is ~ and does not count', async () => {
    const { drawn, question, answer, stored } = await openAt(
      'p6',
      'T4.6',
      2,
      (q) => q.kind === 'place' && q.prompt.type === 'note' && q.prompt.side === 'above' && q.clefSign === 'bass',
    );
    const [step] = (drawn as PlaceQuestion).targets as [number];
    expect(question).toMatchObject({ kind: 'place', clefSign: 'bass', write: { type: 'note', side: 'above' } });
    expect(question).not.toHaveProperty('targets');
    await answer({ step: 13 }).expect(400);
    await answer({ optionIndex: 0 }).expect(400);
    const { body } = await answer({ step: step - 7 }).expect(200);
    expect(body).toMatchObject({ isCorrect: false, result: 'partial', correctSteps: [step], correctCount: 0 });
    expect(await stored()).toMatchObject({
      answer: { step: step - 7, result: 'partial' },
      note: { letter: question.write!.letter, clef: 'bass' },
    });
  });

  it('Pares: the answer is the name of each card; 1 pair right is ~, about the first note missed', async () => {
    const { drawn, question, answer, stored } = await openAt('p7', 'T4.5', 1, (q) => q.kind === 'pairs');
    const { matches, cards } = drawn as PairsQuestion;
    expect(question.pairCards).toHaveLength(3);
    expect(question.names).toHaveLength(3);
    expect(question).not.toHaveProperty('matches');
    await answer({ pairs: [0, 0, 1] }).expect(400);
    await answer({ pairs: [0, 1] }).expect(400);
    const pairs = [matches[0], matches[2], matches[1]];
    const { body } = await answer({ pairs }).expect(200);
    expect(body).toMatchObject({ isCorrect: false, result: 'partial', correctPairs: matches });
    const { note, clefSign } = cards[1]!;
    expect(await stored()).toMatchObject({
      answer: { pairs },
      note: { ...note.note, octave: note.octave, ...(clefSign ? { clef: clefSign } : {}) },
    });
  });

  it.each([
    ['T4.5', 'pairs'],
    ['T4.6', 'place'],
    ['T4.7', 'sequence'],
    ['T4.7', 'find'],
  ])('%s: a right answer counts', async (part, kind) => {
    const { drawn, answer } = await openAt(`p8-${kind}`, part, 1, (q) => q.kind === kind);
    const { body } = await answer(answerTo(drawn, true)).expect(200);
    expect(body).toMatchObject({ isCorrect: true, result: 'correct', correctCount: 1 });
  });

  it('a note read on the bass clef is recorded with its clef; on the treble clef, as before', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 'p4');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const recorded = async (part: string) => {
      const seed = Array.from({ length: 500 }, (_, i) => i + 1).find(
        (s) => drawTrailRound(part, 1, s)[0]!.kind === 'staff',
      )!;
      const round = await app.get(GamesService).openTrialRound(user, classroomId, part, 1, seed);
      await api(app)
        .post(`/games/sessions/${round.sessionId}/answers`)
        .auth(token, { type: 'bearer' })
        .send({ position: 0, optionIndex: 0 })
        .expect(200);
      const answer = await prisma.answer.findFirstOrThrow({ where: { gameSessionsId: round.sessionId } });
      return (answer.question as { note: object }).note;
    };
    expect(await recorded('T4.2')).toMatchObject({ clef: 'bass' });
    expect(await recorded('T4.3')).not.toHaveProperty('clef');
  });

  it('Monte a sequÃªncia: the answer is the names in order; half of them right is ~, about the first note missed', async () => {
    const { drawn, question, answer, stored } = await openAt('p10', 'T4.7', 1, (q) => q.kind === 'sequence');
    const { notes, cards, answer: names } = drawn as SequenceQuestion;
    expect(question).toMatchObject({ kind: 'sequence', clefSign: 'bass', names: cards });
    expect(question.notes).toHaveLength(3);
    expect(question).not.toHaveProperty('answer');
    await answer({ names: names.slice(0, 2) }).expect(400);
    await answer({ names: [names[0], names[0], names[1]] }).expect(400);
    await answer({ names: [names[0], names[1], 'H'] }).expect(400);
    const given = [names[0], cards.find((c) => !names.includes(c)), names[2]];
    const { body } = await answer({ names: given }).expect(200);
    expect(body).toMatchObject({ isCorrect: false, result: 'partial', correctCount: 0, correctNames: names });
    const note = notes[1]!;
    expect(await stored()).toMatchObject({
      answer: { names: given },
      note: { ...note.note, octave: note.octave, clef: 'bass' },
    });
  });

  it('T4.7, level 1: either FÃ¡ is right', async () => {
    const { drawn, question, answer } = await openAt(
      'p11',
      'T4.7',
      1,
      (q) => q.kind === 'find' && q.targets.length === 2,
    );
    expect(question).toMatchObject({ kind: 'find', taps: 1, prompt: { clefSign: 'bass' } });
    const low = Math.min(...(drawn as FindQuestion).targets);
    const { body } = await answer({ keys: [low] }).expect(200);
    expect(body).toMatchObject({ isCorrect: true, correctKeys: [low] });
  });

  describe('open to everybody', () => {
    const stageOf = async (token: string, stage: string) =>
      (await api(app).get(`/trail/stages/${stage}`).auth(token, { type: 'bearer' }).expect(200)).body as {
        state: string;
        substages: { substage: string; state: string }[];
      };
    const finishT3 = (studentId: string, classroomsId: string) =>
      prisma.stageProgress.createMany({
        data: T3.substages.map((s) => ({
          studentId,
          classroomsId,
          stage: 'T3',
          substage: s.id,
          completedAt: new Date(),
        })),
      });

    it('starts closed for the classes; who finished the T3 before has the T4.1, the others do not', async () => {
      const { classroomId, inviteCode } = await teacherWithClassroom(app, 'p12');
      const lia = await joinAsStudent(app, inviteCode, 'Lia');
      const rui = await joinAsStudent(app, inviteCode, 'Rui');
      await finishT3(lia.studentId, classroomId);
      expect(await prisma.trailRelease.count()).toBe(0);
      const mine = await stageOf(lia.token, 'T4');
      expect(mine.state).toBe('open');
      expect(mine.substages.filter((s) => s.state === 'open').map((s) => s.substage)).toEqual(['T4.1']);
      expect((await stageOf(rui.token, 'T4')).state).toBe('locked');
    });

    it('the teacher releases a part, gives it as an assignment and tries it', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'p13');
      const student = await joinAsStudent(app, inviteCode, 'Lia');
      await api(app)
        .put(`/classrooms/${classroomId}/trail/released`)
        .auth(token, { type: 'bearer' })
        .send({ substages: ['T4.7'], released: true })
        .expect(200);
      expect((await stageOf(student.token, 'T4')).substages[6]!.state).toBe('open');
      await tryPart(token, classroomId, 'T4.9', 2).expect(200);
      const { body } = await api(app)
        .get(`/classrooms/${classroomId}/trail`)
        .auth(token, { type: 'bearer' })
        .expect(200);
      expect(body.stages[3].parts).toHaveLength(9);
    });

    it('the 3rd good round of T4.9, at level 2, finishes the stage', async () => {
      const { classroomId, inviteCode } = await teacherWithClassroom(app, 'p15');
      const { token, studentId } = await joinAsStudent(app, inviteCode, 'Lia');
      const of = { studentId, classroomsId: classroomId, stage: 'T4' };
      await prisma.stageProgress.createMany({
        data: T4.substages.map((s) => ({ ...of, substage: s.id, completedAt: s.id === 'T4.9' ? null : new Date() })),
      });
      const play = async (right: number) => {
        const round = await api(app)
          .post('/trail/rounds')
          .auth(token, { type: 'bearer' })
          .send({ substage: 'T4.9' })
          .expect(200);
        return (await answerRound(app, token, round.body.sessionId, right)).trail;
      };
      expect(await play(8)).toMatchObject({ outcome: 'levelUp' });
      await play(8);
      await play(10);
      // 7 right: stays, and loses nothing
      await play(7);
      expect((await stageOf(token, 'T4')).state).not.toBe('done');
      expect(await play(8)).toMatchObject({
        outcome: 'stageDone',
        stage: 'T4',
        nextStage: 'T5',
        nextStageReady: false,
      });
      expect((await stageOf(token, 'T4')).state).toBe('done');
    });

    it('Treino livre has the new games, with 10 questions of the one chosen', async () => {
      const { token, classroomId, inviteCode } = await teacherWithClassroom(app, 'p14');
      const student = await joinAsStudent(app, inviteCode, 'Lia');
      await api(app)
        .put(`/classrooms/${classroomId}/trail/released`)
        .auth(token, { type: 'bearer' })
        .send({ substages: ['T4.5', 'T4.7'], released: true })
        .expect(200);
      const { body } = await api(app).get('/practice').auth(student.token, { type: 'bearer' }).expect(200);
      const games = (stage: number) =>
        Object.fromEntries(
          body.stages[stage].games.map((g: { game: string; blocked: string | null }) => [g.game, g.blocked]),
        );
      expect(games(3)).toEqual({
        find: null,
        lightning: null,
        listen: 'notInStage',
        spot: 'notOpenYet',
        pairs: null,
        place: 'notOpenYet',
        sequence: null,
      });
      expect(games(0)).toMatchObject({ spot: 'notInStage', sequence: 'notInStage' });
      for (const game of ['pairs', 'sequence']) {
        const round = await api(app)
          .post('/practice/rounds')
          .auth(student.token, { type: 'bearer' })
          .send({ stage: 'T4', game })
          .expect(200);
        const kinds = round.body.questions.map(
          (q: { question?: { kind: string }; kind?: string }) => q.question?.kind ?? q.kind,
        );
        expect(kinds).toEqual(Array(10).fill(game));
      }
    });
  });
});
