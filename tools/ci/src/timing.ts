/**
 * Writes to the summary of the run how long each job took and how many minutes GitHub bills
 * (each job is rounded up to a whole minute). Runs in the last job; it never decides the result.
 */
import { appendFileSync } from 'node:fs';

/** A job of the run, as the GitHub API gives it. */
export interface Job {
  name: string;
  conclusion: string | null;
  started_at: string | null;
  completed_at: string | null;
}

/** Seconds a job ran, or `null` if it never started (skipped) or is still running. */
export function secondsOf(job: Job): number | null {
  if (!job.started_at || !job.completed_at) return null;
  return Math.max(0, (Date.parse(job.completed_at) - Date.parse(job.started_at)) / 1000);
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;

/** The summary table: one line per job that ran, then the billed total. */
export function timingTable(jobs: readonly Job[], runSeconds: number | null): string {
  const ran = jobs.flatMap((job) => {
    const seconds = secondsOf(job);
    return seconds === null || job.conclusion === 'skipped' ? [] : [{ job, seconds }];
  });
  const billed = ran.reduce((sum, { seconds }) => sum + Math.max(1, Math.ceil(seconds / 60)), 0);
  return [
    '### Time of this run',
    '',
    '| Job | Result | Time | Billed minutes |',
    '| --- | --- | --- | --- |',
    ...ran.map(
      ({ job, seconds }) =>
        `| ${job.name} | ${job.conclusion ?? ''} | ${clock(seconds)} | ${Math.max(1, Math.ceil(seconds / 60))} |`,
    ),
    '',
    `- From the start of the run to now (wall clock): ${runSeconds === null ? '?' : clock(runSeconds)}`,
    `- Billed minutes, without this last job: **${billed}**`,
  ].join('\n');
}

async function main(): Promise<void> {
  const { GITHUB_API_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_RUN_ATTEMPT, GITHUB_TOKEN, GITHUB_STEP_SUMMARY } =
    process.env;
  const api = `${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`;
  const headers = { authorization: `Bearer ${GITHUB_TOKEN}`, accept: 'application/vnd.github+json' };
  const run = (await (await fetch(api, { headers })).json()) as { run_started_at?: string };
  const { jobs } = (await (
    await fetch(`${api}/attempts/${GITHUB_RUN_ATTEMPT}/jobs?per_page=100`, { headers })
  ).json()) as { jobs: Job[] };
  const started = run.run_started_at ? Date.parse(run.run_started_at) : NaN;
  const table = timingTable(jobs, Number.isNaN(started) ? null : (Date.now() - started) / 1000);
  console.warn(table);
  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${table}\n`);
}

if (import.meta.main) await main();
