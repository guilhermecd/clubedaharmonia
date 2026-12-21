import type { Stage } from './types';

/**
 * T4 · Clave de fá e linhas suplementares (sheet
 * `docs/trilha/T4-clave-de-fa-e-linhas-suplementares/FICHA.md`, version 2.0). T4.8 kept its code
 * and changed its content in 2.0: the stems (1.0) gave way to listening on both clefs.
 */
export const T4: Stage = {
  id: 'T4',
  block: 'A',
  games: ['lightning', 'spot', 'sequence', 'pairs', 'place', 'find', 'listen'],
  substages: [
    { id: 'T4.1', game: 'lightning', levels: 1, assetsReady: true, hasCard: true },
    { id: 'T4.2', game: 'lightning', extraGames: ['spot', 'sequence'], levels: 2, assetsReady: true, hasCard: true },
    { id: 'T4.3', game: 'lightning', extraGames: ['spot'], levels: 1, assetsReady: true, hasCard: true },
    { id: 'T4.4', game: 'lightning', extraGames: ['spot'], levels: 1, assetsReady: true, hasCard: true },
    { id: 'T4.5', game: 'pairs', extraGames: ['lightning'], levels: 2, assetsReady: true, hasCard: true },
    { id: 'T4.6', game: 'place', levels: 2, assetsReady: true, hasCard: true },
    { id: 'T4.7', game: 'find', extraGames: ['sequence'], levels: 2, assetsReady: true, hasCard: true },
    // the card follows the sheet (T4-O12): hear the reference, compare the Dó central and a melody on each clef
    { id: 'T4.8', game: 'listen', levels: 1, assetsReady: true, hasCard: true },
    { id: 'T4.9', game: 'mixed', levels: 2, finalRoundsToPass: 3, assetsReady: true, hasCard: false },
  ],
};
