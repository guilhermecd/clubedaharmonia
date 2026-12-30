import { ptBR } from '@clube/i18n';
import { describe, expect, it } from 'vitest';
import { planDailyChallenge } from '../modes';
import {
  AUTHORIZED_STAGES,
  NEW_PROGRESS,
  STAGES,
  STAGE_IDS,
  T1,
  T2,
  T3,
  T4,
  applyRound,
  availableStages,
  estimateParts,
  nextClosedPart,
  findSubstage,
  firstOpenPart,
  minimumRounds,
  readySubstages,
  trailFor,
  type Substage,
  type SubstageProgress,
} from './index';
import { TRAIL_T1_T4 } from '../testing/partial-trail';

const substageTitle = (id: string) => {
  const [stage, n] = id.split('.') as [string, string];
  return (ptBR.trail.substages as Record<string, Record<string, string>>)[stage]![n];
};

describe('the stages open in an environment', () => {
  it('production: none authorized until an express decision of the owner', () => {
    expect(AUTHORIZED_STAGES).toEqual([]);
    expect(availableStages('authorized')).toEqual([]);
    const trail = trailFor(availableStages('authorized'));
    expect(trail.map((s) => s.id)).toEqual([...STAGE_IDS]);
    expect(trail.every((s) => s.substages.length === 0)).toBe(true);
  });

  it('homologação and development: the 12 stages, whatever is authorized', () => {
    expect(availableStages('implemented')).toEqual([...STAGE_IDS]);
    expect(availableStages('implemented', ['T1'])).toEqual([...STAGE_IDS]);
  });

  it('a partial authorization opens only its stages, in trail order', () => {
    expect(availableStages('authorized', ['T3', 'T1'])).toEqual(['T1', 'T3']);
  });

  it('a student starts on the first open part, or nowhere when no stage is open', () => {
    expect(firstOpenPart(STAGES)?.substage.id).toBe('T1.1');
    expect(firstOpenPart(trailFor(['T3', 'T4']))).toMatchObject({ stage: { id: 'T3' }, substage: { id: 'T3.1' } });
    expect(firstOpenPart(trailFor([]))).toBeUndefined();
    expect(nextClosedPart(trailFor([]), new Set())).toBeUndefined();
  });

  it('no stage open: no Desafio do dia, with or without students', () => {
    expect(planDailyChallenge(trailFor([]), [], 'c1', '2026-12-30')).toBeUndefined();
    expect(planDailyChallenge(trailFor([]), [new Map()], 'c1', '2026-12-30')).toBeUndefined();
    expect(planDailyChallenge(trailFor(['T3']), [], 'c1', '2026-12-30')?.substage).toBe('T3.1');
  });
});

describe('trail sheets as data', () => {
  it('has the 12 stages of phase 1 in order, with titles', () => {
    expect(TRAIL_T1_T4.map((s) => s.id)).toEqual([...STAGE_IDS]);
    for (const stage of TRAIL_T1_T4) expect(ptBR.trail.stages[stage.id]).toBeTruthy();
    expect(TRAIL_T1_T4.filter((s) => s.substages.length > 0).map((s) => s.id)).toEqual(['T1', 'T2', 'T3', 'T4']);
  });

  it('every part has a title, and a card text when it says so', () => {
    const cards = ptBR.trail.card as unknown as Record<string, Record<string, { title: string; text: string }>>;
    for (const stage of TRAIL_T1_T4)
      for (const s of stage.substages) {
        expect(substageTitle(s.id), s.id).toBeTruthy();
        const [st, n] = s.id.split('.') as [string, string];
        expect(Boolean(cards[st]?.[n]), s.id).toBe(s.hasCard);
      }
  });

  it('every part of T1 is ready, T1.6 with the voice', () => {
    expect(readySubstages(T1).map((s) => s.id)).toEqual(['T1.1', 'T1.2', 'T1.3', 'T1.4', 'T1.5', 'T1.6', 'T1.7']);
  });

  it('finds a part by its code', () => {
    expect(findSubstage('T2.3')).toMatchObject({ stage: { id: 'T2' }, index: 2 });
    expect(findSubstage('T13.1')).toBeUndefined();
  });
});

