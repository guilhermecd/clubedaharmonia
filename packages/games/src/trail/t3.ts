import type { Stage } from './types';

/** T3 · Pauta e clave de sol (sheet `docs/trilha/T3-pauta-e-clave-de-sol/FICHA.md`, version 2.0). */
export const T3: Stage = {
  id: 'T3',
  block: 'A',
  games: ['lightning', 'place', 'sequence', 'find', 'listen'],
  substages: [
    { id: 'T3.1', game: 'lightning', levels: 2, assetsReady: true, hasCard: true },
    { id: 'T3.2', game: 'lightning', levels: 2, assetsReady: true, hasCard: true },
    { id: 'T3.3', game: 'lightning', levels: 1, assetsReady: true, hasCard: true },
    { id: 'T3.4', game: 'lightning', extraGames: ['place', 'sequence'], levels: 2, assetsReady: true, hasCard: false },
    { id: 'T3.5', game: 'lightning', extraGames: ['place'], levels: 2, assetsReady: true, hasCard: true },
    { id: 'T3.6', game: 'find', extraGames: ['place', 'sequence'], levels: 3, assetsReady: true, hasCard: false },
    { id: 'T3.7', game: 'listen', levels: 2, assetsReady: true, hasCard: false },
    { id: 'T3.8', game: 'mixed', levels: 2, finalRoundsToPass: 3, assetsReady: true, hasCard: false },
  ],
};
