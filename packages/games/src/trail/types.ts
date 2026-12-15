/**
 * Shapes of the trail data. The content of each stage comes from its sheet in
 * `docs/trilha/` ("Configuração sugerida"); the texts the student reads live in
 * `packages/i18n` under `trail.*`, keyed by these ids.
 */

/** Stage codes of phase 1, in trail order. */
export const STAGE_IDS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'] as const;
export type StageId = (typeof STAGE_IDS)[number];

/** Block of phase 1: A sound and notes, B duration, C pitch. */
export type TrailBlock = 'A' | 'B' | 'C';

/** Games a part can use. `mixed` is a review part that draws from several games. */
export type TrailGame = 'listen' | 'find' | 'lightning' | 'spot' | 'pairs' | 'place' | 'sequence' | 'mixed';

/** What the Lightning game shows as the question. */
export type LightningStimulus = 'staff' | 'staff-no-clef' | 'staff-two-notes' | 'key' | 'text';

/** A part of a stage ("sub-etapa" in the sheets, "parte" on the student's screen). */
export interface Substage {
  /** "T2.3". */
  id: string;
  game: TrailGame;
  /** Levels of the part; each round plays one level. */
  levels: number;
  /** Good rounds needed on the last level of the stage's closing part (the review). */
  finalRoundsToPass?: number;
  /** False while its sounds or pictures are missing: shown as "em breve", never blocks the stage. */
  assetsReady: boolean;
  /** The sheet has text for the example card shown before the part. */
  hasCard: boolean;
  stimulus?: LightningStimulus;
  octaves?: 1 | 2;
  /** Other games that come in the rounds of the part, besides its own. */
  extraGames?: readonly TrailGame[];
}

/** A stage of the trail. Stages without parts are listed on the map as "em breve". */
export interface Stage {
  id: StageId;
  block: TrailBlock;
  /** Games the stage uses (from the sheet). */
  games: readonly TrailGame[];
  substages: readonly Substage[];
}

/** Rules shared by every stage (the sheets' `rules`). */
export const TRAIL_RULES = {
  questionsPerRound: 10,
  /** Correct answers out of 10 to pass a round. */
  passScore: 8,
  /** Good rounds needed on the last level of a part. */
  roundsOnLastLevel: 2,
} as const;
