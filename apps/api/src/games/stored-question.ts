import { type PlannedQuestion, type QuestionEvidence } from '@clube/games';
import { type Parsed, plannedQuestionSchema, problemOf } from '@clube/games/stored';
import { z } from 'zod';
import type { GameMode } from '../generated/prisma/client.js';

/** A question stored with its round: its part and, in the Revisão, its item. */
export interface StoredQuestion extends PlannedQuestion {
  readonly reviewItemId?: string;
  /** What the question is evidence of, recorded with each answer. */
  readonly evidence?: QuestionEvidence;
}

/** What a round drawn from several parts or from the review needs to start. */
export interface PlannedRound {
  classroomsId: string;
  mode: Extract<GameMode, 'free_practice' | 'daily_challenge' | 'review'>;
  game: string;
  stage?: string;
  substage?: string;
  seed: number;
  questions: readonly StoredQuestion[];
  dailyChallengeDate?: Date;
}

/** The questions of a round, as JSON for the database (right answers included: only the API reads them). */
export const storedQuestions = (questions: readonly StoredQuestion[]) =>
  JSON.parse(JSON.stringify(questions)) as object;

const storedRound = z.array(plannedQuestionSchema.extend({ reviewItemId: z.string().exactOptional() }));

/**
 * The questions of a round read back from `game_sessions.questions`: all of them, or the first
 * that does not fit (a round stored by an older version), never a guess.
 */
export function readStoredRound(value: unknown): Parsed<StoredQuestion[]> {
  const result = storedRound.safeParse(value);
  return result.success ? { ok: true, value: result.data } : { ok: false, problem: problemOf(result.error) };
}
