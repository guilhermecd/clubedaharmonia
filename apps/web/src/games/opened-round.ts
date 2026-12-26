import type { PublicQuestion, TrailAnswer } from '@clube/games';
import type { AnswerResultDto, MixedRoundDto, RoundStateDto, StoredAnswerDto } from '../api/generated';
import type { RoundSnapshot } from '../hooks';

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

/**
 * An answer as the API recorded it, back to the answer of `@clube/games` (the same fields as
 * `toAnswerDto` sends; the API stores exactly one of them).
 */
export function fromStoredAnswer(stored: StoredAnswerDto): TrailAnswer {
  if (stored.order !== undefined) return { order: stored.order };
  if (stored.optionIndexes !== undefined) return { optionIndexes: stored.optionIndexes };
  if (stored.keys !== undefined) return { keys: stored.keys };
  if (stored.optionIndex !== undefined) return { optionIndex: stored.optionIndex };
  // T7 (P4): the sign written goes with the place
  if (stored.step !== undefined)
    return stored.sign !== undefined ? { step: stored.step, sign: stored.sign } : { step: stored.step };
  if (stored.pairs !== undefined) return { pairs: stored.pairs };
  if (stored.names !== undefined) return { names: stored.names };
  throw new Error('a recorded answer without any field');
}

/** A round as the API keeps it (taken up again), with the part of each question. */
export interface KeptRound extends RoundSnapshot<PublicQuestion, TrailAnswer, AnswerResultDto> {
  readonly parts: readonly string[];
}

/** The round the API keeps, as a round to play from its next question. */
export const keptRound = (state: RoundStateDto): KeptRound => ({
  sessionId: state.sessionId,
  status: state.status,
  questions: state.questions.map((q) => q.question),
  parts: state.questions.map((q) => q.substage),
  answers: state.answers.map((a) => ({ answer: fromStoredAnswer(a.answer), result: a.grade })),
});
