import { ApiProperty } from '@nestjs/swagger';
import { TrailQuestionDto } from './trail-question.dto.js';

/** A question of a round drawn from several parts: the question and the part it came from. */
export class MixedQuestionDto extends TrailQuestionDto {
  @ApiProperty({ example: 'T2.3', description: 'Part the question comes from' })
  substage: string;
}

/** A round of Treino livre, Desafio do dia or Revisão: questions without their answers. */
export class MixedRoundDto {
  @ApiProperty({ format: 'uuid' })
  sessionId: string;

  @ApiProperty({ type: [MixedQuestionDto], description: 'Up to 10 questions, without their answers' })
  questions: MixedQuestionDto[];
}
