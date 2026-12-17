import type { Stage } from './types';

/**
 * The switch that opens the T4 to everybody: on the students' map, on the class trail, in the
 * assignments and in Treino livre. Off, the stage is "em breve" and can only be tried with
 * `PREVIEW_PARTS`.
 */
export const T4_OPEN: boolean = true;

/**
 * T4 · Clave de fá e linhas suplementares (sheet
 * `docs/trilha/T4-clave-de-fa-e-linhas-suplementares/FICHA.md`).
 */
export const T4: Stage = {
  id: 'T4',
  block: 'A',
  games: ['lightning', 'find', 'spot', 'pairs', 'place', 'sequence'],
  substages: [
    { id: 'T4.1', game: 'lightning', levels: 1, assetsReady: T4_OPEN, hasCard: true },
    { id: 'T4.2', game: 'lightning', extraGames: ['spot'], levels: 2, assetsReady: T4_OPEN, hasCard: true },
    { id: 'T4.3', game: 'lightning', extraGames: ['spot'], levels: 1, assetsReady: T4_OPEN, hasCard: true },
    { id: 'T4.4', game: 'lightning', extraGames: ['spot'], levels: 1, assetsReady: T4_OPEN, hasCard: true },
    { id: 'T4.5', game: 'pairs', extraGames: ['lightning'], levels: 2, assetsReady: T4_OPEN, hasCard: true },
    { id: 'T4.6', game: 'place', levels: 2, assetsReady: T4_OPEN, hasCard: true },
    { id: 'T4.7', game: 'find', extraGames: ['sequence'], levels: 2, assetsReady: T4_OPEN, hasCard: true },
    { id: 'T4.8', game: 'spot', extraGames: ['lightning'], levels: 1, assetsReady: T4_OPEN, hasCard: true },
    { id: 'T4.9', game: 'mixed', levels: 2, finalRoundsToPass: 3, assetsReady: T4_OPEN, hasCard: false },
  ],
};
