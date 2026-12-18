import { describe, expect, it } from 'vitest';
import {
  LEVEL_MAP_V1_TO_V2,
  T1,
  T2,
  T3,
  T4,
  STRUCTURE_V2,
  type VersionedProgress,
  levelV1toV2,
  levelV2toV1,
  migrateProgress,
  planMigration,
} from './index';

const row = (substage: string, level: number, goodRounds = 0, completed = false): VersionedProgress => ({
  substage,
  contentVersion: '1.0',
  level,
  goodRounds,
  completed,
});

describe('level maps from 1.0 to 2.0', () => {
  it('T1 follows the map of the T1 registro, part by part', () => {
    // T1.2: N1–N5 → N1–N5, N6 → N5
    expect([1, 2, 3, 4, 5, 6].map((l) => levelV1toV2('T1.2', l))).toEqual([1, 2, 3, 4, 5, 5]);
    // T1.4: N1/N2 → N1, N3 → N2, N4 → N3
    expect([1, 2, 3, 4].map((l) => levelV1toV2('T1.4', l))).toEqual([1, 1, 2, 3]);
    // T1.6: N1 → N1, N2/N3 → N2, N4 → N3
    expect([1, 2, 3, 4].map((l) => levelV1toV2('T1.6', l))).toEqual([1, 2, 2, 3]);
    // same numbers: T1.1, T1.3, T1.5, T1.7 (T1.7 gains a level 3)
    expect([1, 2, 3, 4].map((l) => levelV1toV2('T1.3', l))).toEqual([1, 2, 3, 4]);
    expect([1, 2].map((l) => levelV1toV2('T1.7', l))).toEqual([1, 2]);
  });

  it('every level of 1.0 of T1 to T4 has a level in 2.0, within its levels, never going back', () => {
    for (const stage of [T1, T2, T3, T4])
      for (const s of stage.substages) {
        const v2 = STRUCTURE_V2[stage.id as 'T1']!.find((p) => p.id === s.id)!;
        const mapped = Array.from({ length: s.levels }, (_, i) => levelV1toV2(s.id, i + 1));
        for (const level of mapped) expect(level, s.id).toBeGreaterThanOrEqual(1);
        for (const level of mapped) expect(level, s.id).toBeLessThanOrEqual(v2.levels);
        // a higher level in 1.0 is never a lower one in 2.0
        expect(
          [...mapped].sort((a, b) => a - b),
          s.id,
        ).toEqual(mapped);
      }
  });

  it('only T1 has maps: T2, T3 and T4 kept their structure', () => {
    expect(Object.keys(LEVEL_MAP_V1_TO_V2).every((id) => id.startsWith('T1.'))).toBe(true);
    for (const stage of [T2, T3, T4])
      for (const s of stage.substages) {
        const v2 = STRUCTURE_V2[stage.id as 'T2']!.find((p) => p.id === s.id)!;
        expect(v2.levels, s.id).toBe(s.levels);
      }
  });

  it('going back without a saved copy lands on a 1.0 level that maps to the same place or before it', () => {
    for (const stage of [T1, T2, T3, T4])
      for (const v2 of STRUCTURE_V2[stage.id as 'T1']!) {
        for (let level = 1; level <= v2.levels; level++) {
          const back = levelV2toV1(v2.id, level);
          expect(levelV1toV2(v2.id, back), `${v2.id} N${level}`).toBeLessThanOrEqual(level);
        }
      }
  });
});

describe('moving a part to another version', () => {
  it('a part in progress goes to the matching level, with no good rounds of the other version', () => {
    expect(migrateProgress(row('T1.4', 3, 1), '2.0')).toEqual({
      progress: { substage: 'T1.4', contentVersion: '2.0', level: 2, goodRounds: 0, completed: false },
      change: 'moved',
    });
  });

  it('a finished part stays finished, under the version it was finished in (no new evidence)', () => {
    const done = row('T4.8', 1, 2, true);
    expect(migrateProgress(done, '2.0')).toEqual({ progress: done, change: 'keptCompleted' });
  });

  it('running it again changes nothing (idempotent)', () => {
    const once = migrateProgress(row('T1.2', 6), '2.0').progress;
    expect(migrateProgress(once, '2.0')).toEqual({ progress: once, change: 'unchanged' });
  });

  it('going back with the saved copy restores the 1.0 level and its good rounds', () => {
    const before = row('T1.6', 4, 1);
    const moved = migrateProgress(before, '2.0').progress;
    expect(moved).toMatchObject({ level: 3, goodRounds: 0, contentVersion: '2.0' });
    expect(migrateProgress(moved, '1.0', before).progress).toEqual(before);
  });

  it('going back without a copy (started on 2.0) takes the first 1.0 level of that place', () => {
    const started: VersionedProgress = { ...row('T1.4', 1), contentVersion: '2.0' };
    expect(migrateProgress(started, '1.0').progress).toMatchObject({ contentVersion: '1.0', level: 1, goodRounds: 0 });
    const later: VersionedProgress = { ...row('T1.4', 3), contentVersion: '2.0' };
    expect(migrateProgress(later, '1.0').progress.level).toBe(4);
  });
});

describe('T4.8 replaced in 2.0 (stems → listening): the migration plan', () => {
  const row = (substage: string, level: number, goodRounds: number, completed: boolean) =>
    ({ substage, contentVersion: '1.0', level, goodRounds, completed }) as const;

  it('finished in 1.0: stays finished under 1.0, the new T4.8 is offered, nothing is locked again', () => {
    const [step] = planMigration([row('T4.8', 2, 2, true)], '2.0');
    expect(step).toMatchObject({ change: 'keptCompleted', newContentOffered: true });
    expect(step!.after).toEqual(step!.before);
  });

  it('in progress in 1.0: goes to the only level of the new part, with no good rounds of the stems', () => {
    const [step] = planMigration([row('T4.8', 2, 1, false)], '2.0');
    expect(step).toMatchObject({ change: 'moved', newContentOffered: false });
    expect(step!.after).toMatchObject({ contentVersion: '2.0', level: 1, goodRounds: 0, completed: false });
  });

  it('other parts finished stay finished, with nothing offered; the plan run on its result changes nothing', () => {
    const steps = planMigration([row('T4.7', 2, 2, true), row('T4.5', 2, 1, false), row('T4.8', 1, 0, true)], '2.0');
    expect(steps.map((s) => [s.change, s.newContentOffered])).toEqual([
      ['keptCompleted', false],
      ['moved', false],
      ['keptCompleted', true],
    ]);
    const again = planMigration(
      steps.map((s) => s.after),
      '2.0',
    );
    expect(again.filter((s) => s.change === 'moved')).toEqual([]);
  });
});
