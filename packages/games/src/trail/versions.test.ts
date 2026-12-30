import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { ptBR } from '@clube/i18n';
import { levelSpec } from '../v2';
import {
  NEW_PROGRESS,
  REVISED_STAGES,
  type PartShape,
  type ProgressionModel,
  type RevisedStageId,
  type SubstageProgress,
  applyRound,
  findStage,
  minimumRounds,
} from './index';
import { TRAIL_T1_T4 } from '../testing/partial-trail';

/** One part of a revised YAML, read the same way whatever the stage's own layout. */
interface SheetPart {
  id: string;
  title: string;
  /** Objective of each level, level 1 first. */
  objectives: string[];
  d11: number;
  pilot: number;
}

const FOLDERS: Record<RevisedStageId, string> = {
  T1: 'T1-o-som',
  T2: 'T2-notas-no-teclado',
  T3: 'T3-pauta-e-clave-de-sol',
  T4: 'T4-clave-de-fa-e-linhas-suplementares',
};

/* eslint-disable @typescript-eslint/no-explicit-any -- the four YAML files have four layouts */
/**
 * The `CONFIGURACAO.yaml` of a stage (version 2.0, the official one). Each stage wrote its
 * revision with its own layout (T1: objectives inside the parts, with good rounds per level; T2:
 * `levelSpecs`; T3 and T4: a list of objectives apart, with rounds per part). The approved files
 * stay as they are: this reads each one.
 */
