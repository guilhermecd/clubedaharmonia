import { T12_SHEET } from './generated/t12';
import { stageFrom } from './stage-from-sheet';

/**
 * T12 · Tríades e cifras (sheet `docs/trilha/T12-triades-e-cifras/FICHA.md`, v2.1): 11 parts, 25
 * levels, all built. Built is not authorized: open only where the environment opens every built
 * stage (homologação, development), never in production until it enters `AUTHORIZED_STAGES`
 * (`stages.ts`). Validations V1–V5 still pending.
 *
 * The game of each part is the one with the most questions in its recipes, the others follow from
 * the most to the least.
 */
export const T12 = stageFrom(T12_SHEET, {
  block: 'C',
  games: ['lightning', 'listen', 'sequence', 'find', 'spot', 'pairs', 'place'],
});
