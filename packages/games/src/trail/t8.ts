import type { Stage } from './types';

/**
 * T8 · Escala maior (sheet `docs/trilha/T8-escala-maior/FICHA.md`, v1.1 of 21/12/2026, approved for implementation on 27/12/2026):
 * 10 parts, 22 levels, all built. Built is not authorized: open only where the environment opens
 * every built stage (homologação, development), never in production until it enters
 * `AUTHORIZED_STAGES` (`stages.ts`). Validations V1–V5 still pending.
 *
 * The game of each part is the one with the most questions in its recipes, the others follow from
 * the most to the least (the YAML has no game per part: `t8-v2.test.ts` derives them from its
 * families). Caminho das notas (`pitch_path`) is a variant of `find`.
 */
const READY = true;
export const T8: Stage = {
  id: 'T8',
  block: 'C',
  games: ['lightning', 'spot', 'sequence', 'find', 'pairs', 'place', 'listen'],
  substages: [
    { id: 'T8.1', game: 'lightning', extraGames: ['sequence', 'spot'], levels: 2, assetsReady: READY, hasCard: true },
    {
      id: 'T8.2',
      game: 'lightning',
      extraGames: ['find', 'sequence', 'spot'],
      levels: 3,
      assetsReady: READY,
      hasCard: true,
    },
    { id: 'T8.3', game: 'lightning', extraGames: ['pairs'], levels: 2, assetsReady: READY, hasCard: true },
    {
      id: 'T8.4',
      game: 'lightning',
      extraGames: ['find', 'sequence', 'spot'],
      levels: 2,
      assetsReady: READY,
      hasCard: true,
    },
    {
      id: 'T8.5',
      game: 'lightning',
      extraGames: ['find', 'sequence', 'spot'],
      levels: 2,
      assetsReady: READY,
      hasCard: true,
    },
    { id: 'T8.6', game: 'lightning', extraGames: ['sequence', 'find'], levels: 2, assetsReady: READY, hasCard: true },
    {
      id: 'T8.7',
      game: 'lightning',
      extraGames: ['place', 'spot', 'find', 'sequence'],
      levels: 3,
      assetsReady: READY,
      hasCard: true,
    },
    { id: 'T8.8', game: 'listen', levels: 3, assetsReady: READY, hasCard: true },
    {
      id: 'T8.9',
      game: 'lightning',
      extraGames: ['spot', 'find', 'sequence'],
      levels: 2,
      assetsReady: READY,
      hasCard: true,
    },
    { id: 'T8.10', game: 'mixed', levels: 1, finalRoundsToPass: 3, assetsReady: READY, hasCard: true },
  ],
};