function revisedSheet(stage: RevisedStageId): { stage: string; parts: SheetPart[] } {
  const path = fileURLToPath(new URL(`../../../../docs/trilha/${FOLDERS[stage]}/CONFIGURACAO.yaml`, import.meta.url));
  const yaml = parse(readFileSync(path, 'utf8')) as any;
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const parts: SheetPart[] = (yaml.substages as any[]).map((s) => {
    switch (stage) {
      case 'T1': {
        const levels = [...s.objectives].sort((a: any, b: any) => a.level - b.level);
        expect(levels.length, s.id).toBe(s.levels);
        return {
          id: s.id,
          title: s.title,
          objectives: levels.map((o: any) => o.id),
          d11: sum(levels.map((o: any) => o.legacyGoodRounds)),
          pilot: sum(levels.map((o: any) => o.pilotGoodRounds)),
        };
      }
      case 'T2': {
        const levels = [...s.levelSpecs].sort((a: any, b: any) => a.level - b.level);
        expect(levels.length, s.id).toBe(s.levels);
        return {
          id: s.id,
          title: s.title,
          objectives: levels.map((l: any) => l.objectiveId),
          d11: sum(levels.map((l: any) => l.D11Rounds)),
          pilot: sum(levels.map((l: any) => l.pilotRounds)),
        };
      }
      default: {
        const own = (yaml.objectives as any[])
          .filter((o) => o.part === s.id)
          .sort((a, b) => a.level - b.level)
          .map((o) => o.id);
        expect(own, s.id).toEqual(s.objectives);
        expect(own.length, s.id).toBe(s.levels);
        return { id: s.id, title: s.title, objectives: own, d11: s.roundsD11, pilot: s.roundsPilot };
      }
    }
  });
  return { stage: yaml.stage, parts };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Fewest rounds of a stage: every round with 10 right. */
function playToTheEnd(parts: readonly PartShape[], model: ProgressionModel): number {
  let rounds = 0;
  for (const part of parts) {
    let progress: SubstageProgress = NEW_PROGRESS;
    while (!progress.completed) {
      progress = applyRound(part, progress, 10, model).progress;
      rounds += 1;
    }
  }
  return rounds;
}

/** The parts of a stage as the app plays them. */
const partsOf = (stage: RevisedStageId) => findStage(stage, TRAIL_T1_T4)!.substages;
/** The objective of each level of a part, level 1 first, from its recipes. */
const objectivesOf = (part: PartShape) =>
  Array.from({ length: part.levels }, (_, i) => levelSpec(part.id, i + 1)?.objective);
const titleOf = (id: string) => {
  const [stage, n] = id.split('.') as [string, string];
  return (ptBR.trail.substages as Record<string, Record<string, string>>)[stage]![n];
};

describe('the trail as data (CONFIGURACAO.yaml of each stage, version 2.0)', () => {
  // metodologia v3.0 §1 and conferência transversal: levels, D11 rounds and pilot rounds
  it.each([
    ['T1', 22, 30, 23],
    ['T2', 18, 27, 19],
    ['T3', 16, 25, 17],
    ['T4', 14, 24, 15],
  ] as const)(
    '%s: parts, levels and objectives match; %i levels, %i rounds (D11), %i (pilot)',
    (stage, levels, d11, pilot) => {
      const sheet = revisedSheet(stage);
      const parts = partsOf(stage);
      expect(sheet.stage).toBe(stage);
      expect(parts.map((p) => p.id)).toEqual(sheet.parts.map((p) => p.id));
      sheet.parts.forEach((fromSheet, i) => {
        const part = parts[i]!;
        expect(objectivesOf(part), part.id).toEqual(fromSheet.objectives);
        expect(titleOf(part.id), part.id).toBe(fromSheet.title);
        expect(part.finalRoundsToPass !== undefined, part.id).toBe(fromSheet.d11 > part.levels + 1);
        expect(minimumRounds(part, 'd11'), `${part.id} D11`).toBe(fromSheet.d11);
        expect(minimumRounds(part, 'pilot'), `${part.id} pilot`).toBe(fromSheet.pilot);
      });
      expect(parts.reduce((sum, p) => sum + p.levels, 0)).toBe(levels);
      expect(playToTheEnd(parts, 'd11')).toBe(d11);
      expect(playToTheEnd(parts, 'pilot')).toBe(pilot);
    },
  );

  it('T1 to T4 together: 70 levels, 106 rounds (D11), 74 (pilot)', () => {
    const all = REVISED_STAGES.flatMap(partsOf);
    expect(all.reduce((sum, p) => sum + p.levels, 0)).toBe(70);
    expect(playToTheEnd(all, 'd11')).toBe(106);
    expect(playToTheEnd(all, 'pilot')).toBe(74);
  });
});

describe('hybrid model (pilot)', () => {
  const part = (levels: number, finalRoundsToPass?: number) => ({
    id: 'X.1',
    levels,
    ...(finalRoundsToPass ? { finalRoundsToPass } : {}),
  });
  const at = (level: number, goodRounds = 0): SubstageProgress => ({ level, goodRounds, completed: false });

  it('one good round finishes the last level of a regular part', () => {
    expect(applyRound(part(2), at(2), 8, 'pilot')).toEqual({
      progress: { level: 2, goodRounds: 1, completed: true },
      outcome: 'substageDone',
    });
  });

  it('the closing review needs 2 good rounds, added up across failed rounds (D17)', () => {
    let step = applyRound(part(2, 3), at(2), 9, 'pilot');
    expect(step.outcome).toBe('goodRound');
    step = applyRound(part(2, 3), step.progress, 4, 'pilot');
    expect(step).toEqual({ progress: at(2, 1), outcome: 'repeat' });
    step = applyRound(part(2, 3), step.progress, 8, 'pilot');
    expect(step.outcome).toBe('substageDone');
  });

  it('switching model keeps the good rounds already made', () => {
    // one good round under D11 on a review; the class moves to the pilot: one more finishes it
    const underD11 = applyRound(part(2, 3), at(2), 10, 'd11').progress;
    expect(underD11.goodRounds).toBe(1);
    expect(applyRound(part(2, 3), underD11, 10, 'pilot').outcome).toBe('substageDone');
    // and back: the pilot's good round still counts for D11
    const underPilot = applyRound(part(2, 3), at(2), 10, 'pilot').progress;
    expect(applyRound(part(2, 3), underPilot, 10, 'd11')).toEqual({ progress: at(2, 2), outcome: 'goodRound' });
  });

  it('without a model, the rule is D11', () => {
    expect(applyRound(part(1), NEW_PROGRESS, 10).outcome).toBe('goodRound');
  });
});
