import 'reflect-metadata';
import {
  type StageAvailability,
  type StageId,
  type TrailAnswer,
  type TrailQuestion,
  fillExample,
  hasOptions,
  rightAnswerOf,
  scaleItemKey,
  trailFor,
} from '@clube/games';
import { belongsToMajor } from '@clube/theory';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { vi } from 'vitest';
import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { setupApp } from '../../src/setup-app.js';
import { AUTHORIZED_LIST } from '../../src/trail/stage-catalog.js';

/**
 * The stages these tests authorize: a partial opening, fixed here so that the tests never depend on
 * what the owner authorized for production (`AUTHORIZED_STAGES`). `availability.e2e.test.ts` tries
 * the real list, none, others, and every stage as in homologação.
 */
export const OPEN_STAGES: readonly StageId[] = ['T1', 'T2', 'T3', 'T4'];
export const OPEN_TRAIL = trailFor(OPEN_STAGES);

/** The API as it runs, with the policy of `.env.test` (`authorized`) opening `authorized`. */
export async function createTestApp(authorized: readonly StageId[] = OPEN_STAGES): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(AUTHORIZED_LIST)
    .useValue(authorized)
    .compile();
  const app = moduleRef.createNestApplication();
  setupApp(app);
  await app.init();
  return app;
}

/** Empties every table of the test database. */
export async function resetDatabase(app: INestApplication): Promise<void> {
  const prisma = app.get(PrismaService);
  await prisma.$executeRawUnsafe(
    'truncate table review_items, answers, game_sessions, stage_progress, trail_releases, assignments_has_users, assignments, enrollments, classrooms, schools_has_users, schools, users cascade',
  );
}

export function api(app: INestApplication) {
  return request(app.getHttpServer());
}

/** Creates a teacher with a school and a classroom. Returns their tokens and ids. */
export async function teacherWithClassroom(app: INestApplication, prefix: string) {
  const teacher = await api(app)
    .post('/auth/teachers/register')
    .send({ name: `Teacher ${prefix}`, email: `${prefix}@test.local`, password: 'long password' })
    .expect(201);
  const token: string = teacher.body.accessToken;
  const school = await api(app)
    .post('/schools')
    .auth(token, { type: 'bearer' })
    .send({ name: `School ${prefix}` })
    .expect(201);
  const classroom = await api(app)
    .post('/classrooms')
    .auth(token, { type: 'bearer' })
    .send({ schoolId: school.body.id, name: `Class ${prefix}` })
    .expect(201);
  return {
    token,
    teacherId: teacher.body.user.id as string,
    schoolId: school.body.id as string,
    classroomId: classroom.body.id as string,
    inviteCode: classroom.body.inviteCode as string,
  };
}

export async function joinAsStudent(app: INestApplication, inviteCode: string, nickname: string, pin = '1234') {
  const response = await api(app).post('/auth/students/join').send({ inviteCode, nickname, pin }).expect(201);
  return { token: response.body.accessToken as string, studentId: response.body.user.id as string };
}

/** Opens a part of the trail for the whole class, as its teacher. */
export async function openPart(app: INestApplication, token: string, classroomId: string, substage: string) {
  await api(app)
    .post(`/classrooms/${classroomId}/trail/unlock`)
    .auth(token, { type: 'bearer' })
    .send({ substage })
    .expect(200);
}

/** The questions of a round with their answers, which only the database has. */
export async function questionsOf(app: INestApplication, sessionId: string): Promise<TrailQuestion[]> {
  const session = await app.get(PrismaService).gameSession.findUniqueOrThrow({ where: { id: sessionId } });
  return (session.questions as unknown as { question: TrailQuestion }[]).map((q) => q.question);
}

