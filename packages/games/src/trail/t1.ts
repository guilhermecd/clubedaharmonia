import type { Stage } from './types';

/** T1 · O som (sheet `docs/trilha/T1-o-som/FICHA.md`, version 2.0). */
export const T1: Stage = {
  id: 'T1',
  block: 'A',
  games: ['listen', 'lightning', 'sequence'],
  substages: [
    { id: 'T1.1', game: 'listen', extraGames: ['lightning'], levels: 1, assetsReady: true, hasCard: true },
    { id: 'T1.2', game: 'listen', extraGames: ['sequence'], levels: 5, assetsReady: true, hasCard: true },
    { id: 'T1.3', game: 'listen', extraGames: ['sequence'], levels: 4, assetsReady: true, hasCard: true },
    { id: 'T1.4', game: 'listen', extraGames: ['sequence'], levels: 3, assetsReady: true, hasCard: true },
    { id: 'T1.5', game: 'listen', levels: 3, assetsReady: true, hasCard: true },
    { id: 'T1.6', game: 'listen', levels: 3, assetsReady: true, hasCard: true },
    {
      id: 'T1.7',
      game: 'listen',
      extraGames: ['sequence'],
      levels: 3,
      finalRoundsToPass: 3,
      assetsReady: true,
      hasCard: true,
    },
  ],
};
