import type { PublicQuestion } from '@clube/games';
import type { MixedRoundDto } from '../api/generated';

/**
 * A round the API opened: its questions without the answers (the contract of `@clube/games`, the
 * generated client fits it) and, in a round of several parts, the part of each question.
 */
export interface OpenedRound {
  readonly sessionId: string;
  readonly questions: readonly PublicQuestion[];
  readonly parts?: readonly string[];
}

/** A round of several parts (Treino livre, Desafio do dia, Revisão) as a round to play. */
export const mixedRound = ({ sessionId, questions }: MixedRoundDto): OpenedRound => ({
  sessionId,
  questions: questions.map((q) => q.question),
  parts: questions.map((q) => q.substage),
});
