import type { Stage } from './types';

/**
 * T6 · Compasso simples (sheet `docs/trilha/T6-compasso-simples/FICHA.md`, version 2.1): 9 parts,
 * 20 levels, all built. Built is not authorized: open only where the environment opens every
 * built stage (homologação, development), never in production until it enters
 * `AUTHORIZED_STAGES` (`stages.ts`). Validations V1–V5 still pending.
 */
const READY = true;
export const T6: Stage = {
  id: 'T6',
  block: 'B',
  games: ['lightning', 'listen', 'spot', 'fill', 'sequence'],
  substages: [
    { id: 'T6.1', game: 'lightning', levels: 1, assetsReady: READY, hasCard: true },
    { id: 'T6.2', game: 'listen', extraGames: ['lightning'], levels: 2, assetsReady: READY, hasCard: true },
    { id: 'T6.3', game: 'lightning', levels: 3, assetsReady: READY, hasCard: true },
    { id: 'T6.4', game: 'fill', extraGames: ['lightning'], levels: 3, assetsReady: READY, hasCard: true },
    { id: 'T6.5', game: 'spot', extraGames: ['lightning'], levels: 2, assetsReady: READY, hasCard: true },
    { id: 'T6.6', game: 'lightning', extraGames: ['listen', 'spot'], levels: 2, assetsReady: READY, hasCard: true },
    { id: 'T6.7', game: 'lightning', extraGames: ['fill', 'listen'], levels: 2, assetsReady: READY, hasCard: true },
    { id: 'T6.8', game: 'listen', extraGames: ['sequence'], levels: 3, assetsReady: READY, hasCard: true },
    { id: 'T6.9', game: 'mixed', levels: 2, finalRoundsToPass: 3, assetsReady: READY, hasCard: true },
  ],
};
