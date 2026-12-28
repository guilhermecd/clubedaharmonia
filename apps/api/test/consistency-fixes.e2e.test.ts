/**
 * Correções de consistência (28/12/2026; T6-CS1 and T8-CS1 in the stages' REGISTRO-DE-DECISOES.md),
 * through the API and the database:
 *
 * - T6.8 N1 and N2: ten questions really different in every stored round (what is asked, the meter,
 *   the timbre and the sounds, in any order), each meter heard in both timbres, graded right;
 * - T8.10 B: the T8.1 question is an EM05, and a B played again (a round under 8) brings a new one,
 *   the same as the draw with the history the API should have read.
 */
import {
  CONTENT_VERSION,
  type TrailQuestion,
  gradeAnswer,
  plannedTrailRound,
  questionSignatures,
  rightAnswerOf,
} from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { readStoredRound } from '../src/games/stored-question.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  answerRound,
  api,
  createTestApp,
  joinAsStudent,
  openPart,
  resetDatabase,
  stageAvailability,
  teacherWithClassroom,
} from './support/test-app.js';

interface Pulse {
  readonly pitch: string;
  readonly synth: string;
  readonly gain?: number;
}
interface Heard {
  readonly prompt: string;
  readonly correctIndex: number;
  readonly sounds: readonly { readonly events: readonly Pulse[] }[];
}
/** The pulses of a sound: the count-in and the end mark are softer and in another tone (A5). */
const pulsesOf = (events: readonly Pulse[]) => events.filter((e) => e.pitch !== 'A5');
/** The beats between two strong pulses, read from the gains. */
const meterOf = (events: readonly Pulse[]) => {
  const gains = pulsesOf(events).map((e) => e.gain!);
  const strong = gains.flatMap((g, i) => (g === Math.max(...gains) ? [i] : []));
  return strong[1]! - strong[0]!;
};

describe('the consistency fixes, through the API and the database', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  beforeEach(async () => {
    await resetDatabase(app);
    // T6 and T8 are open in homologação only (outside AUTHORIZED_STAGES)
    stageAvailability(app, 'implemented');
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => app.close());

  const stored = async (id: string) => {
    const session = await app.get(PrismaService).gameSession.findUniqueOrThrow({ where: { id } });
    const round = readStoredRound(session.questions);
    if (!round.ok) throw new Error(`round ${id} does not read`);
    return { session, round: round.value };
  };

  it.each([1, 2])(
    'T6.8 N%i: ten different questions in every stored round, each meter in both timbres',
    async (level) => {
      const teacher = await teacherWithClassroom(app, `cs68${level}`);
      for (let r = 0; r < 15; r++) {
        const { body } = await api(app)
          .post('/trail/trial-rounds')
          .auth(teacher.token, { type: 'bearer' })
          .send({ substage: 'T6.8', level })
          .expect(200);
        const { round } = await stored(body.sessionId as string);
        const met = round.map(({ question }) => {
          expect(gradeAnswer(question, rightAnswerOf(question)).result).toBe('correct');
          const q = question as unknown as Heard;
          const timbres = [...new Set(q.sounds.flatMap((s) => pulsesOf(s.events).map((e) => e.pitch)))];
          expect(timbres).toHaveLength(1);
          const target = q.sounds[q.sounds.length > 1 ? q.correctIndex : 0]!;
          const sounds = q.sounds.map((s) => JSON.stringify(s.events)).sort();
          return { key: JSON.stringify([q.prompt, meterOf(target.events), timbres, sounds]), q, timbre: timbres[0]! };
        });
        expect(new Set(met.map((m) => m.key)).size).toBe(10);
        const heard = met.flatMap(({ q, timbre }) => q.sounds.map((s) => [meterOf(s.events), timbre] as const));
        for (const meter of new Set(heard.map(([m]) => m))) {
          expect(new Set(heard.filter(([m]) => m === meter).map(([, t]) => t)).size).toBe(2);
        }
      }
    },
  );

  it('T8.10 B: EM05 in the T8.1 place, a new one each time the variant is played again', async () => {
    const teacher = await teacherWithClassroom(app, 'cs810');
    const student = await joinAsStudent(app, teacher.inviteCode, 'Lia');
    await openPart(app, teacher.token, teacher.classroomId, 'T8.10');
    const open = async () => {
      const { body } = await api(app)
        .post('/trail/rounds')
        .auth(student.token, { type: 'bearer' })
        .send({ substage: 'T8.10', cardSeen: true })
        .expect(200);
      return body.sessionId as string;
    };
    const played: TrailQuestion[][] = [];
    // variant A, all right: the next round plays B
    const a = await open();
    played.push((await stored(a)).round.map((q) => q.question));
    await answerRound(app, student.token, a, 10);
    const t81: string[] = [];
    for (let round = 1; round <= 3; round++) {
      const id = await open();
      const { session, round: questions } = await stored(id);
      expect(session.contentVersion).toBe(CONTENT_VERSION);
      const expected = plannedTrailRound('T8.10', 1, session.seed!, round, 1, played.slice(-3).reverse());
      expect(questions.map((q) => q.question)).toEqual(expected.map((q) => q.question));
      const families = questions.map((q) => q.evidence!.family);
      expect(families).toContain('EM05');
      expect(families).not.toContain('EM04');
      const em05 = questions.find((q) => q.evidence!.origin === 'T8.1.N2')!;
      expect(em05.evidence).toMatchObject({ family: 'EM05', modality: 'constructive', competencies: ['C20.b'] });
      t81.push(questionSignatures(em05.question).musical);
      // all wrong: B again
      await answerRound(app, student.token, id, 0);
      played.push(questions.map((q) => q.question));
    }
    expect(new Set(t81).size).toBe(3);
  });
});
