import { type TrailAnswer, gradeAnswer } from '@clube/games';
import { type Parsed, parseTrailAnswer } from '@clube/games/stored';
import type { Answer } from '../generated/prisma/client.js';
import { answerResult } from './answer-record.js';
import type { AnswerResultDto } from './dto/answer.dto.js';
import type { StoredQuestion } from './stored-question.js';

/** An answer of a round as it was recorded, with its grade as the device got it. */
export interface RecordedAnswer {
  position: number;
  answer: TrailAnswer;
  grade: AnswerResultDto;
}

/**
 * The answers recorded in a round, each with its grade again: ✓ ~ ✗ as recorded (never graded
 * anew), what was right from the question kept with the round, and the right answers up to it.
 * A record that does not fit is never guessed at: the reason comes back instead. Without the
 * trail outcome, which only the last answer carried when it was graded.
 */
export function recordedAnswers(
  questions: readonly StoredQuestion[],
  rows: readonly Pick<Answer, 'position' | 'answer' | 'isCorrect' | 'result'>[],
): Parsed<RecordedAnswer[]> {
  const recorded: RecordedAnswer[] = [];
  let correctCount = 0;
  for (const row of rows) {
    const planned = questions[row.position];
    const answer = parseTrailAnswer(row.answer);
    if (!planned) return { ok: false, problem: `${row.position}: no such question` };
    if (!answer.ok) return { ok: false, problem: `${row.position}.answer: ${answer.problem}` };
    if (row.isCorrect) correctCount++;
    const grade = answerResult(
      gradeAnswer(planned.question, answer.value),
      row.position === questions.length - 1,
      correctCount,
    );
    recorded.push({
      position: row.position,
      answer: answer.value,
      grade: { ...grade, isCorrect: row.isCorrect, result: row.result },
    });
  }
  return { ok: true, value: recorded };
}
