import { T9_SHEET } from './generated/t9';
import { stageFrom } from './stage-from-sheet';

/**
 * T9 · Armaduras de clave (sheet `docs/trilha/T9-armaduras-de-clave/FICHA.md`, v1.1 of 21/12/2026
 * over the approved v1.0; implementation authorized on 27/12/2026): 9 parts, 22 levels, all built.
 * Built is not authorized: open only where the environment opens every built stage (homologação,
 * development), never in production until it enters `AUTHORIZED_STAGES` (`stages.ts`). Validations
 * V1–V5 still pending.
 *
 * The game of each part is the one with the most questions in its recipes, the others follow from
 * the most to the least (`t9-v2.test.ts` derives them from the families of the YAML). Building a key
 * signature (`keySignature`) is a variant of `place`.
 */
export const T9 = stageFrom(T9_SHEET, {
  block: 'C',
  games: ['lightning', 'place', 'spot', 'find', 'sequence', 'pairs', 'listen'],
  // the order shown since Fase 11, where the counts tie or almost
  partGames: {
    'T9.2': ['lightning', 'find', 'sequence', 'pairs', 'spot'],
    'T9.3': ['lightning', 'find', 'sequence', 'pairs', 'spot'],
    'T9.4': ['lightning', 'sequence', 'spot', 'pairs'],
  },
});
