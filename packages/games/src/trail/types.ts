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

/** Games a part can use. `mixed` is a review part that draws from several games. `fill`: Complete os tempos (T5). */
export const TRAIL_GAMES = [
  'listen',
  'find',
  'lightning',
  'spot',
  'pairs',
  'place',
  'sequence',
  'fill',
  'mixed',
] as const;
export type TrailGame = (typeof TRAIL_GAMES)[number];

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

/**
 * Versions of the content of a stage. `2.0` is the only one the app plays (`CONTENT_VERSION`);
 * `1.0` stays only as the history of rounds, answers and progress made before 2.0 became the
 * official version (`content_version` in the database), never drawn again.
 */
export const CONTENT_VERSIONS = ['1.0', '2.0'] as const;
export type ContentVersion = (typeof CONTENT_VERSIONS)[number];

/** The content version the app plays: every new round and every new progress row records it. */
export const CONTENT_VERSION: ContentVersion = '2.0';

/**
 * How many good rounds a part needs (set per class).
 * - `d11`: the general rule D11, the default: 1 good round a level, 2 on the last level, 3 on
 *   the last level of the stage's closing review.
 * - `pilot`: the experimental hybrid model: 1 good round a level, 2 on the last level of the
 *   closing review. Only with the owner's authorization.
 * Both keep good rounds accumulated (D17): a round under 8 never takes one away.
 */
export const PROGRESSION_MODELS = ['d11', 'pilot'] as const;
export type ProgressionModel = (typeof PROGRESSION_MODELS)[number];

/** The hybrid model: good rounds needed on the last level of a part. */
export const PILOT_RULES = {
  roundsOnLastLevel: 1,
  /** On the last level of the stage's closing review. */
  finalReviewRounds: 2,
} as const;

/** What the passing rule needs to know of a part: its levels and whether it closes the stage. */
export type PartShape = Pick<Substage, 'id' | 'levels' | 'finalRoundsToPass'>;

/** Rules shared by every stage (the sheets' `rules`). */
export const TRAIL_RULES = {
  questionsPerRound: 10,
  /** Correct answers out of 10 to pass a round. */
  passScore: 8,
  /** Good rounds needed on the last level of a part. */
  roundsOnLastLevel: 2,
} as const;
