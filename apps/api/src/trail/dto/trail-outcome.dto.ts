import { ApiProperty } from '@nestjs/swagger';

export const TRAIL_OUTCOMES = ['repeat', 'levelUp', 'goodRound', 'substageDone', 'stageDone'] as const;
export type TrailOutcome = (typeof TRAIL_OUTCOMES)[number];

/** What a finished trail round did. Sent with the grade of the last answer. */
export class TrailOutcomeDto {
  @ApiProperty({ enum: TRAIL_OUTCOMES })
  outcome: TrailOutcome;

  @ApiProperty({ example: 'T2' })
  stage: string;

  @ApiProperty({ example: 'T2.3' })
  substage: string;

  @ApiProperty({ description: 'Level of the part after this round', example: 3 })
  level: number;

  @ApiProperty({ example: 3 })
  levels: number;

  @ApiProperty({ description: 'Good rounds on the last level after this round' })
  goodRounds: number;

  @ApiProperty({ example: 2 })
  roundsNeeded: number;

  @ApiProperty({ example: 8, description: 'Correct answers needed to pass a round' })
  passScore: number;

  @ApiProperty({ nullable: true, type: String, description: 'Part that opened next in the stage' })
  nextSubstage: string | null;

  @ApiProperty({ nullable: true, type: String, description: 'Stage after this one (when the stage is done)' })
  nextStage: string | null;

  @ApiProperty({ description: 'The next stage can be played (false: coming soon)' })
  nextStageReady: boolean;

  @ApiProperty({ description: 'Finished trail rounds the student played in this stage' })
  roundsInStage: number;

  @ApiProperty({
    description:
      'This round finished the part by the trail rule and saved it now: the student earned its stamp. ' +
      'False when the part was already finished (another tab), not saved, or not finished',
  })
  stampEarned: boolean;

  @ApiProperty({
    description:
      "This round finished the stage's last part and saved it now: the student earned the stage's special " +
      'sticker too (stageDone and stampEarned)',
  })
  stageStampEarned: boolean;
}