/** The body of a right (or wrong) answer to a question. */
export function answerTo(q: TrailQuestion, right: boolean): TrailAnswer {
  // T1 v2.0 (X2): the two, or the one left out with one of them (~, never ✓)
  if (q.kind === 'listen' && q.correctSet) {
    const out = [0, 1, 2].find((i) => !q.correctSet!.includes(i))!;
    return { optionIndexes: right ? [...q.correctSet] : [out, q.correctSet[0]!] };
  }
  // T9 (AC05): every affected note, or one note it does not alter
  if (q.kind === 'pitch' && q.correctSet) {
    const out = q.options.findIndex((_, i) => !q.correctSet!.includes(i));
    return { optionIndexes: right ? [...q.correctSet] : [out] };
  }
  if (hasOptions(q)) return { optionIndex: right ? q.correctIndex : (q.correctIndex + 1) % q.options.length };
  // T9 (AC31–AC36): the key signature, or an empty one where signs are asked (a sign where none is)
  if (q.kind === 'keySignature') {
    if (right) return rightAnswerOf(q);
    return { keySigns: q.answer.length === 0 ? [{ sign: 'sharp', step: 4 }] : [] };
  }
  if (q.kind === 'keyPairs') return { pairs: right ? q.matches : [...q.matches.slice(1), q.matches[0]!] };
  // T12 (TR43): the two notes over the root, or the same places with other signs
  if (q.kind === 'place' && q.prompt.type === 'chord') {
    const { notes } = rightAnswerOf(q) as Extract<TrailAnswer, { notes: unknown }>;
    return { notes: right ? notes : notes.map((n) => ({ ...n, sign: n.sign === 'sharp' ? 'flat' : 'sharp' })) };
  }
  // T9 (AC45): every place, or every place one step off
  if (q.kind === 'place' && q.prompt.type === 'row') {
    return { steps: right ? [...q.targets] : q.targets.map((s) => (s < q.maxStep ? s + 1 : s - 1)) };
  }
  // T7 (P4) and T8 (EM40, EM46): the place and the sign asked for, or the sign asked for far from its place
  if (q.kind === 'place' && q.signs) {
    const [step] = q.targets as [number];
    const sign = q.prompt.type === 'spelled' ? q.prompt.sign : q.targetSign!;
    return { step: right ? step : step - q.minStep > 3 ? q.minStep : q.maxStep, sign };
  }
  if (q.kind === 'place') {
    const [step] = q.targets as [number];
    return { step: right ? step : step === q.maxStep ? step - 1 : step + 1 };
  }
  // T7.10: each place with the card of the next one (no place right)
  if (q.kind === 'pathSequence')
    return { order: right ? [...q.answer] : q.answer.map((_, i) => q.answer[(i + 1) % q.answer.length]!) };
  if (q.kind === 'pairs' || q.kind === 'rhythmPairs' || q.kind === 'notePairs') {
    return { pairs: right ? q.matches : [...q.matches.slice(1), q.matches[0]!] };
  }
  // T5: a way to fill the length, or the longest piece in every place (always too long, and no rest)
  if (q.kind === 'fill') return { order: right ? fillExample(q) : Array.from({ length: q.pieces }, () => 0) };
  // T5: the cards heard, or each place with the next card (no place right)
  if (q.kind === 'rhythmSequence')
    return { order: right ? [...q.answer] : q.answer.map((a) => (a + 1) % q.cards.length) };
  if (q.kind === 'sequence') return { names: right ? q.answer : [...q.answer.slice(1), q.answer[0]!] };
  // a semitone below each key: never the key, never its name
  if (q.kind === 'keySequence') return { keys: right ? [...q.targets] : q.targets.map((key) => key - 1) };
  // T1 v2.0: every place wrong (a path: each arrow turned; an order: each card moved one place)
  if (q.kind === 'soundSequence') {
    if (right) return { order: [...q.answer] };
    return { order: q.answer.map((a, i) => (q.ask === 'path' ? (a + 1) % 3 : q.answer[(i + 1) % q.places]!)) };
  }
  // T8: every place with an item that is not its own (EM61: a name outside the scale)
  if (q.kind === 'scaleSequence') return { order: right ? [...q.answer] : wrongScaleOrder(q) };
  // T7.10 and T8 (pitch_path): the lit key again and again: every step of size 0, none right
  if ((q.prompt.type === 'path' || q.prompt.type === 'scalePath') && !right) {
    return { keys: q.targets.map(() => q.keyboard.lit.at(-1)!) };
  }
  // T2 v2.0 (R3): every key asked for
  // T12 (TR54): one key of each note, in any octave
  if (right) return q.multiSelect ? rightAnswerOf(q) : { keys: q.targets.slice(0, q.taps) };
  // a key that is not an answer: one semitone below the lowest target is never one
  return { keys: Array.from({ length: q.taps }, () => Math.min(...q.targets) - 1) };
}

