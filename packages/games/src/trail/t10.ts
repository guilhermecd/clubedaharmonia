import type { Stage } from './types';

/**
 * T10 · Intervalos (sheet `docs/trilha/T10-intervalos/FICHA.md`, v1.0 of 20/12/2026; implementation
 * authorized on 29/12/2026): 11 parts, 28 levels, all built. Built is not authorized: open only
 * where the environment opens every built stage (homologação, development), never in production
 * until it enters `AUTHORIZED_STAGES` (`stages.ts`). Validations V1–V5 still pending.
 *
 * The game of each part is the one with the most questions in its recipes, the others follow from
 * the most to the least (`t10-v2.test.ts` derives them from the families of the YAML).
 */
const READY = true;
export const T10: Stage = {
  id: 'T10',
  block: 'C',
  games: ['lightning', 'listen', 'place', 'spot', 'find', 'pairs', 'sequence'],
  substages: [
    { id: 'T10.1', game: 'listen', extraGames: ['lightning'], levels: 2, assetsReady: READY, hasCard: true },
    {
      id: 'T10.2',
      game: 'lightning',
      extraGames: ['sequence', 'spot', 'place'],
      levels: 2,
      assetsReady: READY,
      hasCard: true,
    },
    { id: 'T10.3', game: 'lightning', extraGames: ['find'], levels: 2, assetsReady: READY, hasCard: true },
    {
      id: 'T10.4',
      game: 'lightning',
      extraGames: ['find', 'pairs', 'place'],
      levels: 2,
      assetsReady: READY,
      hasCard: true,
    },
    {
      id: 'T10.5',
      game: 'lightning',
      extraGames: ['spot', 'pairs', 'place'],
      levels: 3,
      assetsReady: READY,
      hasCard: true,
    },
    { id: 'T10.6', game: 'lightning', extraGames: ['place', 'spot'], levels: 3, assetsReady: READY, hasCard: true },
    {
      id: 'T10.7',
      game: 'place',
      extraGames: ['find', 'lightning', 'spot'],
      levels: 3,
      assetsReady: READY,
      hasCard: true,
    },
    {
      id: 'T10.8',
      game: 'lightning',
      extraGames: ['place', 'pairs', 'spot'],
      levels: 2,
      assetsReady: READY,
      hasCard: true,
    },
    { id: 'T10.9', game: 'listen', extraGames: ['find'], levels: 5, assetsReady: READY, hasCard: true },
    {
      id: 'T10.10',
      game: 'lightning',
      extraGames: ['place', 'spot', 'listen'],
      levels: 2,
      assetsReady: READY,
      hasCard: true,
    },
    { id: 'T10.11', game: 'mixed', levels: 2, finalRoundsToPass: 3, assetsReady: READY, hasCard: true },
  ],
};
