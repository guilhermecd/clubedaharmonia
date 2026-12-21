import { STAGES_IN_PROGRESS, type Stage, TRAIL } from '@clube/games';
import { PREVIEW_PARTS } from '../preview';
import type { TFunction } from 'i18next';

export interface Trail {
  number: number;
  key: 'elementary' | 'vocabulary' | 'functional' | 'modal';
  /** Empty: its stages are not defined yet. */
  stages: readonly Stage[];
}

/** Where parts can be previewed, a stage being built shows its parts in place of "em breve". */
const withPreview = (stages: readonly Stage[]): readonly Stage[] =>
  PREVIEW_PARTS ? stages.map((stage) => STAGES_IN_PROGRESS.find((s) => s.id === stage.id) ?? stage) : stages;

/** The four trails of the app, in order. Only the first one has stages so far. */
export const TRAILS: readonly Trail[] = [
  { number: 1, key: 'elementary', stages: withPreview(TRAIL) },
  { number: 2, key: 'vocabulary', stages: [] },
  { number: 3, key: 'functional', stages: [] },
  { number: 4, key: 'modal', stages: [] },
];

/** "Trilha 1 · Teoria elementar" */
export const trailName = (t: TFunction, trail: Trail): string =>
  t('trails.name', { number: trail.number, title: t(`trails.titles.${trail.key}`) });
