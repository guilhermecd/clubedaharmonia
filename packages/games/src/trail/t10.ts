import { T10_SHEET } from './generated/t10';
import { stageFrom } from './stage-from-sheet';

/**
 * T10 · Intervalos (sheet `docs/trilha/T10-intervalos/FICHA.md`, v1.0 of 20/12/2026; implementation
 * authorized on 29/12/2026): 11 parts, 28 levels, all built. Built is not authorized: open only
 * where the environment opens every built stage (homologação, development), never in production
 * until it enters `AUTHORIZED_STAGES` (`stages.ts`). Validations V1–V5 still pending.
 *
 * The game of each part is the one with the most questions in its recipes, the others follow from
 * the most to the least (`t10-v2.test.ts` derives them from the families of the YAML).
 */
export const T10 = stageFrom(T10_SHEET, {
  block: 'C',
  games: ['lightning', 'listen', 'place', 'spot', 'find', 'pairs', 'sequence'],
});
