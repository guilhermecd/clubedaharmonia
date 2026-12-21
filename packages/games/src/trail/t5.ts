import type { Stage } from './types';

/**
 * T5 · Figuras e pausas (sheet `docs/trilha/T5-figuras-e-pausas/FICHA.md`, version 2.0): 8
 * parts, 19 levels, all built. Kept in preview until the owner opens it: in
 * `STAGES_IN_PROGRESS` and with `assetsReady` false, so no route opens it to a class, a student
 * or a task, and a teacher tries it only where parts can be previewed (`PREVIEW_PARTS`).
 * Opening it: `assetsReady` true in every part and T5 in `TRAIL` in place of "em breve".
 */
const READY = false;
export const T5: Stage = {
  id: 'T5',
  block: 'B',
  games: ['listen', 'lightning', 'spot', 'pairs', 'fill', 'sequence'],
  substages: [
    { id: 'T5.1', game: 'listen', levels: 1, assetsReady: READY, hasCard: true },
    { id: 'T5.2', game: 'lightning', extraGames: ['spot'], levels: 3, assetsReady: READY, hasCard: true },
    { id: 'T5.3', game: 'lightning', extraGames: ['spot'], levels: 3, assetsReady: READY, hasCard: true },
    { id: 'T5.4', game: 'lightning', extraGames: ['pairs'], levels: 2, assetsReady: READY, hasCard: true },
    { id: 'T5.5', game: 'pairs', extraGames: ['lightning', 'spot'], levels: 2, assetsReady: READY, hasCard: true },
    { id: 'T5.6', game: 'fill', extraGames: ['lightning'], levels: 3, assetsReady: READY, hasCard: true },
    { id: 'T5.7', game: 'listen', extraGames: ['sequence'], levels: 3, assetsReady: READY, hasCard: true },
    // the review has its two cards (T5-O18 and T5-O19), unlike T4.9
    { id: 'T5.8', game: 'mixed', levels: 2, finalRoundsToPass: 3, assetsReady: READY, hasCard: true },
  ],
};
