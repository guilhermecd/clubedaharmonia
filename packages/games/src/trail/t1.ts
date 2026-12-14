import type { Stage } from './types';

/** T1 · O som (sheet `docs/trilha/T1-o-som.md`). Only the Listen game. */
export const T1: Stage = {
  id: 'T1',
  block: 'A',
  games: ['listen'],
  substages: [
    // sounds of noises arrive in part C
    { id: 'T1.1', game: 'listen', levels: 2, assetsReady: false, hasCard: false },
    { id: 'T1.2', game: 'listen', levels: 6, assetsReady: true, hasCard: true },
    { id: 'T1.3', game: 'listen', levels: 4, assetsReady: true, hasCard: false },
    { id: 'T1.4', game: 'listen', levels: 4, assetsReady: true, hasCard: false },
    { id: 'T1.5', game: 'listen', levels: 3, assetsReady: true, hasCard: false },
    // instrument sounds arrive in part C
    { id: 'T1.6', game: 'listen', levels: 4, assetsReady: false, hasCard: false },
    { id: 'T1.7', game: 'listen', levels: 2, finalRoundsToPass: 3, assetsReady: true, hasCard: false },
  ],
};
