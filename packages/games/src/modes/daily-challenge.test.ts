import { describe, expect, it } from 'vitest';
import { levelSpec, levelsOf } from '../v2';
import { HOMOLOGATION_TRAIL, classAt, dayAfter, partsOf, scenarios, simulate, varietyOf } from './challenge-simulation';
import {
  CHALLENGE_LEVELS,
  challengeLevels,
  challengePartOf,
  challengeParts,
  drawDailyChallenge,
  planDailyChallenge,
} from './daily-challenge';
import { TRAIL_T1_T4 } from '../testing/partial-trail';

const CLASS = '11111111-1111-4111-8111-111111111111';
const DAY = '2027-01-05';

describe('Desafio do dia: what the class may be asked', () => {
  it('only parts open to every student, never the review of a stage; a class with no one has T1.1', () => {
    const reach = classAt(TRAIL_T1_T4, [
      { done: ['T1.1', 'T1.2', 'T1.3'], playing: ['T1.4', 1] },
      { done: ['T1.1'], playing: ['T1.2', 3] },
    ]);
    expect(challengeParts(TRAIL_T1_T4, reach).map((p) => p.id)).toEqual(['T1.1', 'T1.2']);
    expect(challengeParts(TRAIL_T1_T4, []).map((p) => p.id)).toEqual(['T1.1']);
    const done = classAt(TRAIL_T1_T4, [{ done: partsOf(TRAIL_T1_T4, 'T1', 'T2') }]);
    expect(challengeParts(TRAIL_T1_T4, done).map((p) => p.id)).not.toContain('T2.8');
  });

  it('the levels every student has passed, the last ones; level 1 while someone has not passed it', () => {
    const reach = classAt(TRAIL_T1_T4, [{ done: ['T1.2'] }, { done: [], playing: ['T1.2', 4] }]);
    // passed by all: 1 to 3 → the last two
    expect(challengeLevels('T1.2', reach)).toEqual([2, 3]);
    expect(CHALLENGE_LEVELS).toBe(2);
    expect(challengeLevels('T1.2', classAt(TRAIL_T1_T4, [{ done: [], playing: ['T1.2', 1] }]))).toEqual([1]);
    expect(challengeLevels('T1.2', classAt(TRAIL_T1_T4, [{ done: ['T1.2'] }]))).toEqual([
      levelsOf('T1.2') - 1,
      levelsOf('T1.2'),
    ]);
  });

  it('every part once before any comes again, and never yesterday’s part again', () => {
    const parts = ['T2.1', 'T2.2', 'T2.3', 'T2.4', 'T2.5'];
    const asked = new Map<string, string>();
    const days = Array.from({ length: 15 }, (_, d) => {
      const date = dayAfter(DAY, d);
      const part = challengePartOf(parts, CLASS, date, asked);
      asked.set(part, date);
      return part;
    });
    for (let cycle = 0; cycle < 3; cycle++) {
      expect(new Set(days.slice(cycle * 5, cycle * 5 + 5)).size).toBe(5);
    }
    for (let d = 1; d < days.length; d++) expect(days[d]).not.toBe(days[d - 1]);
    expect(challengePartOf(['T1.1'], CLASS, DAY, new Map([['T1.1', dayAfter(DAY, -1)]]))).toBe('T1.1');
  });

  it('taking turns with earlier stages, each group still goes through all of its parts (an even count too)', () => {
    // 4 parts of T2 open to all (an even count: every other day must not halve them), T1 behind
    const reach = classAt(TRAIL_T1_T4, [
      { done: [...partsOf(TRAIL_T1_T4, 'T1'), 'T2.1', 'T2.2', 'T2.3'], playing: ['T2.4', 1] },
    ]);
    const asked = new Map<string, string>();
    const plans = Array.from({ length: 28 }, (_, d) => {
      const date = dayAfter(DAY, d);
      const plan = planDailyChallenge(TRAIL_T1_T4, reach, CLASS, date, asked)!;
      asked.set(plan.substage, date);
      return plan;
    });
    const t2 = plans.filter((p) => p.stage === 'T2').map((p) => p.substage);
    const t1 = plans.filter((p) => p.stage === 'T1').map((p) => p.substage);
    expect(t2).toHaveLength(14);
    for (let i = 0; i + 4 <= t2.length; i += 4) expect(new Set(t2.slice(i, i + 4)).size).toBe(4);
    for (let i = 0; i + 7 <= t1.length; i += 7) expect(new Set(t1.slice(i, i + 7)).size).toBe(7);
  });

  it('when parts open or close, the new ones come soon and the rest goes on without repeating', () => {
    const asked = new Map<string, string>();
    const play = (parts: string[], from: number, days: number) =>
      Array.from({ length: days }, (_, i) => {
        const date = dayAfter(DAY, from + i);
        const part = challengePartOf(parts, CLASS, date, asked);
        asked.set(part, date);
        return part;
      });
    const first = play(['T2.1', 'T2.2', 'T2.3', 'T2.4'], 0, 2);
    // two parts open midway: before anything comes again, the 4 not asked yet (2 old, 2 new)
    const next = play(['T2.1', 'T2.2', 'T2.3', 'T2.4', 'T2.5', 'T2.6'], 2, 4);
    expect(new Set([...first, ...next]).size).toBe(6);
    // one closes (a release taken back): the others go on, the closed one never asked
    const after = play(['T2.1', 'T2.2', 'T2.4', 'T2.5', 'T2.6'], 6, 5);
    expect(after).not.toContain('T2.3');
    expect(new Set(after).size).toBe(5);
  });

  it('the same class and day always give the same challenge; another class, another order', () => {
    const reach = classAt(TRAIL_T1_T4, [{ done: partsOf(TRAIL_T1_T4, 'T1', 'T2', 'T3', 'T4') }]);
    const a = planDailyChallenge(TRAIL_T1_T4, reach, CLASS, DAY)!;
    expect(planDailyChallenge(TRAIL_T1_T4, reach, CLASS, DAY)).toEqual(a);
    expect(drawDailyChallenge(a, CLASS, DAY)).toEqual(drawDailyChallenge(a, CLASS, DAY));
    const days = (id: string) =>
      Array.from({ length: 10 }, (_, d) => planDailyChallenge(TRAIL_T1_T4, reach, id, dayAfter(DAY, d))!.substage);
    expect(days(CLASS)).not.toEqual(days('22222222-2222-4222-8222-222222222222'));
  });

  it('days take turns between the latest stage of the class and the earlier ones', () => {
    const reach = classAt(TRAIL_T1_T4, [
      { done: [...partsOf(TRAIL_T1_T4, 'T1'), 'T2.1', 'T2.2'], playing: ['T2.3', 1] },
    ]);
    const stages = Array.from({ length: 20 }, (_, d) =>
      planDailyChallenge(TRAIL_T1_T4, reach, CLASS, dayAfter(DAY, d))!,
    );
    expect(stages.filter((p) => p.stage === 'T2').length).toBe(10);
    expect(stages.filter((p) => p.stage === 'T1').length).toBe(10);
    for (const [i, plan] of stages.entries()) {
      if (i > 0) expect(plan.stage).not.toBe(stages[i - 1]!.stage);
    }
  });
});

