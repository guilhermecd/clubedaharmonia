/**
 * Lightning (Relâmpago), stage T3: read one note on the treble clef staff.
 *
 * Rules decided with the teachers (13/12/2026):
 * - questions 1 to 6 use only notes inside the staff (E4 to F5);
 *   from question 7 on, C4, D4 and G5 can appear too;
 * - the same note never appears twice in a row;
 * - 4 options: the right note and its scale neighbours, in scale order,
 *   even when the note is outside the staff; every option stays inside the
 *   range of the stage (C4 to G5), so at the ends the window slides inward
 *   (C4 → Dó Ré Mi Fá, G5 → Ré Mi Fá Sol);
 * - names only (Dó-Ré-Mi on screen): a note counts by its name.
 */

import {
  type Note,
  diatonicIndex,
  type PitchedNote,
  type StaffPosition,
  diatonicDistance,
  diatonicShift,
  nearestPitchedNote,
  parsePitchedNote,
  sameNote,
  samePitchedNote,
  staffPosition,
} from '@clube/theory';
import { type Random, pick, randomInt, seededRandom } from '../random';

/** Questions in a round. */
export const ROUND_LENGTH = 10;

/** Questions that use only notes inside the staff before the outside ones join. */
export const INSIDE_ONLY_QUESTIONS = 6;

/** Number of answer options. */
export const OPTION_COUNT = 4;

/** Notes inside the treble staff, from the 1st line to the 5th line. */
export const INSIDE_STAFF_NOTES: readonly PitchedNote[] = ['E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5'].map(
  parsePitchedNote,
);

/** Notes just outside the staff that join from question 7 on. */
export const OUTSIDE_STAFF_NOTES: readonly PitchedNote[] = ['C4', 'D4', 'G5'].map(parsePitchedNote);

/** Lowest and highest note of stage T3: no option ever leaves this range. */
export const STAGE_RANGE = { low: parsePitchedNote('C4'), high: parsePitchedNote('G5') } as const;

export interface TrebleReadingQuestion {
  /** Position in the round, from 0. */
  readonly index: number;
  /** The note drawn on the staff. */
  readonly note: PitchedNote;
  /** Four note names in scale order; exactly one is the right one. */
  readonly options: readonly Note[];
  readonly correctIndex: number;
}

/** Draws the 10 questions of a round. The same seed always gives the same round. */
export function drawTrebleReadingRound(seed: number): TrebleReadingQuestion[] {
  const random = seededRandom(seed);
  const questions: TrebleReadingQuestion[] = [];
  let previous: PitchedNote | undefined;
  for (let index = 0; index < ROUND_LENGTH; index++) {
    const pool = index < INSIDE_ONLY_QUESTIONS ? INSIDE_STAFF_NOTES : [...INSIDE_STAFF_NOTES, ...OUTSIDE_STAFF_NOTES];
    const allowed = pool.filter((candidate) => !previous || !samePitchedNote(candidate, previous));
    const drawn = pick(random, allowed);
    questions.push(buildQuestion(index, drawn, random));
    previous = drawn;
  }
  return questions;
}

/**
 * The right note plus its neighbours: a window of 4 consecutive scale notes with the right one
 * at a random place, slid inward when it would leave the stage range.
 */
export function staffNameOptions(random: Random, drawn: PitchedNote): { options: Note[]; correctIndex: number } {
  const low = diatonicIndex(STAGE_RANGE.low);
  const high = diatonicIndex(STAGE_RANGE.high);
  const wanted = diatonicIndex(drawn) - randomInt(random, OPTION_COUNT);
  const start = Math.min(Math.max(wanted, low), high - (OPTION_COUNT - 1));
  const first = diatonicShift(drawn, start - diatonicIndex(drawn));
  const options = Array.from({ length: OPTION_COUNT }, (_, i) => diatonicShift(first, i).note);
  return { options, correctIndex: diatonicIndex(drawn) - start };
}

function buildQuestion(index: number, drawn: PitchedNote, random: Random): TrebleReadingQuestion {
  return { index, note: drawn, ...staffNameOptions(random, drawn) };
}

/** True when the chosen name is the name of the note on the staff. */
export function isCorrectAnswer(question: TrebleReadingQuestion, chosen: Note): boolean {
  return sameNote(chosen, question.note.note);
}

/** What the feedback panel says, as data: the screen turns it into words. */
export type TrebleReadingExplanation =
  | {
      readonly result: 'correct';
      readonly note: PitchedNote;
      readonly position: StaffPosition;
    }
  | {
      readonly result: 'wrong';
      readonly note: PitchedNote;
      readonly position: StaffPosition;
      /** The chosen name, in the octave closest to the right note. */
      readonly chosen: PitchedNote;
      readonly chosenPosition: StaffPosition;
      /** Diatonic steps from the chosen note to the right one: positive = the right one is higher. */
      readonly steps: number;
    };

/** Explains an answer: where the right note sits and, on a mistake, how it relates to the chosen one. */
export function explainAnswer(question: TrebleReadingQuestion, chosen: Note): TrebleReadingExplanation {
  const position = staffPosition(question.note);
  if (isCorrectAnswer(question, chosen)) return { result: 'correct', note: question.note, position };
  const chosenNote = nearestPitchedNote(chosen, question.note);
  return {
    result: 'wrong',
    note: question.note,
    position,
    chosen: chosenNote,
    chosenPosition: staffPosition(chosenNote),
    steps: diatonicDistance(chosenNote, question.note),
  };
}

/** Number of right answers. `answers[i]` is the name chosen for question i (missing = not answered). */
export function countCorrect(
  questions: readonly TrebleReadingQuestion[],
  answers: readonly (Note | undefined)[],
): number {
  return questions.filter((question, i) => {
    const answer = answers[i];
    return answer !== undefined && isCorrectAnswer(question, answer);
  }).length;
}
