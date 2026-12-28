import type { Stage } from './types';

/**
 * T9 · Armaduras de clave (sheet `docs/trilha/T9-armaduras-de-clave/FICHA.md`, v1.1 of 21/12/2026
 * over the approved v1.0; implementation authorized on 27/12/2026): 9 parts, 22 levels, all built.
 * Built is not authorized: open only where the environment opens every built stage (homologação,
 * development), never in production until it enters `AUTHORIZED_STAGES` (`stages.ts`). Validations
 * V1–V5 still pending.
 *
 * The game of each part is the one with the most questions in its recipes, the others follow from
 * the most to the least (`t9-v2.test.ts` derives them from the families of the YAML). Building a key
 * signature (`keySignature`) is a variant of `place`.
 */
const READY = true;
export const T9: Stage = {
  id: 'T9',
  block: 'C',
  games: ['lightning', 'place', 'spot', 'find', 'sequence', 'pairs', 'listen'],
  substages: [
    {
      id: 'T9.1',
      game: 'lightning',
      extraGames: ['find', 'spot', 'pairs'],
      levels: 2,
      assetsReady: READY,
      hasCard: true,
    },
    {
      id: 'T9.2',
      game: 'lightning',
      extraGames: ['find', 'sequence', 'pairs', 'spot'],
      levels: 2,
      assetsReady: READY,
      hasCard: true,
    },
    {
      id: 'T9.3',
      game: 'lightning',
      extraGames: ['find', 'sequence', 'pairs', 'spot'],
      levels: 2,
      assetsReady: READY,
      hasCard: true,
    },
    {
      id: 'T9.4',
      game: 'lightning',
      extraGames: ['sequence', 'spot', 'pairs'],
      levels: 3,
      assetsReady: READY,
      hasCard: true,
    },
    { id: 'T9.5', game: 'place', levels: 2, assetsReady: READY, hasCard: true },
    {
      id: 'T9.6',
      game: 'lightning',
      extraGames: ['place', 'find', 'spot', 'sequence'],
      levels: 3,
      assetsReady: READY,
      hasCard: true,
    },
    {
      id: 'T9.7',
      game: 'lightning',
      extraGames: ['spot', 'find', 'sequence'],
      levels: 4,
      assetsReady: READY,
      hasCard: true,
    },
    { id: 'T9.8', game: 'listen', levels: 3, assetsReady: READY, hasCard: true },
    { id: 'T9.9', game: 'mixed', levels: 1, finalRoundsToPass: 3, assetsReady: READY, hasCard: true },
  ],
};
