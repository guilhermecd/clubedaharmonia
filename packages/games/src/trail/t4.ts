import { T4_SHEET } from './generated/t4';
import { stageFrom } from './stage-from-sheet';

/**
 * T4 · Clave de fá e linhas suplementares (sheet
 * `docs/trilha/T4-clave-de-fa-e-linhas-suplementares/FICHA.md`, version 2.0). T4.8 kept its code
 * and changed its content in 2.0: the stems (1.0) gave way to listening on both clefs.
 */
export const T4 = stageFrom(T4_SHEET, {
  block: 'A',
  games: ['lightning', 'spot', 'sequence', 'pairs', 'place', 'find', 'listen'],
  // Pares is the new game of the part, though Relâmpago has more questions
  partGames: { 'T4.5': ['pairs', 'lightning'] },
  noCard: ['T4.9'],
});
