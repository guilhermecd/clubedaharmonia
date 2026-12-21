import type { Stage } from '@clube/games';
import type { TFunction } from 'i18next';

export interface Trail {
  number: number;
  key: 'elementary' | 'vocabulary' | 'functional' | 'modal';
  /** Empty: its stages are not defined yet. */
  stages: readonly Stage[];
}

/**
 * The four trails of the app, in order, over the stages open here (`useOpenTrail`). Only the
 * first one has stages so far.
 */
export const trailsOf = (stages: readonly Stage[]): readonly Trail[] => [
  { number: 1, key: 'elementary', stages },
  { number: 2, key: 'vocabulary', stages: [] },
  { number: 3, key: 'functional', stages: [] },
  { number: 4, key: 'modal', stages: [] },
];

/** "Trilha 1 · Teoria elementar" */
export const trailName = (t: TFunction, trail: Trail): string =>
  t('trails.name', { number: trail.number, title: t(`trails.titles.${trail.key}`) });
