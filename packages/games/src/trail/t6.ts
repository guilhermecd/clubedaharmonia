import { T6_SHEET } from './generated/t6';
import { stageFrom } from './stage-from-sheet';

/**
 * T6 · Compasso simples (sheet `docs/trilha/T6-compasso-simples/FICHA.md`, version 2.1): 9 parts,
 * 20 levels, all built. Built is not authorized: open only where the environment opens every
 * built stage (homologação, development), never in production until it enters
 * `AUTHORIZED_STAGES` (`stages.ts`). Validations V1–V5 still pending.
 */
export const T6 = stageFrom(T6_SHEET, {
  block: 'B',
  games: ['lightning', 'listen', 'spot', 'fill', 'sequence'],
});
