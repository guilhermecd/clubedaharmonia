import { T1_SHEET } from './generated/t1';
import { stageFrom } from './stage-from-sheet';

/** T1 · O som (sheet `docs/trilha/T1-o-som/FICHA.md`, version 2.0). */
export const T1 = stageFrom(T1_SHEET, {
  block: 'A',
  games: ['listen', 'lightning', 'sequence'],
  // the review of T1 shows its games, unlike the ones of the other stages
  partGames: { 'T1.7': ['listen', 'sequence'] },
});
