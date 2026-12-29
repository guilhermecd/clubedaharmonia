/**
 * What the code reads of a stage's `docs/trilha/<stage>/CONFIGURACAO.yaml`, the only place where the
 * parts, levels, objectives, recipes and reviews of a stage are declared. `scripts/sheets.ts` turns
 * each YAML into `src/trail/generated/tN.ts` (`pnpm sheets`); `generated.test.ts` fails when a
 * generated file is out of date. Nothing reads YAML while the app runs.
 */
import type { TrailGame } from './types';

/** One line of a recipe: the family's code, how many questions and, in a review, where it comes from. */
export interface SheetLine {
  readonly id: string;
  readonly count: number;
  /** The objective or level of origin, as the sheet names it (`T4-O07`, `T7.2.N2`). */
  readonly origin?: string;
  /** What the sheet asks of this line alone (T8: the scale, "Sol"). */
  readonly scale?: string;
  /** The origin by what is drawn, when the sheet leaves a choice (T8 C: Sol or Ré). */
  readonly originByScale?: Readonly<Record<string, string>>;
}

export interface SheetLevel {
  /** `T10.1.N1`. */
  readonly id: string;
  /** The objective as the sheet names it: `T10-O01`, `localizar_acento`, or the level itself. */
  readonly objective: string;
  /** The competencies the sheet lists for the level, when it does so level by level. */
  readonly competencies?: readonly string[];
  readonly recipe: readonly SheetLine[];
  /** A level played in variants, one per good round, in order (A, B, C). */
  readonly variants?: Readonly<Record<string, readonly SheetLine[]>>;
}

export interface SheetPart {
  /** `T10.1`. */
  readonly id: string;
  /** The game of the part and the others of its rounds, when the sheet says them. */
  readonly game?: TrailGame;
  readonly extraGames?: readonly TrailGame[];
  /** Good rounds on the last level, when the part closes the stage. */
  readonly finalRoundsToPass?: number;
  readonly levels: readonly SheetLevel[];
}

/** What the sheet says of a family of questions. */
export interface SheetFamily {
  readonly game: TrailGame;
  /** The objective it is evidence of, when the sheet gives one to each family (T9, T10). */
  readonly objective?: string;
  /** The competencies it may evidence, when the sheet lists them family by family. */
  readonly competencies?: readonly string[];
}

export interface StageSheet {
  readonly stage: string;
  readonly parts: readonly SheetPart[];
  /** Every family of the stage, by its code. */
  readonly families: Readonly<Record<string, SheetFamily>>;
}
