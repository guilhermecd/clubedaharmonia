import { activeVersionOf } from '@clube/games';
import type { TFunction } from 'i18next';

/**
 * Texts of the trail looked up by code ("T2", "T2.3", "find"). The codes come from the API,
 * so they are read from the translation objects instead of typed keys; an unknown code
 * shows the code itself rather than breaking the screen.
 */
type Table = Record<string, unknown>;

function lookup(table: Table, path: string[]): unknown {
  return path.reduce<unknown>((node, key) => (node as Table | undefined)?.[key], table);
}

/** "Notas no teclado" for "T2". */
export function stageTitle(t: TFunction, stage: string): string {
  const table = t('trail.stages', { returnObjects: true }) as Table;
  return (lookup(table, [stage]) as string | undefined) ?? stage;
}

/** "Toque a nota" for "T2.3". */
export function substageTitle(
  t: TFunction,
  substage: string,
  version: string = activeVersionOf(substage.split('.')[0] ?? substage),
): string {
  const table = t('trail.substages', { returnObjects: true }) as Table;
  // content 2.0: its own title where it has one (the version the stage plays now, unless said)
  const v2 = version === '2.0' ? (t('trail.substagesV2', { returnObjects: true }) as Table) : undefined;
  return ((v2 && lookup(v2, substage.split('.'))) ?? lookup(table, substage.split('.')) ?? substage) as string;
}

/** "Ache no instrumento" for "find". */
export function gameName(t: TFunction, game: string): string {
  const table = t('trail.games', { returnObjects: true }) as Table;
  return (lookup(table, [game]) as string | undefined) ?? game;
}

/** "Som e notas" for block "A". */
export function blockName(t: TFunction, block: string): string {
  const table = t('trail.blocks', { returnObjects: true }) as Table;
  return (lookup(table, [block]) as string | undefined) ?? block;
}

/** What a level of a part asks: "Fá, Sol, Lá e Si" for level 2 of "T2.4"; undefined without a text. */
export function levelText(t: TFunction, substage: string, level: number, version?: string): string | undefined {
  // content 2.0: its own levels where they differ (T1)
  if (version === '2.0') {
    const v2 = t('trail.levelsV2', { returnObjects: true }) as Table;
    const own = lookup(v2, [...substage.split('.'), String(level)]) as string | undefined;
    if (own) return own;
  }
  const table = t('trail.levels', { returnObjects: true }) as Table;
  return lookup(table, [...substage.split('.'), String(level)]) as string | undefined;
}

/** Title and sentence of the example card of a part, or undefined when the sheet has none. */
export function cardText(
  t: TFunction,
  substage: string,
  version: string = activeVersionOf(substage.split('.')[0] ?? substage),
): { title: string; text: string } | undefined {
  const table = t('trail.card', { returnObjects: true }) as Table;
  // content 2.0: its own card where it has one (the version the stage plays now, unless said)
  const v2 = version === '2.0' ? (t('trail.cardV2', { returnObjects: true }) as Table) : undefined;
  const card = ((v2 && lookup(v2, substage.split('.'))) ?? lookup(table, substage.split('.'))) as
    { title?: string; text?: string } | undefined;
  return card?.title && card.text ? { title: card.title, text: card.text } : undefined;
}