describe('Desafio do dia: the questions', () => {
  it('are the 2.0 recipes of the part and levels of the day, 10 of them, with their evidence', () => {
    for (const scenario of scenarios()) {
      for (const day of simulate(scenario, CLASS, DAY, 30)) {
        expect(day.questions, scenario.name).toHaveLength(10);
        for (const q of day.questions) {
          expect(q.substage).toBe(day.substage);
          expect(day.levels).toContain(q.level);
          // the objective of the level of the sheet (2.0): never a question without evidence
          expect(q.evidence?.objective).toBe(levelSpec(q.substage, q.level)!.objective);
        }
        // two levels: half of each
        if (day.levels.length === 2) {
          expect(day.questions.filter((q) => q.level === day.levels[0]).length).toBe(5);
        }
      }
    }
  });

  it('production asks T1 to T4 only; homologação also T5, once the class has it', () => {
    const done = partsOf(TRAIL_T1_T4, 'T1', 'T2', 'T3', 'T4');
    for (let d = 0; d < 60; d++) {
      const plan = planDailyChallenge(TRAIL_T1_T4, classAt(TRAIL_T1_T4, [{ done }]), CLASS, dayAfter(DAY, d))!;
      expect(plan.stage).toMatch(/^T[1-4]$/);
    }
    const t5 = [...partsOf(HOMOLOGATION_TRAIL, 'T1', 'T2', 'T3', 'T4'), 'T5.1', 'T5.2'];
    const asked = new Set(
      Array.from(
        { length: 20 },
        (_, d) =>
          planDailyChallenge(HOMOLOGATION_TRAIL, classAt(HOMOLOGATION_TRAIL, [{ done: t5 }]), CLASS, dayAfter(DAY, d))!
            .stage,
      ),
    );
    expect(asked).toContain('T5');
  });
});

describe('Desafio do dia: 90 days in a row', () => {
  const results = scenarios().map((scenario) => ({
    scenario,
    variety: varietyOf(simulate(scenario, CLASS, DAY, 90), scenario.reach(89)),
  }));

  it('never asks a part or a level some student does not have', () => {
    for (const { scenario, variety } of results) expect(variety.daysBeyondTheClass, scenario.name).toBe(0);
  });

  it('never the same part two days in a row, while the class has more than one', () => {
    for (const { scenario, variety } of results) {
      if (variety.distinctParts > 1) expect(variety.sameAsYesterday, scenario.name).toBe(0);
    }
  });

  it('varied: many families and questions, few asked again within a week, once the class has more to ask', () => {
    const by = (name: string) => results.find((r) => r.scenario.name === name)!.variety;
    // the class has only T1.1: the repetition its bank needs (documented)
    expect(by('new class (T1.1)').distinctParts).toBe(1);
    for (const name of ['in T2', 'end of T3', 'T1 to T4 done', 'moving on in T2 (a part every 9 days)']) {
      const v = by(name);
      expect(v.distinctQuestions, name).toBeGreaterThan(60);
      expect(v.sameQuestionWithin7Days, name).toBeLessThan(15);
      expect(v.distinctFamilies, name).toBeGreaterThan(40);
      expect(v.topFamilyShare, name).toBeLessThan(10);
    }
    expect(by('T1 to T4 done').distinctParts).toBeGreaterThanOrEqual(25);
  });

  it('the right answer is not always in the same place', () => {
    for (const { scenario, variety } of results) {
      const places = Object.values(variety.rightAnswerPlaces);
      const all = places.reduce((a, b) => a + b, 0);
      expect(Math.max(...places) / all, scenario.name).toBeLessThan(0.6);
    }
  });
});
