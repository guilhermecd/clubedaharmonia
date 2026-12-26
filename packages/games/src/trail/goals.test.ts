import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ptBR } from '@clube/i18n';
import { describe, expect, it } from 'vitest';
import { GOAL_SOURCES, type GoalKey, partGoalKey, stageGoalKeys } from './goals';
import { STAGES } from './stages';

const TRILHA = fileURLToPath(new URL('../../../../docs/trilha/', import.meta.url));
const folder = (stage: string) =>
  readdirSync(TRILHA, { withFileTypes: true }).find(
    (entry) => entry.isDirectory() && entry.name.startsWith(`${stage}-`),
  )?.name;

/**
 * The structured source of a stage, `CONFIGURACAO.yaml`, where its objectives are declared. Never the
 * Markdown: a change only in docs runs no test of the app (tools/ci, `select.test.ts`).
 */
function officialText(stage: string): string {
  return readFileSync(`${TRILHA}${folder(stage)}/CONFIGURACAO.yaml`, 'utf8');
}

/** The text of a goal key in pt-BR (`trail.goals.parts.T3.5`). */
function text(key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], ptBR);
}

const built = STAGES.filter((stage) => stage.substages.length > 0);

describe('goals on the trail', () => {
  it.each(built.map((s) => s.id))('%s has 2 to 4 goals', (stage) => {
    const keys = stageGoalKeys(stage);
    expect(keys.length).toBeGreaterThanOrEqual(2);
    expect(keys.length).toBeLessThanOrEqual(4);
  });

  it('every playable part has its sentence', () => {
    for (const stage of built)
      for (const part of stage.substages.filter((s) => s.assetsReady))
        expect(partGoalKey(part.id), part.id).toBeDefined();
  });

  it('every key has a pt-BR text, and every text a key with its objectives', () => {
    for (const key of Object.keys(GOAL_SOURCES)) expect(typeof text(key), key).toBe('string');
    const { stages, parts } = ptBR.trail.goals as unknown as Record<string, Record<string, Record<string, string>>>;
    const texts = [
      ...Object.entries(stages!).flatMap(([s, items]) => Object.keys(items).map((n) => `trail.goals.stages.${s}.${n}`)),
      ...Object.entries(parts!).flatMap(([s, items]) => Object.keys(items).map((n) => `trail.goals.parts.${s}.${n}`)),
    ];
    for (const key of texts) expect(GOAL_SOURCES[key as GoalKey], key).toBeDefined();
  });

  it('every objective cited exists in the CONFIGURACAO.yaml of its stage', () => {
    for (const [key, ids] of Object.entries(GOAL_SOURCES)) {
      expect(ids.length, key).toBeGreaterThan(0);
      // the stage is in the key (`trail.goals.parts.T6.3`); up to T5 also in the id (`T3-O05`)
      const stage = key.split('.')[3]!;
      for (const id of ids) {
        if (id.includes('-O')) expect(id.split('-')[0], key).toBe(stage);
        expect(officialText(stage), `${key}: ${id}`).toMatch(new RegExp(`\\b${id}\\b`));
      }
    }
  });
});
