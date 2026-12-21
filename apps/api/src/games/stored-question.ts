import type { PlannedQuestion, QuestionEvidence } from '@clube/games';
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
