import {
  T2_FAMILY_COMPETENCIES,
  T2_OBJECTIVE_COMPETENCIES,
  T2_PREPARATORY_FAMILIES,
  activeVersionOf,
} from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GamesService } from '../src/games/games.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { answerRound, answerTo, api, createTestApp, resetDatabase, teacherWithClassroom } from './support/test-app.js';

/**
 * T2 version 2.0, built part by part and switched off for students (`ACTIVE_CONTENT_VERSION.T2`).
 * Competencies by the table approved on 18/12/2026 (docs/implementacao-v2/fase-4-t2.md §1).
 */
describe('stage T2, version 2.0 tried before it is switched on', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(() => resetDatabase(app));
  afterAll(() => app.close());

  it('students still play 1.0', () => expect(activeVersionOf('T2')).toBe('1.0'));

  it.each([
    ['T2.1', 1, 'T2-O01'],
    ['T2.2', 1, 'T2-O02'],
    ['T2.3', 1, 'T2-O03'],
    ['T2.3', 2, 'T2-O04'],
    ['T2.3', 3, 'T2-O05'],
    ['T2.4', 1, 'T2-O06'],
    ['T2.4', 2, 'T2-O07'],
    ['T2.4', 3, 'T2-O08'],
    ['T2.5', 1, 'T2-O09'],
    ['T2.5', 2, 'T2-O10'],
    ['T2.5', 3, 'T2-O11'],
    ['T2.6', 1, 'T2-O12'],
    ['T2.6', 2, 'T2-O13'],
    ['T2.7', 1, 'T2-O14'],
    ['T2.7', 2, 'T2-O15'],
    ['T2.7', 3, 'T2-O16'],
    ['T2.8', 1, 'T2-O17'],
    ['T2.8', 2, 'T2-O18'],
  ] as const)(
    '%s level %i: each answer keeps %s, its family, competencies and modality',
    async (part, level, objective) => {
      const { token, classroomId, teacherId } = await teacherWithClassroom(app, `t2v2-${part}-${level}`);
      const user = { id: teacherId, kind: 'teacher' } as never;
      const round = await app.get(GamesService).openTrialRound(user, classroomId, part, level, 7, '2.0');
      expect(await prisma.gameSession.findUnique({ where: { id: round.sessionId } })).toMatchObject({
        contentVersion: '2.0',
      });
      for (const q of round.questions as unknown as Record<string, unknown>[]) {
        // 8 white keys, no names on them (N1: the keyboard of the lit key); T2.5: names only, no keyboard
        const keys = q.kind === 'name' ? (q.stimulus as Record<string, unknown>) : q;
        if (part === 'T2.8') {
          // a mix of T2.1–T2.7: each question checked at its origin's tests
        } else if (part === 'T2.7') {
          // heard to its end before answering; A5 on 8 white keys, A4 with the bank of the 7 names
          expect(q).toMatchObject({ mustHear: true, sounds: [{ events: expect.any(Array) }] });
          if (q.ask === 'lastKey') expect(q).toMatchObject({ keyboard: { whiteKeys: 8, labels: false } });
          if (q.kind === 'sequence') expect(q).toMatchObject({ notes: [], reusable: true, given: expect.any(String) });
        } else if (part === 'T2.5') expect(keys).not.toHaveProperty('keyboard');
        else expect(keys).toMatchObject({ keyboard: { whiteKeys: part === 'T2.6' ? 15 : 8, labels: false } });
        // a natural note is asked from T2.2 on; T2.1 asks for groups (with their bigger area) and places
        if (q.kind === 'find' && part !== 'T2.8') {
          if (part === 'T2.1') expect(q).not.toHaveProperty('naturalOnly');
          else expect(q).toMatchObject({ naturalOnly: true });
          if ((q.prompt as { type: string }).type === 'group') expect(q).toMatchObject({ groupArea: true });
          else expect(q).not.toHaveProperty('groupArea');
        }
      }
      expect(JSON.stringify(round)).not.toMatch(/correctIndex|"targets"|seed/);

      const grade = await answerRound(app, token, round.sessionId, 10);
      expect(grade).toMatchObject({ finished: true, correctCount: 10 });
      const answers = await prisma.answer.findMany({ where: { gameSessionsId: round.sessionId } });
      expect(answers).toHaveLength(10);
      // N3 of T2.4: localization, kept with its objective of origin, never naming
      const origin = ({ 'T2-O06': 'T2-O03', 'T2-O07': 'T2-O04', 'T2-O08': 'T2-O05' } as Record<string, string>)[
        objective
      ];
      for (const a of answers) {
        // T2.8: every question with its objective of origin (YAML familyOriginOverrides)
        if (part === 'T2.8') expect(a.originObjectiveId).toMatch(/^T2-O(0[1-9]|1[0-6])$/);
        else expect(a.originObjectiveId).toBe(a.family === 'N3' ? origin : null);
        expect(a).toMatchObject({
          objectiveId: objective,
          result: 'correct',
          modality: a.family!.startsWith('A') ? 'auditory' : 'visual',
          // G1–G3 are preparatory evidence of C06, documented; T3's flag (C08 only) is not used
          preparatory: false,
        });
        expect(a.competencies).toEqual(T2_FAMILY_COMPETENCIES[a.family!]);
        // the competency of the objective first; T2.6 may add C06, complementary (R2, R3); T2.7, C06 as the names
        expect(a.competencies[0]).toBe(T2_OBJECTIVE_COMPETENCIES[a.originObjectiveId ?? objective]![0]);
        for (const c of a.competencies.slice(1)) expect(c).toBe('C06');
        if (part === 'T2.1') expect(T2_PREPARATORY_FAMILIES).toContain(a.family);
      }
    },
  );

  it('T2.2: a black key tapped where the Dó is asked is wrong', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't2v2-black');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T2.2', 1, 7, '2.0');
    const questions = round.questions as unknown as { kind: string; prompt?: { type: string } }[];
    const position = questions.findIndex((q) => q.prompt?.type === 'note');
    // the answers come in order: the ones before it right
    if (position > 0) await answerRound(app, token, round.sessionId, position, position);
    // Dó♯4, a black key
    const { body } = await api(app)
      .post(`/games/sessions/${round.sessionId}/answers`)
      .auth(token, { type: 'bearer' })
      .send({ position, keys: [61] })
      .expect(200);
    expect(body).toMatchObject({ isCorrect: false, result: 'wrong' });
  });

  it('every part of T2 has 2.0 now; 1.0 still plays each one, and is the one students get', async () => {
    const { classroomId, teacherId } = await teacherWithClassroom(app, 't2v2-none');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const games = app.get(GamesService);
    for (const part of ['T2.1', 'T2.4', 'T2.8']) {
      const round = await games.openTrialRound(user, classroomId, part, 1, 7);
      expect(await prisma.gameSession.findUnique({ where: { id: round.sessionId } })).toMatchObject({
        contentVersion: '1.0',
      });
    }
    // T1.7 had no 2.0 until phase 5 built it; what is refused now is a level 2.0 does not have (t1-v2)
    await expect(games.openTrialRound(user, classroomId, 'T1.7', 1, 7, '2.0')).resolves.toMatchObject({ levels: 3 });
  });

  it('T2.5 V5: the answer never goes to the screen; a montage half right is ~, the given name not counted', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't2v2-v5');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T2.5', 3, 7, '2.0');
    const questions = round.questions as unknown as Record<string, unknown>[];
    const position = questions.findIndex((q) => q.kind === 'sequence');
    const q = questions[position] as { notes: unknown[]; names: string[]; given: string; places: number };
    // no staff and no notes: only the given name, the way, how many places and the cards
    expect(q).toMatchObject({ notes: [], given: expect.any(String), places: expect.any(Number) });
    expect(['up', 'down']).toContain((q as unknown as { direction: string }).direction);
    expect(q.names).toHaveLength(q.places);
    expect(q.names).not.toContain(q.given);
    if (position > 0) await answerRound(app, token, round.sessionId, position, position);
    // the right order from the stored round, then the last two places swapped
    const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: round.sessionId } });
    const stored = (session.questions as unknown as { question: { answer: string[] } }[])[position]!.question;
    const names = [...stored.answer];
    [names[names.length - 2], names[names.length - 1]] = [names.at(-1)!, names.at(-2)!];
    const { body } = await api(app)
      .post(`/games/sessions/${round.sessionId}/answers`)
      .auth(token, { type: 'bearer' })
      .send({ position, names })
      .expect(200);
    const total = stored.answer.length - 1;
    // 3 places: the one after the given name is right only if there are more than 2 to fill
    expect(body).toMatchObject({ result: total > 2 ? 'partial' : 'wrong', correctNames: stored.answer });
    const answer = await prisma.answer.findFirstOrThrow({ where: { gameSessionsId: round.sessionId, position } });
    expect(answer.components).toEqual({ right: total - 2, total });
    expect(answer).toMatchObject({ family: 'V5', competencies: ['C06'], modality: 'visual' });
  });

  it('T2.6 R3: nothing tells how many; ~ with some and none wrong, ✗ with one wrong; the parts kept apart', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't2v2-r3');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T2.6', 2, 7, '2.0');
    const shown = round.questions as unknown as Record<string, unknown>[];
    const r3 = shown.flatMap((q, i) => (q.multiSelect ? [i] : []));
    expect(r3.length).toBeGreaterThanOrEqual(2);
    for (const i of r3) expect(shown[i]).toMatchObject({ taps: 1, multiSelect: true, prompt: { type: 'allNotes' } });
    const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: round.sessionId } });
    const stored = (session.questions as unknown as { question: { targets: number[] } }[]).map((q) => q.question);
    const send = (position: number, keys: number[]) =>
      api(app)
        .post(`/games/sessions/${round.sessionId}/answers`)
        .auth(token, { type: 'bearer' })
        .send({ position, keys })
        .expect(200);
    const [first, second] = r3 as [number, number];
    if (first > 0) await answerRound(app, token, round.sessionId, first, first);
    const targets = stored[first]!.targets;
    // an empty selection is refused
    await api(app)
      .post(`/games/sessions/${round.sessionId}/answers`)
      .auth(token, { type: 'bearer' })
      .send({ position: first, keys: [] })
      .expect(400);
    expect((await send(first, [targets[0]!])).body).toMatchObject({ result: 'partial', correctKeys: targets });
    expect(
      await prisma.answer.findFirstOrThrow({ where: { gameSessionsId: round.sessionId, position: first } }),
    ).toMatchObject({
      components: { right: 1, missed: targets.length - 1, wrong: 0, total: targets.length },
      family: 'R3',
      competencies: ['C07', 'C06'],
      modality: 'visual',
    });
    // up to the second one, right; then all of them and a wrong key (a semitone below the first: a black key or another name)
    if (second - first > 1) {
      for (let p = first + 1; p < second; p++) {
        const q = stored[p] as unknown as Record<string, unknown>;
        await api(app)
          .post(`/games/sessions/${round.sessionId}/answers`)
          .auth(token, { type: 'bearer' })
          .send({ position: p, ...answerTo(q as never, true) })
          .expect(200);
      }
    }
    const all = stored[second]!.targets;
    expect((await send(second, [...all, all[0]! - 1])).body).toMatchObject({ result: 'wrong' });
    expect(
      await prisma.answer.findFirstOrThrow({ where: { gameSessionsId: round.sessionId, position: second } }),
    ).toMatchObject({
      components: { right: all.length, missed: 0, wrong: 1, total: all.length },
    });
  });

  it('T2.7 A4: the places after the given name graded, a name used twice, the components apart', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't2v2-a4');
    const user = { id: teacherId, kind: 'teacher' } as never;
    const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T2.7', 3, 7, '2.0');
    const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: round.sessionId } });
    const stored = (session.questions as unknown as { question: { kind: string; answer?: string[] } }[]).map(
      (q) => q.question,
    );
    const at = stored.findIndex((q) => q.kind === 'sequence');
    if (at > 0) await answerRound(app, token, round.sessionId, at, at);
    const names = stored[at]!.answer!;
    // the given name, then the 2nd right and the rest all the given name again (a name can repeat)
    const sent = names.map((n, i) => (i <= 1 ? n : names[0]!));
    const body = (
      await api(app)
        .post(`/games/sessions/${round.sessionId}/answers`)
        .auth(token, { type: 'bearer' })
        .send({ position: at, names: sent })
        .expect(200)
    ).body as { result: string };
    const right = names.filter((n, i) => i > 0 && sent[i] === n).length;
    expect(body.result).toBe(right === names.length - 1 ? 'correct' : 'partial');
    expect(
      await prisma.answer.findFirstOrThrow({ where: { gameSessionsId: round.sessionId, position: at } }),
    ).toMatchObject({
      components: { right, total: names.length - 1 },
      family: 'A4',
      competencies: ['C02', 'C06'],
      modality: 'auditory',
    });
  });
  it('T2.7 O15 (review of 20/12): A1 and A3 with 2 or 3 options; an option past the last is refused', async () => {
    const { token, classroomId, teacherId } = await teacherWithClassroom(app, 't2v2-o15');
    const user = { id: teacherId, kind: 'teacher' } as never;
    // a seed whose round has an item of 2 options
    let found: { sessionId: string; at: number; count: number } | undefined;
    for (let seed = 1; seed < 40 && !found; seed++) {
      const round = await app.get(GamesService).openTrialRound(user, classroomId, 'T2.7', 2, seed, '2.0');
      const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: round.sessionId } });
      const stored = (session.questions as unknown as { question: { options: unknown[] } }[]).map((q) => q.question);
      const at = stored.findIndex((q) => q.options.length === 2);
      // the screen gets the same number of options as the stored question
      for (const [i, q] of (round.questions as unknown as { answers: unknown[] }[]).entries()) {
        expect(q.answers).toHaveLength(stored[i]!.options.length);
      }
      if (at >= 0) found = { sessionId: round.sessionId, at, count: 2 };
    }
    expect(found).toBeDefined();
    const { sessionId, at } = found!;
    if (at > 0) await answerRound(app, token, sessionId, at, at);
    await api(app)
      .post(`/games/sessions/${sessionId}/answers`)
      .auth(token, { type: 'bearer' })
      .send({ position: at, optionIndex: 2 })
      .expect(400);
    await api(app)
      .post(`/games/sessions/${sessionId}/answers`)
      .auth(token, { type: 'bearer' })
      .send({ position: at, optionIndex: 1 })
      .expect(200);
  });
});
