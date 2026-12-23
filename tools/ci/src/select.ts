/**
 * Decides which checks of the CI a change needs, from the files it touches.
 *
 * Lanes, from the lightest to the heaviest:
 * - `skip`: the nightly run, when nothing relevant changed since the last complete run that passed;
 * - `docs`: only documentation (Markdown anywhere; in `docs/`, the known kinds of document listed in
 *   `DOC_FILE`): documentation checks;
 * - `yaml`: pedagogical YAML in `docs/` (and maybe documentation): its structure and the tests that read it;
 * - `stage`: files that belong to one stage only (its v2 generator, its tests), maybe with documentation:
 *   every check, and in the browser only the specs of that stage;
 * - `full`: anything else, or any doubt: every check, the whole browser suite. Pedagogical YAML together
 *   with code is `full` too.
 *
 * Runs as is in Node 24 (`node tools/ci/src/select.ts`), with no install.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export type Lane = 'skip' | 'docs' | 'yaml' | 'stage' | 'full';
export type Kind = 'docs' | 'yaml' | 'stage' | 'full';

/** What one changed file is, for the choice of the checks. */
export interface FileClass {
  file: string;
  kind: Kind;
  /** The stage the file belongs to, as `T3` (kind `stage` only). */
  stage?: string;
}

/** The checks a run needs. */
export interface Selection {
  lane: Lane;
  /** Stages whose browser specs run (lane `stage`). */
  stages: string[];
  /** Browser specs to run, relative to `apps/web` (lane `stage`); empty means all of them. */
  specs: string[];
  /** Why, in plain words, for the summary of the run. */
  reasons: string[];
}

/**
 * Files that belong to a single stage. Each one is either a test or a module that only that stage's
 * content uses (see the test "stage modules are imported only by their stage and the registry").
 */
export const STAGE_FILES: readonly RegExp[] = [
  /^packages\/games\/src\/[^/]+\/t(\d+)-v\d+(?:\.test)?\.ts$/,
  /^apps\/web\/e2e\/t(\d+)(?:-v\d+)?\.spec\.ts$/,
  /^apps\/api\/test\/(?:migration-)?t(\d+)(?:-v\d+)?\.e2e\.test\.ts$/,
];

/**
 * The kinds of file in `docs/` that are documentation: text, tables (CSV, which no code reads: see the
 * guards in the tests), pictures, sound examples. Any other is `full`.
 */
export const DOC_FILE = /^docs\/.+\.(?:md|csv|png|jpe?g|gif|webp|svg|pdf|mp3)$/i;

/** Says what a changed file is. Anything not recognized is `full`: in doubt, run everything. */
export function classify(file: string): FileClass {
  if (/^docs\/.+\.ya?ml$/i.test(file)) return { file, kind: 'yaml' };
  if (DOC_FILE.test(file)) return { file, kind: 'docs' };
  if (/\.md$/i.test(file) && !file.startsWith('.github/')) return { file, kind: 'docs' };
  for (const pattern of STAGE_FILES) {
    const match = pattern.exec(file);
    if (match) return { file, kind: 'stage', stage: `T${match[1]}` };
  }
  return { file, kind: 'full' };
}

/** Browser specs of a stage, among the spec files of `apps/web/e2e`: `t3-v2.spec.ts` is T3's. */
export function specsOfStage(stage: string, specFiles: readonly string[]): string[] {
  const number = stage.slice(1);
  return specFiles
    .filter((name) => new RegExp(`^t${number}(?:-v\\d+)?\\.spec\\.ts$`).test(name))
    .map((name) => `e2e/${name}`)
    .sort();
}

export interface DecideInput {
  /** The GitHub event: `pull_request`, `push`, `schedule` or `workflow_dispatch`. */
  event: string;
  /** Changed files since the base; `null` when the base is unknown (then everything runs). */
  files: readonly string[] | null;
  /** Manual run only: `full` (default) or a stage, as `T2`. */
  scope?: string | undefined;
  /** The spec files in `apps/web/e2e`. */
  specFiles: readonly string[];
}

const FULL = (reason: string): Selection => ({ lane: 'full', stages: [], specs: [], reasons: [reason] });

