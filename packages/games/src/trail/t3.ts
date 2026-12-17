import type { Stage } from './types';

/** T3 · Pauta e clave de sol (sheet `docs/trilha/T3-pauta-e-clave-de-sol/FICHA.md`). */
export const T3: Stage = {
  id: 'T3',
  block: 'A',
  games: ['lightning', 'find', 'listen'],
  substages: [
    { id: 'T3.1', game: 'lightning', stimulus: 'staff-no-clef', levels: 2, assetsReady: true, hasCard: true },
    { id: 'T3.2', game: 'lightning', stimulus: 'staff-two-notes', levels: 2, assetsReady: true, hasCard: true },
    { id: 'T3.3', game: 'lightning', stimulus: 'staff', levels: 1, assetsReady: true, hasCard: true },
    { id: 'T3.4', game: 'lightning', stimulus: 'staff', levels: 2, assetsReady: true, hasCard: false },
    { id: 'T3.5', game: 'lightning', stimulus: 'staff', levels: 2, assetsReady: true, hasCard: true },
    { id: 'T3.6', game: 'find', stimulus: 'staff', levels: 3, assetsReady: true, hasCard: false },
    { id: 'T3.7', game: 'listen', levels: 2, assetsReady: true, hasCard: false },
    { id: 'T3.8', game: 'mixed', levels: 2, finalRoundsToPass: 3, assetsReady: true, hasCard: false },
  ],
};
