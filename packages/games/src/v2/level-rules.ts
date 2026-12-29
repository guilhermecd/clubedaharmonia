/** Rules and records that the levels of several stages share, whatever the subject. */
import { longestRun, rightAnswerKey } from '../keyboard/rounds';
import type { Family, Modality, V2Question } from './rounds';

/** The same right answer, told by its meaning and not its place, at most `max` times in a row. */
export const answerRunAtMost =
  (max: number) =>
  (questions: readonly V2Question[]): boolean =>
    longestRun(questions.map((q) => rightAnswerKey(q.question))) <= max;

/** What every question of a family records. */
export interface FamilyRecord {
  /** The competency each question is evidence of. */
  readonly central: string;
  /** The others the sheet allows, never recorded by the draw. */
  readonly possible?: readonly string[];
  readonly modality?: Modality;
  /** The objective of the question, in the stages where it is the family's and not the level's. */
  readonly objective?: string;
}

/** A family with what its questions record. One that tells the objective of each question keeps it. */
export function recordedAs(family: Family, { central, possible = [], modality, objective }: FamilyRecord): Family {
  const objectiveOf = family.objectiveOf ?? (objective ? () => objective : undefined);
  return {
    ...family,
    evidence: () => [central],
    possibleCompetencies: [central, ...possible],
    ...(modality ? { modality } : {}),
    ...(objectiveOf ? { objectiveOf } : {}),
  };
}
