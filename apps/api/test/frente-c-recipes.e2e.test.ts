/**
 * Fase 11.3 (Frente C): the recipes changed so that no question comes twice in a round (T6-FC1,
 * T8-FC1, T8-FC2, T9-FC1, T9-FC2 in the stages' REGISTRO-DE-DECISOES.md). Rounds opened through the
 * API, read back from `game_sessions.questions` by the stored reader: the quotas of the sheet and
 * ten different questions, after the database.
 */
import { questionSignatures } from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { readStoredRound } from '../src/games/stored-question.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { api, createTestApp, resetDatabase, stageAvailability, teacherWithClassroom } from './support/test-app.js';

const CHANGED: readonly (readonly [string, number, Readonly<Record<string, number>>])[] = [
  ['T6.2', 1, { A1: 4, A2: 5, A3: 1 }],
  ['T8.1', 1, { EM01: 4, EM02: 2, EM03: 4 }],
  ['T8.1', 2, { EM04: 1, EM05: 4, EM06: 5 }],
  ['T9.2', 2, { AC09: 2, AC10: 2, AC11: 1, AC12: 1, AC13: 1, AC14: 1, AC15: 2 }],
  ['T9.3', 2, { AC16: 2, AC17: 2, AC18: 1, AC19: 1, AC20: 1, AC21: 1, AC22: 2 }],
];
const ROUNDS = 15;

describe('the recipes of the Frente C, through the API and the database', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  beforeEach(async () => {
    await resetDatabase(app);
    // T6, T8 and T9 are open in homologação only (outside AUTHORIZED_STAGES)
    stageAvailability(app, 'implemented');
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => app.close());

  it.each(CHANGED)('%s N%i: stored rounds keep the quotas and ten different questions', async (part, level, quotas) => {
    const teacher = await teacherWithClassroom(app, `fc${part.replace('.', '')}${level}`);
    for (let r = 0; r < ROUNDS; r++) {
      const { body } = await api(app)
        .post('/trail/trial-rounds')
        .auth(teacher.token, { type: 'bearer' })
        .send({ substage: part, level })
        .expect(200);
      const session = await app
        .get(PrismaService)
        .gameSession.findUniqueOrThrow({ where: { id: body.sessionId as string } });
      const stored = readStoredRound(session.questions);
      expect(stored.ok).toBe(true);
      if (!stored.ok) return;
      const count: Record<string, number> = {};
      for (const q of stored.value) count[q.evidence!.family] = (count[q.evidence!.family] ?? 0) + 1;
      expect(count).toEqual(quotas);
      expect(new Set(stored.value.map((q) => questionSignatures(q.question).musical)).size).toBe(10);
    }
  });
});
