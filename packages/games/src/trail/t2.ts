import type { Stage } from './types';

/** T2 · Notas no teclado (sheet `docs/trilha/T2-notas-no-teclado/FICHA.md`, version 2.0). */
export const T2: Stage = {
  id: 'T2',
  block: 'A',
  games: ['find', 'lightning', 'listen', 'sequence'],
  substages: [
    { id: 'T2.1', game: 'find', extraGames: ['lightning'], levels: 1, assetsReady: true, hasCard: false },
    { id: 'T2.2', game: 'find', extraGames: ['lightning'], levels: 1, assetsReady: true, hasCard: true },
    { id: 'T2.3', game: 'find', levels: 3, assetsReady: true, hasCard: true },
    { id: 'T2.4', game: 'lightning', extraGames: ['find'], levels: 3, assetsReady: true, hasCard: false },
    { id: 'T2.5', game: 'lightning', extraGames: ['sequence'], levels: 3, assetsReady: true, hasCard: true },
    { id: 'T2.6', game: 'find', extraGames: ['lightning'], levels: 2, assetsReady: true, hasCard: true },
    { id: 'T2.7', game: 'listen', extraGames: ['sequence'], levels: 3, assetsReady: true, hasCard: true },
    { id: 'T2.8', game: 'mixed', levels: 2, finalRoundsToPass: 3, assetsReady: true, hasCard: true },
  ],
};
