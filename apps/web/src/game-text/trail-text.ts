import { partGoalKey, stageGoalKeys } from '@clube/games';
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
export function substageTitle(t: TFunction, substage: string): string {
  const table = t('trail.substages', { returnObjects: true }) as Table;
  return (lookup(table, substage.split('.')) ?? substage) as string;
}

/** What a screen reader says for a stage's special sticker: "Figurinha especial da etapa T2, Notas no teclado". */
export function stageStampLabel(t: TFunction, stage: string): string {
  return t('trail.stamps.stageLabel', { stage, name: stageTitle(t, stage) });
}

/** What a screen reader says for a part's sticker: "Figurinha da parte 3, Toque a nota" for "T2.3". */
export function stampLabel(t: TFunction, substage: string): string {
  return t('trail.stamps.label', { number: substage.split('.')[1] ?? substage, name: substageTitle(t, substage) });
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
export function levelText(t: TFunction, substage: string, level: number): string | undefined {
  const table = t('trail.levels', { returnObjects: true }) as Table;
  return lookup(table, [...substage.split('.'), String(level)]) as string | undefined;
}

/** Title and sentence of the example card of a part, or undefined when the sheet has none. */
export function cardText(t: TFunction, substage: string): { title: string; text: string } | undefined {
  const table = t('trail.card', { returnObjects: true }) as Table;
  const card = lookup(table, substage.split('.')) as { title?: string; text?: string } | undefined;
  return card?.title && card.text ? { title: card.title, text: card.text } : undefined;
}

/** A goal text by its key (`trail.goals.parts.T3.5`), read from the table like the other trail codes. */
function goalText(t: TFunction, key: string): string {
  const table = t('trail.goals', { returnObjects: true }) as Table;
  return (lookup(table, key.split('.').slice(2)) as string | undefined) ?? key;
}

/** The goals of a stage, in order ("Localizar as notas nas linhas e espaços da pauta"…); empty without them. */
export function stageGoals(t: TFunction, stage: string): string[] {
  return stageGoalKeys(stage).map((key) => goalText(t, key));
}

/** The sentence of a part ("Ler e escrever notas a partir do Dó central."), or undefined without one. */
export function partGoal(t: TFunction, substage: string): string | undefined {
  const key = partGoalKey(substage);
  return key && goalText(t, key);
}
