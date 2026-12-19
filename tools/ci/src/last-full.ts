/**
 * For the nightly run: the commit of the last run of this workflow on main that ran the whole suite
 * and passed. Failed, cancelled or partial runs don't count, so a failure is tried again the next night.
 * Prints the commit, or nothing if none is found (then the nightly run tests everything).
 */
import { appendFileSync } from 'node:fs';
import type { Job } from './timing.ts';

/** The browser jobs of a run that tested everything are named `e2e full (1/3)`, `(2/3)`, `(3/3)`. */
export const SHARDS = 3;

/** Whether the jobs of a run show the whole suite, passing: every check and every browser shard. */
export function ranEverything(jobs: readonly Pick<Job, 'name' | 'conclusion'>[]): boolean {
  const passed = (name: string) => jobs.some((job) => job.name === name && job.conclusion === 'success');
  const shards = Array.from({ length: SHARDS }, (_, i) => `e2e full (${i + 1}/${SHARDS})`);
  return passed('verify') && passed('check') && shards.every(passed);
}

interface Run {
  id: number;
  head_sha: string;
  event: string;
}

async function main(): Promise<void> {
  const { GITHUB_API_URL, GITHUB_REPOSITORY, GITHUB_TOKEN, GITHUB_OUTPUT, WORKFLOW = 'ci.yml' } = process.env;
  const repo = `${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}`;
  const headers = { authorization: `Bearer ${GITHUB_TOKEN}`, accept: 'application/vnd.github+json' };
  const get = async <T>(path: string): Promise<T> => {
    const response = await fetch(`${repo}${path}`, { headers });
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return (await response.json()) as T;
  };

  const { workflow_runs: runs } = await get<{ workflow_runs: Run[] }>(
    `/actions/workflows/${WORKFLOW}/runs?branch=main&status=success&per_page=40`,
  );
  let sha = '';
  for (const run of runs.filter((r) => ['push', 'schedule', 'workflow_dispatch'].includes(r.event))) {
    const { jobs } = await get<{ jobs: Job[] }>(`/actions/runs/${run.id}/jobs?per_page=100`);
    if (ranEverything(jobs)) {
      sha = run.head_sha;
      console.warn(`last complete run that passed: ${run.id} (${run.event}) at ${sha}`);
      break;
    }
  }
  if (!sha) console.warn('no complete run that passed was found: the nightly run tests everything');
  if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, `sha=${sha}\n`);
}

if (import.meta.main) await main();