describe('passing rule', () => {
  const part = (levels: number, finalRoundsToPass?: number): Substage => ({
    id: 'X.1',
    game: 'lightning',
    levels,
    assetsReady: true,
    hasCard: false,
    ...(finalRoundsToPass ? { finalRoundsToPass } : {}),
  });
  const at = (level: number, goodRounds = 0): SubstageProgress => ({ level, goodRounds, completed: false });

  it('8 or more passes to the next level', () => {
    expect(applyRound(part(3), NEW_PROGRESS, 8)).toEqual({ progress: at(2), outcome: 'levelUp' });
    expect(applyRound(part(3), at(2), 10)).toEqual({ progress: at(3), outcome: 'levelUp' });
  });

  it('fewer than 8 keeps the level and loses nothing', () => {
    expect(applyRound(part(3), at(2), 7)).toEqual({ progress: at(2), outcome: 'repeat' });
    expect(applyRound(part(3), at(3, 1), 0)).toEqual({ progress: at(3, 1), outcome: 'repeat' });
  });

  it('the last level needs 2 good rounds, not in a row', () => {
    let step = applyRound(part(2), at(2), 9);
    expect(step).toEqual({ progress: at(2, 1), outcome: 'goodRound' });
    step = applyRound(part(2), step.progress, 5);
    expect(step.outcome).toBe('repeat');
    step = applyRound(part(2), step.progress, 8);
    expect(step).toEqual({ progress: { level: 2, goodRounds: 2, completed: true }, outcome: 'substageDone' });
  });

  it('the closing review needs 3 good rounds', () => {
    let progress = at(2);
    for (const expected of ['goodRound', 'goodRound', 'substageDone'] as const) {
      const step = applyRound(part(2, 3), progress, 8);
      expect(step.outcome).toBe(expected);
      progress = step.progress;
    }
    expect(progress.completed).toBe(true);
  });

  it('a part with one level needs 2 good rounds on it', () => {
    expect(applyRound(part(1), NEW_PROGRESS, 10).outcome).toBe('goodRound');
  });

  it('a finished part stays finished', () => {
    const done = { level: 2, goodRounds: 2, completed: true };
    expect(applyRound(part(2), done, 0)).toEqual({ progress: done, outcome: 'substageDone' });
  });

  it('each sheet can be finished in exactly its minimum rounds', () => {
    for (const stage of [T1, T2, T3, T4])
      for (const s of stage.substages) {
        let progress = NEW_PROGRESS;
        let rounds = 0;
        while (!progress.completed) {
          progress = applyRound(s, progress, 10).progress;
          rounds += 1;
        }
        expect(rounds, s.id).toBe(minimumRounds(s));
      }
  });
});

describe('teacher helpers', () => {
  it('estimates the rounds of an assignment from the sheets', () => {
    const t2 = ['T2.3', 'T2.4', 'T2.5', 'T2.6', 'T2.7', 'T2.8'];
    const estimate = estimateParts(t2);
    expect(estimate.parts).toBe(6);
    expect(estimate.rounds).toBe(t2.reduce((sum, id) => sum + minimumRounds(findSubstage(id)!.substage), 0));
    expect(estimate.minMinutes).toBeLessThanOrEqual(estimate.maxMinutes);
    expect(estimateParts([])).toEqual({ parts: 0, rounds: 0, minMinutes: 0, maxMinutes: 0 });
  });

  it('the next part to open is the first one of the trail not open yet', () => {
    expect(nextClosedPart(TRAIL_T1_T4, new Set(['T1.1']))?.id).toBe('T1.2');
    expect(nextClosedPart(TRAIL_T1_T4, new Set(['T1.1', 'T1.2', 'T3.1']))?.id).toBe('T1.3');
    const t1 = readySubstages(T1).map((s) => s.id);
    expect(nextClosedPart(TRAIL_T1_T4, new Set(t1))?.id).toBe('T2.1');
    // opened by hand ahead of the trail: goes on from there, then back to what was skipped
    expect(nextClosedPart(TRAIL_T1_T4, new Set(['T1.1', 'T2.1']), 'T2.1')?.id).toBe('T2.2');
    expect(nextClosedPart(TRAIL_T1_T4, new Set(['T1.1', 'T3.8']), 'T3.8')?.id).toBe('T4.1');
    expect(nextClosedPart(TRAIL_T1_T4, new Set(['T1.1', 'T4.9']), 'T4.9')?.id).toBe('T1.2');
  });
});
