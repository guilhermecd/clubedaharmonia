import { T7_SHEET } from './generated/t7';
import { stageFrom } from './stage-from-sheet';

/**
 * T7 · Tom e semitom (sheet `docs/trilha/T7-tom-e-semitom/FICHA.md`, version 2.0): 11 parts,
 * 23 levels, all built. Built is not authorized: open only where the environment opens every
 * built stage (homologação, development), never in production until it enters
 * `AUTHORIZED_STAGES` (`stages.ts`). Validations V1–V5 still pending.
 *
 * T7.5 has `lightning` as its game (levels 1–2) and Ponha na pauta as the main game of its level 3
 * (YAML `mainGame: place`); T7.10 plays Caminho das notas, the `pitch_path` variant of `find`.
 */
export const T7 = stageFrom(T7_SHEET, {
  block: 'C',
  games: ['lightning', 'find', 'listen', 'pairs', 'spot', 'place', 'sequence'],
});
