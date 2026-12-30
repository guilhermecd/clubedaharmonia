import { CONTENT_VERSION, STAGES, findSubstage } from '@clube/games';
import { ConflictException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { StageProgress } from '../generated/prisma/client.js';
import type { PartState } from '../repositories/stage-progress.repository.js';
import { TrailService } from './trail.service.js';

const PART = 'T3.5';
const { substage } = findSubstage(PART)!;
const last = substage.levels;

/** The part's row in memory; `advance` fails `conflicts` times, as if another round had saved first. */
function setup(row: Partial<StageProgress>, conflicts = 0) {
  const state = {
    id: 'p1',
    level: last,
    goodRounds: 0,
    completedAt: null,
    contentVersion: CONTENT_VERSION,
    ...row,
  } as StageProgress;
  let left = conflicts;
  const progressRows = {
    find: async () => ({ ...state }),
    advance: async (_id: string, expected: PartState, next: PartState) => {
      if (left > 0) {
        left--;
        state.goodRounds += 1; // the other round's good round, saved first
        return false;
      }
      if (expected.goodRounds !== state.goodRounds) return false;
      Object.assign(state, next);
      return true;
    },
    // a part finished reads the trail again: nothing else open here
    addIfAbsent: async () => 0,
    claimReleased: async () => undefined,
    partRows: async () => [],
  };
  const none = async () => new Map();
  const service = new TrailService(
    progressRows as never,
    { releasedParts: none } as never,
    {} as never,
    {} as never,
    {} as never,
    { countFinishedInStage: async () => 1 } as never,
    {} as never,
    {
      trail: () => STAGES,
      findSubstage: (id: string) => findSubstage(id, STAGES),
      nextStage: () => undefined,
    } as never,
  );
  const finish = (correctCount: number, contentVersion = CONTENT_VERSION) =>
    service.applyFinishedRound({
      studentId: 's1',
      classroomsId: 'c1',
      substage: PART,
      correctCount,
      contentVersion,
      progressionModel: 'd11',
    });
  return { state, finish };
}

describe('TrailService.applyFinishedRound (no database)', () => {
  it('a good round on the last level counts', async () => {
    const { state, finish } = setup({});
    expect(await finish(9)).toMatchObject({ outcome: 'goodRound', goodRounds: 1 });
    expect(state.goodRounds).toBe(1);
  });

  it('another round saved first: it reads the part again and both count', async () => {
    const { state, finish } = setup({}, 1);
    await finish(10);
    expect(state.goodRounds).toBe(2);
  });

  it('the part kept changing: it gives up and the answer is sent again (nothing half saved)', async () => {
    const { finish } = setup({}, 5);
    await expect(finish(10)).rejects.toBeInstanceOf(ConflictException);
  });

  it('a round of another content version never moves this one', async () => {
    const { state, finish } = setup({});
    expect(await finish(10, '1.0')).toMatchObject({ outcome: 'repeat', goodRounds: 0 });
    expect(state.goodRounds).toBe(0);
  });
});
