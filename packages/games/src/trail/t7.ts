import type { Stage } from './types';

/**
 * T7 · Tom e semitom (sheet `docs/trilha/T7-tom-e-semitom/FICHA.md`, version 2.0): 11 parts,
 * 23 levels, all built. Built is not authorized: open only where the environment opens every
 * built stage (homologação, development), never in production until it enters
 * `AUTHORIZED_STAGES` (`stages.ts`). Validations V1–V5 still pending.
 *
 * T7.5 has `lightning` as its game (levels 1–2) and Ponha na pauta as the main game of its level 3
 * (YAML `mainGame: place`); T7.10 plays Caminho das notas, the `pitch_path` variant of `find`.
 */
const READY = true;
export const T7: Stage = {
  id: 'T7',
  block: 'C',
  games: ['lightning', 'find', 'listen', 'pairs', 'spot', 'place', 'sequence'],
  substages: [
    { id: 'T7.1', game: 'listen', extraGames: ['lightning'], levels: 1, assetsReady: READY, hasCard: true },
    { id: 'T7.2', game: 'find', extraGames: ['lightning'], levels: 2, assetsReady: READY, hasCard: true },
    { id: 'T7.3', game: 'lightning', extraGames: ['find'], levels: 2, assetsReady: READY, hasCard: true },
    { id: 'T7.4', game: 'lightning', extraGames: ['pairs', 'find'], levels: 2, assetsReady: READY, hasCard: true },
    {
      id: 'T7.5',
      game: 'lightning',
      extraGames: ['find', 'spot', 'place'],
      levels: 3,
      assetsReady: READY,
      hasCard: true,
    },
    { id: 'T7.6', game: 'lightning', extraGames: ['spot', 'find'], levels: 3, assetsReady: READY, hasCard: true },
    { id: 'T7.7', game: 'lightning', extraGames: ['find', 'spot'], levels: 2, assetsReady: READY, hasCard: true },
    { id: 'T7.8', game: 'lightning', extraGames: ['spot'], levels: 1, assetsReady: READY, hasCard: true },
    { id: 'T7.9', game: 'listen', levels: 3, assetsReady: READY, hasCard: true },
    {
      id: 'T7.10',
      game: 'find',
      extraGames: ['lightning', 'sequence', 'spot'],
      levels: 2,
      assetsReady: READY,
      hasCard: true,
    },
    { id: 'T7.11', game: 'mixed', levels: 2, finalRoundsToPass: 3, assetsReady: READY, hasCard: true },
  ],
};
