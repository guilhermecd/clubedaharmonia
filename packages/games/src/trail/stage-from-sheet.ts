import type { SheetPart, StageSheet } from './sheet';
import type { Stage, StageId, Substage, TrailGame } from './types';

/** What a stage says besides its sheet. */
interface StageDetails {
  readonly block: Stage['block'];
  /** Games the stage uses, the main ones first. */
  readonly games: readonly TrailGame[];
  /** The games of a part, the main one first, where neither the sheet nor the count of questions tells them. */
  readonly partGames?: Readonly<Record<string, readonly [TrailGame, ...TrailGame[]]>>;
  /** Parts without an example card. */
  readonly noCard?: readonly string[];
}

/** The games of a part from the one with the most questions in its recipes to the one with the least. */
function gamesByCount(part: SheetPart, families: StageSheet['families']): [TrailGame, ...TrailGame[]] {
  const counts = new Map<TrailGame, number>();
  for (const { id, count } of part.levels.flatMap((level) => level.recipe)) {
    const { game } = families[id]!;
    counts.set(game, (counts.get(game) ?? 0) + count);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).map(([game]) => game) as [TrailGame, ...TrailGame[]];
}

/** The games of a part: what the sheet says, or a mix in the closing review, or the count of questions. */
function gamesOf(part: SheetPart, sheet: StageSheet, details: StageDetails): readonly TrailGame[] {
  const own = details.partGames?.[part.id];
  if (own) return own;
  if (!part.game && part.finalRoundsToPass) return ['mixed'];
  const counted = gamesByCount(part, sheet.families);
  const main = part.game ?? counted[0];
  if (main === 'mixed') return [main];
  return [main, ...(part.extraGames ?? counted.filter((game) => game !== main))];
}

/** A built stage as the trail shows it: its parts, levels and closing review are the ones of the sheet. */
export function stageFrom(sheet: StageSheet, details: StageDetails): Stage {
  const substages = sheet.parts.map((part): Substage => {
    const [game, ...extraGames] = gamesOf(part, sheet, details);
    return {
      id: part.id,
      game: game!,
      ...(extraGames.length > 0 ? { extraGames } : {}),
      levels: part.levels.length,
      ...(part.finalRoundsToPass ? { finalRoundsToPass: part.finalRoundsToPass } : {}),
      assetsReady: true,
      hasCard: !details.noCard?.includes(part.id),
    };
  });
  return { id: sheet.stage as StageId, block: details.block, games: details.games, substages };
}
