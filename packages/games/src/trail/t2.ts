import type { Stage } from './types';

/** T2 · Notas no teclado (sheet `docs/trilha/T2-notas-no-teclado/FICHA.md`). */
export const T2: Stage = {
  id: 'T2',
  block: 'A',
  games: ['find', 'lightning', 'listen'],
  substages: [
    { id: 'T2.1', game: 'find', levels: 1, assetsReady: true, hasCard: false },
    { id: 'T2.2', game: 'find', levels: 1, assetsReady: true, hasCard: true },
    { id: 'T2.3', game: 'find', levels: 3, assetsReady: true, hasCard: true },
    { id: 'T2.4', game: 'lightning', stimulus: 'key', levels: 3, assetsReady: true, hasCard: false },
    { id: 'T2.5', game: 'lightning', stimulus: 'text', levels: 3, assetsReady: true, hasCard: false },
    { id: 'T2.6', game: 'find', octaves: 2, levels: 2, assetsReady: true, hasCard: true },
    { id: 'T2.7', game: 'listen', levels: 3, assetsReady: true, hasCard: false },
    { id: 'T2.8', game: 'mixed', levels: 2, finalRoundsToPass: 3, assetsReady: true, hasCard: false },
  ],
};