/**
 * T8: a bank item for each place, never the right one there (each card once unless reusable).
 * When the cards left are all right there (the last places of a small bank), any free card: the
 * places before are already wrong, so the answer is never ✓.
 */
function wrongScaleOrder(q: Extract<TrailQuestion, { kind: 'scaleSequence' }>): number[] {
  const used = new Set<number>();
  const free = (i: number) => q.reusable || !used.has(i);
  return q.answer.map((card) => {
    const rightKey = scaleItemKey(q.bank[card]!);
    let pick = q.bank.findIndex((item, i) => {
      if (scaleItemKey(item) === rightKey || !free(i)) return false;
      // a melody: only names outside the scale fail every condition
      return q.ask !== 'melody' || !inScaleItem(q, i);
    });
    if (pick < 0) pick = q.bank.findIndex((_, i) => free(i));
    used.add(pick);
    return pick;
  });
}

/** True when a bank name belongs to the scale of the question (EM61). */
const inScaleItem = (q: Extract<TrailQuestion, { kind: 'scaleSequence' }>, i: number) => {
  const item = q.bank[i]!;
  const tonic = q.scale!;
  return (
    item.kind === 'name' &&
    belongsToMajor(
      { letter: tonic.letter, accidental: tonic.sign === 'flat' ? -1 : tonic.sign === 'sharp' ? 1 : 0 },
      item.note.note,
    )
  );
};

/** Answers an open round: the first `right` ones right, the rest wrong; stops after `count`. Returns the last grade. */
export async function answerRound(app: INestApplication, token: string, sessionId: string, right: number, count = 10) {
  const questions = await questionsOf(app, sessionId);
  let last: { body: Record<string, unknown> } = { body: {} };
  for (let position = 0; position < count; position++) {
    last = await api(app)
      .post(`/games/sessions/${sessionId}/answers`)
      .auth(token, { type: 'bearer' })
      .send({ position, ...answerTo(questions[position]!, position < right) })
      .expect(200);
  }
  return last.body as { trail?: Record<string, unknown>; correctCount?: number; finished?: boolean };
}

/**
 * A trail round of content 1.0 left open before the move to 2.0, as it stays in the database
 * (the app no longer opens one): `{ sessionId }`.
 */
export async function openRoundOfV1(
  app: INestApplication,
  studentId: string,
  classroomsId: string,
  substage: string,
  level = 1,
) {
  const round = await app.get(PrismaService).gameSession.create({
    data: {
      studentId,
      classroomsId,
      game: 'lightning',
      stage: substage.split('.')[0]!,
      substage,
      level,
      mode: 'trail',
      seed: 7,
      questions: [],
      contentVersion: '1.0',
    },
  });
  return { sessionId: round.id };
}

/**
 * The stages open in this test, as the API configuration would set them (`STAGE_AVAILABILITY`):
 * the tests run with `authorized` (`.env.test`) opening `OPEN_STAGES`; `implemented` is homologação's.
 * Undone by `vi.restoreAllMocks()`.
 */
export function stageAvailability(app: INestApplication, policy: StageAvailability): void {
  const config = app.get(ConfigService);
  const get = config.get.bind(config) as (key: string, options?: object) => unknown;
  vi.spyOn(config, 'get').mockImplementation(((key: string, options?: object) =>
    key === 'STAGE_AVAILABILITY' ? policy : get(key, options)) as never);
}

/**
 * Moves the clock (only `Date`) to a day when the Desafio do dia asks the latest stage of the class
 * (days take turns with the earlier stages: `planDailyChallenge`). Undone by `vi.useRealTimers()`.
 */
export function onADayOfTheLatestStage(): void {
  const day = Math.floor(Date.now() / 86_400_000);
  // 15:00 UTC is noon in São Paulo: the same date there
  vi.useFakeTimers({ toFake: ['Date'], now: ((day % 2 === 0 ? day : day + 1) * 24 + 15) * 3_600_000 });
}
