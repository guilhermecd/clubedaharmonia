import { T5_SHEET } from './generated/t5';
import { stageFrom } from './stage-from-sheet';

/**
 * T5 · Figuras e pausas (sheet `docs/trilha/T5-figuras-e-pausas/FICHA.md`, version 2.0): 8
 * parts, 19 levels, all built. Built is not authorized: it is open only where the environment
 * opens every built stage (homologação, development), never in production until it enters
 * `AUTHORIZED_STAGES` (`stages.ts`). Validations V1–V5 still pending.
 */
export const T5 = stageFrom(T5_SHEET, {
  block: 'B',
  games: ['listen', 'lightning', 'spot', 'pairs', 'fill', 'sequence'],
});
