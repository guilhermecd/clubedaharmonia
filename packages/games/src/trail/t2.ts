import { T2_SHEET } from './generated/t2';
import { stageFrom } from './stage-from-sheet';

/** T2 · Notas no teclado (sheet `docs/trilha/T2-notas-no-teclado/FICHA.md`, version 2.0). */
export const T2 = stageFrom(T2_SHEET, {
  block: 'A',
  games: ['find', 'lightning', 'listen', 'sequence'],
  noCard: ['T2.1', 'T2.4'],
});
