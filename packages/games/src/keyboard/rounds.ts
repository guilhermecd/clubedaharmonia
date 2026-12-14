import { drawTrebleReadingRound } from '../lightning/treble-reading';
import { seededRandom } from '../random';
import { TRAIL_RULES } from '../trail/types';
import type { TrailQuestion } from './questions';
import { type DrawState, type QuestionDrawer, T2_DRAWERS, T2_REVIEW_DRAWERS } from './t2';

/** Each part that can be played, and how each of its levels draws a question. */
const DRAWERS: Readonly<Record<string, readonly (readonly QuestionDrawer[])[]>> = {
  ...Object.fromEntries(Object.entries(T2_DRAWERS).map(([id, levels]) => [id, levels.map((d) => [d])])),
  'T2.8': T2_REVIEW_DRAWERS,
};

/** True when the app has the game of this part (the others show "em breve"). */
export function isPlayableSubstage(substage: string): boolean {
  return substage === 'T3.1' || substage in DRAWERS;
}

/**
 * Draws the 10 questions of a trail round: a part, a level (from 1) and a seed. The same
 * three always give the same round, so the API grades each answer by drawing again.
 */
export function drawTrailRound(substage: string, level: number, seed: number): TrailQuestion[] {
  if (substage === 'T3.1') {
    return drawTrebleReadingRound(seed).map((q) => ({
      kind: 'staff',
      index: q.index,
      note: q.note,
      options: q.options.map((o) => o.letter),
      correctIndex: q.correctIndex,
    }));
  }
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
    const varied = drawers.filter((d) => !repeated || d.fixedNote !== a);
    const allowed = varied.length > 0 ? varied : drawers;
    const drawer = allowed[Math.floor(random() * allowed.length)]!;
    questions.push(drawer(state));
  }
  return questions;
}
