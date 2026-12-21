import { type TrailQuestion, partSubject, publicQuestion, rightAnswerOf } from '@clube/games';
import type { ReviewItem } from '../generated/prisma/client.js';
import { questionDto } from '../games/question-dto.mapper.js';
import type { ReviewItemDto, StoredAnswerDto } from './dto/modes.dto.js';

/** An error of the Revisão as the API sends it (to the student, and to the class's teacher). */
export function toReviewItemDto(item: ReviewItem): ReviewItemDto {
  const question = item.question as unknown as TrailQuestion;
  const subject = partSubject(item.target);
  return {
    id: item.id,
    stage: item.stage,
    substage: item.substage,
    source: item.source,
    question: questionDto(publicQuestion(question)),
    rightAnswer: { ...rightAnswerOf(question) } as StoredAnswerDto,
    lastAnswer: item.lastAnswer as StoredAnswerDto,
    misses: item.misses,
    hits: item.hits,
    level: subject?.level ?? null,
    pair: subject?.pair ? [...subject.pair] : null,
  };
}
