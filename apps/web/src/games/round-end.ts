import type { AnswerResultDto } from '../api/generated';
import type { QuestionResult } from '../components/molecules';
import type { Mistake } from '../components/organisms';

/** What the end of a round gets to draw its screen. */
export interface RoundEnd {
  correct: number;
  total: number;
  results: QuestionResult[];
  mistakes: Mistake[];
  /** Grade of the last answer (carries the trail outcome on trail rounds). */
  last: AnswerResultDto | undefined;
  restart: () => void;
}
