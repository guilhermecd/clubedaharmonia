import { drawTrebleReadingRound } from '../lightning/treble-reading';
import { seededRandom } from '../random';
import { TRAIL_RULES } from '../trail/types';
import type { TrailQuestion } from './questions';
import { LISTEN_DRAWERS } from '../listen/draw';
import { T3_DRAWERS, T3_REVIEW_DRAWERS } from '../staff/t3';
import { type DrawState, type QuestionDrawer, T2_DRAWERS, T2_REVIEW_DRAWERS } from './t2';

type AnyDrawer = QuestionDrawer | ((state: DrawState) => TrailQuestion);

/** Each part that can be played, and how each of its levels draws a question. */
const DRAWERS: Readonly<Record<string, readonly (readonly AnyDrawer[])[]>> = {
  ...Object.fromEntries(
    Object.entries({ ...T2_DRAWERS, ...LISTEN_DRAWERS, ...T3_DRAWERS }).map(([id, levels]) => [
      id,
      (levels as readonly AnyDrawer[]).map((d) => [d]),
    ]),
  ),
  // the review mixes T2.2 to T2.5 with the melodies of T2.7
  'T2.8': [
    [...T2_REVIEW_DRAWERS[0]!, ...LISTEN_DRAWERS['T2.7']!.slice(0, 2)],
    [...T2_REVIEW_DRAWERS[1]!, LISTEN_DRAWERS['T2.7']!.at(-1)!],
  ],
  'T3.8': T3_REVIEW_DRAWERS,
};

/** True when the app has the game of this part (the others show "em breve"). */
export function isPlayableSubstage(substage: string): boolean {
  return substage in DRAWERS;
}

/**
 * The free Relâmpago on the treble clef (temporary entry, outside the trail). It asks what
 * T3.5 level 2 asks, so its errors go to that part.
 */
export const FREE_READING = { substage: 'T3.5', level: 2 } as const;

/** The round of the free Relâmpago as trail questions. */
export function drawFreeReadingRound(seed: number): TrailQuestion[] {
  return drawTrebleReadingRound(seed).map((q) => ({
    kind: 'staff',
    index: q.index,
    note: q.note,
    options: q.options.map((o) => o.letter),
    correctIndex: q.correctIndex,
  }));
}

/**
 * Draws the 10 questions of a trail round: a part, a level (from 1) and a seed. The same
 * three always give the same round, so the API grades each answer by drawing again.
 */
export function drawTrailRound(substage: string, level: number, seed: number): TrailQuestion[] {
  const levels = DRAWERS[substage];
  const drawers = levels?.[level - 1];
  if (!drawers) throw new Error(`No questions for ${substage} level ${level}`);
  const random = seededRandom(seed);
  const state: DrawState = { random, index: 0, recent: [] };
  const questions: TrailQuestion[] = [];
  for (let index = 0; index < TRAIL_RULES.questionsPerRound; index++) {
    state.index = index;
    // a review mixes parts: a part that always asks the same note waits after 2 in a row
    const [a, b] = state.recent.slice(-2);
    const repeated = a !== undefined && a === b;
    const varied = drawers.filter((d) => !repeated || ('fixedNote' in d ? d.fixedNote : undefined) !== a);
    const allowed = varied.length > 0 ? varied : drawers;
    const drawer = allowed[Math.floor(random() * allowed.length)]!;
    questions.push(drawer(state));
  }
  return questions;
}
