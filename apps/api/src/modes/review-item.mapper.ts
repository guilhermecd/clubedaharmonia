import { partSubject, publicQuestion, rightAnswerOf } from '@clube/games';
import type { OpenReviewItem } from '../games/review.service.js';
import type { ReviewItemDto } from './dto/modes.dto.js';

/** An error of the Revisão as the API sends it (to the student, and to the class's teacher). */
export function toReviewItemDto(item: OpenReviewItem): ReviewItemDto {
  const subject = partSubject(item.target);
  return {
    id: item.id,
    stage: item.stage,
    substage: item.substage,
    source: item.source,
    question: publicQuestion(item.question),
    rightAnswer: rightAnswerOf(item.question),
    lastAnswer: item.lastAnswer,
    misses: item.misses,
    hits: item.hits,
    level: subject?.level ?? null,
    pair: subject?.pair ? [...subject.pair] : null,
  };
}
