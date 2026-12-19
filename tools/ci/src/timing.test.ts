import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ranEverything } from './last-full.ts';
import { secondsOf, timingTable } from './timing.ts';

const job = (name: string, conclusion: string | null, start?: string, end?: string) => ({
  name,
  conclusion,
  started_at: start ?? null,
  completed_at: end ?? null,
});

describe('timingTable', () => {
  it('rounds each job up to a whole minute and leaves out skipped and running jobs', () => {
    const jobs = [
      job('changes', 'success', '2026-12-19T10:00:00Z', '2026-12-19T10:00:20Z'),
      job('verify', 'success', '2026-12-19T10:00:30Z', '2026-12-19T10:06:31Z'),
      job('yaml', 'skipped'),
      job('check', null, '2026-12-19T10:20:00Z'),
    ];
    assert.equal(secondsOf(jobs[1]!), 361);
    const table = timingTable(jobs, 1230);
    assert.match(table, /\| changes \| success \| 0:20 \| 1 \|/);
    assert.match(table, /\| verify \| success \| 6:01 \| 7 \|/);
    assert.doesNotMatch(table, /yaml|\| check/);
    assert.match(table, /Billed minutes, without this last job: \*\*8\*\*/);
    assert.match(table, /wall clock\): 20:30/);
  });
});

describe('ranEverything', () => {
  const full = ['changes', 'quick', 'verify', 'e2e full (1/3)', 'e2e full (2/3)', 'e2e full (3/3)', 'check'];
  it('needs verify, check and every full shard passing', () => {
    assert.equal(ranEverything(full.map((name) => ({ name, conclusion: 'success' }))), true);
  });
  it('a run of one stage, a docs run or a failed shard is not complete', () => {
    const stage = full.map((name) => ({ name: name.replace('full', 'stage'), conclusion: 'success' }));
    assert.equal(ranEverything(stage), false);
    assert.equal(
      ranEverything([
        { name: 'quick', conclusion: 'success' },
        { name: 'check', conclusion: 'success' },
      ]),
      false,
    );
    const failed = full.map((name) => ({ name, conclusion: name === 'e2e full (2/3)' ? 'failure' : 'success' }));
    assert.equal(ranEverything(failed), false);
  });
});
