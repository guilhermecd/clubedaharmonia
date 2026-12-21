import { type PublicQuestion, type Substage, partOfObjective, publicQuestion } from '@clube/games';
import type { TrailRoundDto } from '../trail/dto/trail.dto.js';
import type { MixedRoundDto } from './dto/mixed-round.dto.js';
import type { StoredQuestion } from './stored-question.js';

/*
 * How a round goes to the device: the questions of `@clube/games` without their answers
 * (`publicQuestion`, the one place that removes them). Their classes in Swagger are in
 * `dto/questions/`.
 */

/** T1 (O21, O22): a review item says the part it takes up again ("retome a habilidade"). */
function withReviewOf(question: PublicQuestion, stored: StoredQuestion, substage: string): PublicQuestion {
  const origin = substage.startsWith('T1.') ? stored.evidence?.origin : undefined;
  if (!origin || (question.kind !== 'listen' && question.kind !== 'soundSequence')) return question;
  return { ...question, reviewOf: partOfObjective(origin) };
}

/** A round of one part as the API sends it: the questions, without their answers. */
export function trailRoundDto(
  sessionId: string,
  substage: Substage,
  level: number,
  questions: readonly StoredQuestion[],
): TrailRoundDto {
  return {
    sessionId,
    stage: substage.id.split('.')[0]!,
    substage: substage.id,
    game: substage.game,
    level,
    levels: substage.levels,
    questions: questions.map((q) => withReviewOf(publicQuestion(q.question), q, substage.id)),
  };
}

/** A round of questions from several parts (Treino livre, Desafio do dia, Revisão): each says its part. */
export function mixedRoundDto(sessionId: string, questions: readonly StoredQuestion[]): MixedRoundDto {
  return {
    sessionId,
    questions: questions.map((q, index) => ({
      substage: q.substage,
      question: publicQuestion({ ...q.question, index }),
    })),
  };
}
