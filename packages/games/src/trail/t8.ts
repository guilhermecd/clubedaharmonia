import { T8_SHEET } from './generated/t8';
import { stageFrom } from './stage-from-sheet';

/**
 * T8 · Escala maior (sheet `docs/trilha/T8-escala-maior/FICHA.md`, v1.1 of 21/12/2026, approved for implementation on 27/12/2026):
 * 10 parts, 22 levels, all built. Built is not authorized: open only where the environment opens
 * every built stage (homologação, development), never in production until it enters
 * `AUTHORIZED_STAGES` (`stages.ts`). Validations V1–V5 still pending.
 *
 * The game of each part is the one with the most questions in its recipes, the others follow from
 * the most to the least (the YAML has no game per part: `t8-v2.test.ts` derives them from its
 * families). Caminho das notas (`pitch_path`) is a variant of `find`.
 */
export const T8 = stageFrom(T8_SHEET, {
  block: 'C',
  games: ['lightning', 'spot', 'sequence', 'find', 'pairs', 'place', 'listen'],
});
