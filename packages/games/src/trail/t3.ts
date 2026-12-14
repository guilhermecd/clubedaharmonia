import type { Stage } from './types';

/**
 * T3 · Pauta e clave de sol, PROVISIONAL: one part with the Lightning round on the
 * treble clef that already exists, until the T3 sheet is written.
 */
export const T3: Stage = {
  id: 'T3',
  block: 'A',
  games: ['lightning'],
  substages: [{ id: 'T3.1', game: 'lightning', stimulus: 'staff', levels: 1, assetsReady: true, hasCard: false }],
};
