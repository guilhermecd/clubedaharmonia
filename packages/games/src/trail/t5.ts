import type { Stage } from './types';

/**
 * T5 · Figuras e pausas (sheet `docs/trilha/T5-figuras-e-pausas/FICHA.md`, version 2.0): 8
 * parts, 19 levels. Built and kept in preview (`STAGES_IN_PROGRESS`) until the owner opens it:
 * no student reaches it, a teacher tries it where the API allows (`PREVIEW_PARTS`).
 */
export const T5: Stage = {
  id: 'T5',
  block: 'B',
  games: ['listen', 'lightning', 'spot', 'pairs', 'fill', 'sequence'],
  substages: [
    { id: 'T5.1', game: 'listen', levels: 1, assetsReady: true, hasCard: true },
    { id: 'T5.2', game: 'lightning', extraGames: ['spot'], levels: 3, assetsReady: true, hasCard: true },
    { id: 'T5.3', game: 'lightning', extraGames: ['spot'], levels: 3, assetsReady: true, hasCard: true },
    { id: 'T5.4', game: 'lightning', extraGames: ['pairs'], levels: 2, assetsReady: true, hasCard: true },
    { id: 'T5.5', game: 'pairs', extraGames: ['lightning', 'spot'], levels: 2, assetsReady: true, hasCard: true },
    { id: 'T5.6', game: 'fill', extraGames: ['lightning'], levels: 3, assetsReady: true, hasCard: true },
    { id: 'T5.7', game: 'listen', extraGames: ['sequence'], levels: 3, assetsReady: true, hasCard: true },
    // the review has its two cards (T5-O18 and T5-O19), unlike T4.9
    { id: 'T5.8', game: 'mixed', levels: 2, finalRoundsToPass: 3, assetsReady: true, hasCard: true },
  ],
};
