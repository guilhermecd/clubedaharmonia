import { ApiProperty } from '@nestjs/swagger';
import { questionSchema } from './questions/question-unions.js';
import type { QuestionDto } from './questions/questions.dto.js';

/** A question of a round drawn from several parts, with the part it came from. */
export class MixedQuestionDto {
  @ApiProperty({ example: 'T2.3', description: 'Part the question comes from' })
  substage: string;

  @ApiProperty({ ...questionSchema(), description: 'The question, without its answer' })
  question: QuestionDto;
}

/** A round of Treino livre, Desafio do dia or Revisão: questions without their answers. */
export class MixedRoundDto {
  @ApiProperty({ format: 'uuid' })
  sessionId: string;

  @ApiProperty({ type: [MixedQuestionDto], description: 'Up to 10 questions, without their answers' })
  questions: MixedQuestionDto[];
}
