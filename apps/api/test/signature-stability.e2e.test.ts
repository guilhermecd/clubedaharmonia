/**
 * Fase 11.2: the memory compares a question read back from `game_sessions.questions` with one just
 * drawn, by `questionSignatures`. Postgres `jsonb` does not keep the order of an object's fields
 * and the stored reader (zod) writes them in its schema's order, so each question of every level
 * goes through both, on the real test database, and must keep both signatures.
 */
import {
  CONTENT_VERSION,
  levelsOf,
  plannedTrailRound,
  questionSignatures,
  STAGES,
  variantsOf,
  type PlannedQuestion,
} from '@clube/games';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readStoredRound } from '../src/games/stored-question.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp } from './support/test-app.js';

const ROUNDS_PER_UNIT = 3;

describe('question signatures survive the database and the stored reader', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await createTestApp()));
  afterAll(() => app.close());

  /** The round as `jsonb` gives it back. */
  const throughJsonb = async (round: readonly PlannedQuestion[]): Promise<unknown> => {
    const rows = await app.get(PrismaService).$queryRaw<
      { value: unknown }[]
    >`SELECT ${JSON.stringify(round)}::jsonb AS value`;
    return rows[0]!.value;
  };

  it('keeps both signatures of every question of every level', async () => {
    expect(CONTENT_VERSION).toBeTruthy();
    const differ: string[] = [];
    let checked = 0;
    for (const stage of STAGES)
      for (const part of stage.substages)
        for (let level = 1; level <= levelsOf(part.id); level++)
          for (let good = 0; good < Math.max(1, variantsOf(part.id, level)); good++)
            for (let s = 0; s < ROUNDS_PER_UNIT; s++) {
              const round = plannedTrailRound(part.id, level, s * 7919 + 13, s, good);
              const stored = await throughJsonb(round);
              const read = readStoredRound(stored);
              expect(read.ok, `${part.id} N${level}`).toBe(true);
              if (!read.ok) continue;
              round.forEach((q, i) => {
                checked++;
                const fresh = questionSignatures(q.question);
                const fromDb = questionSignatures((stored as PlannedQuestion[])[i]!.question);
                const fromReader = questionSignatures(read.value[i]!.question);
                if (fresh.arranged !== fromDb.arranged || fresh.musical !== fromDb.musical)
                  differ.push(`${part.id} N${level} ${q.question.kind} (jsonb)`);
                if (fresh.arranged !== fromReader.arranged || fresh.musical !== fromReader.musical)
                  differ.push(`${part.id} N${level} ${q.question.kind} (zod)`);
              });
            }
    expect(checked).toBeGreaterThan(5000);
    expect([...new Set(differ)]).toEqual([]);
  }, 120_000);
});