/** Chooses the lane of a run. */
export function decide({ event, files, scope, specFiles }: DecideInput): Selection {
  if (event === 'workflow_dispatch') {
    const wanted = (scope ?? '').trim().toUpperCase();
    if (wanted === '' || wanted === 'FULL') return FULL('manual run of the whole suite');
    if (!/^T\d+$/.test(wanted)) return FULL(`unknown scope "${scope}": the whole suite`);
    const specs = specsOfStage(wanted, specFiles);
    if (specs.length === 0) return FULL(`${wanted} has no browser spec of its own: the whole suite`);
    return { lane: 'stage', stages: [wanted], specs, reasons: [`manual run of ${wanted}`] };
  }

  if (files === null) return FULL('the base of the comparison is unknown: the whole suite');
  const classes = files.map(classify);
  const fullFiles = classes.filter((c) => c.kind === 'full').map((c) => c.file);
  const onlyDocs = classes.every((c) => c.kind === 'docs');

  if (event === 'schedule') {
    if (classes.every((c) => c.kind === 'docs'))
      return {
        lane: 'skip',
        stages: [],
        specs: [],
        reasons: ['nothing but documentation since the last complete run that passed'],
      };
    return FULL(`nightly run: ${files.length} changed file(s) since the last complete run that passed`);
  }

  if (event === 'push') {
    if (onlyDocs) return { lane: 'docs', stages: [], specs: [], reasons: ['push to main with documentation only'] };
    return FULL('push to main that may affect the app');
  }

  if (event !== 'pull_request') return FULL(`event ${event}: the whole suite`);

  if (fullFiles.length > 0)
    return FULL(`shared or unrecognized files: ${fullFiles.slice(0, 5).join(', ')}${fullFiles.length > 5 ? '…' : ''}`);

  const stages = [...new Set(classes.flatMap((c) => (c.stage ? [c.stage] : [])))].sort();
  if (stages.length > 0 && classes.some((c) => c.kind === 'yaml'))
    return FULL('pedagogical YAML together with code: the whole suite');
  if (stages.length > 0) {
    const specs: string[] = [];
    for (const stage of stages) {
      const own = specsOfStage(stage, specFiles);
      if (own.length === 0) return FULL(`${stage} has no browser spec of its own: the whole suite`);
      specs.push(...own);
    }
    return { lane: 'stage', stages, specs, reasons: [`only files of ${stages.join(', ')}`] };
  }

  if (classes.some((c) => c.kind === 'yaml'))
    return { lane: 'yaml', stages: [], specs: [], reasons: ['pedagogical YAML (and maybe documentation) only'] };
  return { lane: 'docs', stages: [], specs: [], reasons: ['documentation only'] };
}

/** Files changed between two commits (`base...head` in a pull request), or `null` if git can't tell. */
export function changedFiles(base: string, head: string, mergeBase: boolean): string[] | null {
  if (!base || /^0+$/.test(base)) return null;
  try {
    const range = mergeBase ? `${base}...${head}` : `${base}..${head}`;
    const out = execFileSync('git', ['diff', '--name-only', '--no-renames', range], { encoding: 'utf8' });
    return out.split('\n').filter(Boolean);
  } catch {
    return null;
  }
}

/** Runs in the CI: reads the event from the environment and writes the outputs of the step. */
function main(): void {
  const env = process.env;
  const event = env.EVENT ?? '';
  const base = env.BASE ?? '';
  const head = env.HEAD ?? 'HEAD';
  const root = fileURLToPath(new URL('../../../', import.meta.url));
  const specFiles = readdirSync(`${root}apps/web/e2e`).filter((name) => name.endsWith('.spec.ts'));
  const files = event === 'workflow_dispatch' ? [] : changedFiles(base, head, event === 'pull_request');
  const selection = decide({ event, files, scope: env.SCOPE, specFiles });

  const lines = [
    `lane=${selection.lane}`,
    `specs=${selection.specs.join(' ')}`,
    `stages=${selection.stages.join(' ')}`,
  ];
  console.warn(lines.join('\n'));
  if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `${lines.join('\n')}\n`);

  const listed = (files ?? []).slice(0, 40).map((file) => `| \`${file}\` | ${classify(file).kind} |`);
  const summary = [
    `### Checks chosen: \`${selection.lane}\``,
    '',
    ...selection.reasons.map((reason) => `- ${reason}`),
    ...(selection.specs.length ? [`- browser specs: ${selection.specs.map((s) => `\`${s}\``).join(', ')}`] : []),
    `- base: \`${base || '(none)'}\``,
    '',
    ...(listed.length ? ['| File | Kind |', '| --- | --- |', ...listed] : []),
    ...((files?.length ?? 0) > 40 ? [`| … ${files!.length - 40} more | |`] : []),
  ];
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `${summary.join('\n')}\n`);
}

if (import.meta.main) main();
