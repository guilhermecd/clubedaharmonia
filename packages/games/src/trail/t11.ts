import { T11_SHEET } from './generated/t11';
import { stageFrom } from './stage-from-sheet';

/**
 * T11 · Escalas menores (sheet `docs/trilha/T11-escalas-menores/FICHA.md`, v1.1 of 20/12/2026): 10
 * parts, 23 levels, all built. Built is not authorized: open only where the environment opens every
 * built stage (homologação, development), never in production until it enters `AUTHORIZED_STAGES`
 * (`stages.ts`). Validations V1–V5 still pending.
 *
 * The game of each part is the one with the most questions in its recipes, the others follow from
 * the most to the least.
 */
export const T11 = stageFrom(T11_SHEET, {
  block: 'C',
  games: ['lightning', 'listen', 'sequence', 'spot', 'find', 'place', 'pairs'],
});
