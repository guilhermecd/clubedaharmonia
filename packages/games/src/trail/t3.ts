import { T3_SHEET } from './generated/t3';
import { stageFrom } from './stage-from-sheet';

/** T3 · Pauta e clave de sol (sheet `docs/trilha/T3-pauta-e-clave-de-sol/FICHA.md`, version 2.0). */
export const T3 = stageFrom(T3_SHEET, {
  block: 'A',
  games: ['lightning', 'place', 'sequence', 'find', 'listen'],
  noCard: ['T3.4', 'T3.6', 'T3.7', 'T3.8'],
});
