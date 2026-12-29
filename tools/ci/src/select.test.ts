import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { STAGE_FILES, classify, decide, specsOfStage } from './select.ts';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const SPECS = readdirSync(`${ROOT}apps/web/e2e`).filter((name) => name.endsWith('.spec.ts'));
/** Spec files with the T2 one, whether or not it is in main yet. */
const SPECS_WITH_T2 = [...new Set([...SPECS, 't2-v2.spec.ts'])];

const pr = (files: string[], specFiles = SPECS) => decide({ event: 'pull_request', files, specFiles });

describe('classify', () => {
  it('documentation: Markdown anywhere, and the known kinds of document in docs/', () => {
    for (const file of [
      'README.md',
      'CLAUDE.md',
      'apps/web/README.md',
      'docs/ci.md',
      'docs/telas/t2v2-a1.png',
      'docs/telas/T1-6-voz-3-exemplos.mp3',
      'docs/metodologia/gamificacao/INDICE-DE-EXTRACAO.csv',
    ])
      assert.equal(classify(file).kind, 'docs', file);
  });
  it('an unknown kind of file in docs/ runs everything', () => {
    for (const file of ['docs/dados.json', 'docs/trilha/T2/gerador.ts', 'docs/script.py', 'docs/sem-extensao'])
      assert.equal(classify(file).kind, 'full', file);
  });
  it('pedagogical YAML in docs/', () => {
    assert.equal(classify('docs/trilha/T2-notas-no-teclado/revisao-v2.0/CONFIGURACAO.yaml').kind, 'yaml');
    assert.equal(classify('docs/trilha/T1-o-som/CONFIGURACAO.yml').kind, 'yaml');
  });
  it('files of one stage', () => {
    assert.deepEqual(classify('packages/games/src/keyboard/t2-v2.ts'), {
      file: 'packages/games/src/keyboard/t2-v2.ts',
      kind: 'stage',
      stage: 'T2',
    });
    assert.equal(classify('packages/games/src/staff/t3-v2.test.ts').stage, 'T3');
    assert.equal(classify('apps/web/e2e/t4.spec.ts').stage, 'T4');
    assert.equal(classify('apps/api/test/migration-t2.e2e.test.ts').stage, 'T2');
    assert.equal(classify('apps/api/test/t3-v2.e2e.test.ts').stage, 'T3');
  });
  it('anything shared or unknown runs everything', () => {
    for (const file of [
      'packages/games/src/staff/t3.ts', // v1 T3, used by T4 and the stems
      'packages/games/src/trail/t2.ts',
      'packages/games/src/v2/rounds.ts',
      'packages/games/src/v2/index.ts',
      'packages/theory/src/notes.ts',
      'packages/i18n/src/pt-br.ts',
      'apps/web/src/components/organisms/ListenView.tsx',
      'apps/web/e2e/support/answers.ts',
      'apps/web/playwright.config.ts',
      'apps/api/src/trail/trail.service.ts',
      'apps/api/prisma/schema.prisma',
      'identidade-visual/tokens/cores.css',
      'pnpm-lock.yaml',
      'package.json',
      '.github/workflows/ci.yml',
      '.github/pull_request_template.md',
      'tools/ci/src/select.ts',
      'docker-compose.yml',
      'some-new-file.txt',
    ])
      assert.equal(classify(file).kind, 'full', file);
  });
});

describe('decide: the scenarios of the validation', () => {
  it('1. Markdown only: documentation checks', () => {
    assert.equal(pr(['docs/ci.md', 'README.md']).lane, 'docs');
  });
  it('2. pedagogical YAML: its structure and its readers', () => {
    assert.equal(pr(['docs/trilha/T3-pauta-e-clave-de-sol/revisao-v2.0/CONFIGURACAO.yaml', 'docs/x.md']).lane, 'yaml');
  });
  it('3. T2 only: every check, and in the browser only the T2 spec', () => {
    const s = pr(['packages/games/src/keyboard/t2-v2.ts', 'apps/web/e2e/t2-v2.spec.ts', 'docs/a.md'], SPECS_WITH_T2);
    assert.equal(s.lane, 'stage');
    assert.deepEqual(s.stages, ['T2']);
    assert.deepEqual(s.specs, ['e2e/t2-v2.spec.ts']);
  });
  it('3b. two stages: both specs', () => {
    const s = pr(['packages/games/src/staff/t3-v2.ts', 'packages/games/src/staff/t4-v2.ts']);
    assert.deepEqual(s.specs, ['e2e/t3-v2.spec.ts', 'e2e/t4.spec.ts']);
  });
  it('3c. pedagogical YAML together with code runs everything', () => {
    assert.equal(
      pr(['packages/games/src/staff/t3-v2.ts', 'docs/trilha/T3/revisao-v2.0/CONFIGURACAO.yaml']).lane,
      'full',
    );
    assert.equal(pr(['apps/web/e2e/t4.spec.ts', 'docs/trilha/T4/CONFIGURACAO.yaml', 'docs/a.md']).lane, 'full');
    assert.equal(pr(['apps/web/src/a.tsx', 'docs/trilha/T4/CONFIGURACAO.yaml']).lane, 'full');
  });
  it('3d. a stage with no spec of its own runs everything', () => {
    assert.equal(
      pr(
        ['packages/games/src/keyboard/t2-v2.ts'],
        SPECS.filter((s) => !s.startsWith('t2')),
      ).lane,
      'full',
    );
  });
  it('4. a shared component: everything', () => {
    assert.equal(pr(['packages/games/src/keyboard/t2-v2.ts', 'apps/web/src/a.tsx'], SPECS_WITH_T2).lane, 'full');
  });
  it('5. the CI itself: everything', () => {
    assert.equal(pr(['.github/workflows/ci.yml']).lane, 'full');
    assert.equal(pr(['tools/ci/src/select.ts']).lane, 'full');
  });
  it('6. manual run: everything, or one stage if asked', () => {
    assert.equal(decide({ event: 'workflow_dispatch', files: [], scope: 'full', specFiles: SPECS }).lane, 'full');
    assert.equal(decide({ event: 'workflow_dispatch', files: [], specFiles: SPECS }).lane, 'full');
    const t3 = decide({ event: 'workflow_dispatch', files: [], scope: 't3', specFiles: SPECS });
    assert.deepEqual([t3.lane, t3.specs], ['stage', ['e2e/t3-v2.spec.ts']]);
    assert.equal(decide({ event: 'workflow_dispatch', files: [], scope: 'T11', specFiles: SPECS }).lane, 'full');
    assert.equal(decide({ event: 'workflow_dispatch', files: [], scope: 'lixo', specFiles: SPECS }).lane, 'full');
  });
  it('7. nightly: skips when only documentation changed since the last complete run that passed', () => {
    assert.equal(decide({ event: 'schedule', files: [], specFiles: SPECS }).lane, 'skip');
    assert.equal(decide({ event: 'schedule', files: ['docs/a.md'], specFiles: SPECS }).lane, 'skip');
    assert.equal(decide({ event: 'schedule', files: ['docs/t/CONFIGURACAO.yaml'], specFiles: SPECS }).lane, 'full');
    assert.equal(
      decide({ event: 'schedule', files: ['packages/games/src/staff/t3-v2.ts'], specFiles: SPECS }).lane,
      'full',
    );
    // no earlier complete run found (or it failed): run
    assert.equal(decide({ event: 'schedule', files: null, specFiles: SPECS }).lane, 'full');
  });
  it('push to main: documentation only is light, anything else is everything, even one stage or YAML', () => {
    assert.equal(decide({ event: 'push', files: ['docs/a.md'], specFiles: SPECS }).lane, 'docs');
    assert.equal(decide({ event: 'push', files: ['docs/t/CONFIGURACAO.yaml'], specFiles: SPECS }).lane, 'full');
    assert.equal(
      decide({ event: 'push', files: ['packages/games/src/staff/t3-v2.ts'], specFiles: SPECS }).lane,
      'full',
    );
    assert.equal(decide({ event: 'push', files: null, specFiles: SPECS }).lane, 'full');
  });
  it('unknown base or event: everything', () => {
    assert.equal(pr(null as unknown as string[]).lane, 'full');
    assert.equal(decide({ event: 'merge_group', files: ['docs/a.md'], specFiles: SPECS }).lane, 'full');
  });
  it('the T2 branch as it is today goes to the whole suite', () => {
    const files = [
      'apps/api/test/t2-v2.e2e.test.ts',
      'apps/web/e2e/t2-v2.spec.ts',
      'apps/web/src/components/organisms/ListenView.tsx',
      'packages/i18n/src/pt-br.ts',
      'packages/games/src/keyboard/t2-v2.ts',
    ];
    assert.equal(pr(files, SPECS_WITH_T2).lane, 'full');
  });
});

describe('specsOfStage', () => {
  it('finds t3-v2.spec.ts and t4.spec.ts, and nothing for a stage without a spec', () => {
    assert.deepEqual(specsOfStage('T3', ['t3-v2.spec.ts', 't4.spec.ts', 'staff.spec.ts']), ['e2e/t3-v2.spec.ts']);
    assert.deepEqual(specsOfStage('T1', ['t10.spec.ts', 't1x.spec.ts']), []);
  });
});

// The lanes are only safe while these facts hold. If one breaks, change select.ts with it.
describe('guards: what the lanes take for granted', () => {
  const tracked = execFileSync('git', ['ls-files', 'apps', 'packages', 'tools'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter((f) => /\.(ts|tsx)$/.test(f));
  const read = (file: string) => readFileSync(`${ROOT}${file}`, 'utf8');
  const code = (file: string) =>
    read(file)
      .split('\n')
      .filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line))
      .join('\n');

  it('a stage module is imported only by files of its own stage and by the v2 registry', () => {
    const modules = tracked.filter((f) => STAGE_FILES[0]!.test(f) && !f.endsWith('.test.ts'));
    assert.ok(modules.length >= 2, 'the stage modules were found');
    for (const module of modules) {
      const name = module.split('/').pop()!.replace(/\.ts$/, '');
      const stage = classify(module).stage;
      const importers = tracked.filter(
        (f) => f !== module && new RegExp(`from ['"][^'"]*/${name}(?:\\.ts)?['"]`).test(read(f)),
      );
      for (const importer of importers)
        assert.ok(
          importer === 'packages/games/src/v2/index.ts' || classify(importer).stage === stage,
          `${importer} imports ${module}: it is no longer a file of ${stage} only`,
        );
    }
  });

  it('what the v2 registry re-exports from a stage module is used only by that stage', () => {
    const index = read('packages/games/src/v2/index.ts');
    for (const match of index.matchAll(/export \{([^}]+)\} from '[^']*\/(t\d+)-v\d+'/g)) {
      const stage = match[2]!.toUpperCase();
      for (const symbol of match[1]!
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)) {
        const users = tracked.filter(
          (f) =>
            f !== 'packages/games/src/v2/index.ts' &&
            classify(f).stage !== stage &&
            new RegExp(`\\b${symbol}\\b`).test(code(f)),
        );
        assert.deepEqual(users, [], `${symbol} (${stage}) is used outside ${stage}`);
      }
    }
  });

  it('no code reads Markdown, so a Markdown-only change cannot break the app', () => {
    const readers = tracked.filter((f) => !f.startsWith('tools/ci/') && /['"`][^'"`\s]*\.md['"`?]/.test(code(f)));
    assert.deepEqual(readers, []);
  });

  it('no code reads CSV, so a CSV in docs/ is documentation only and cannot break the app', () => {
    const readers = tracked.filter((f) => !f.startsWith('tools/ci/') && /\.csv\b/i.test(code(f)));
    assert.deepEqual(readers, [], 'a CSV read by code is no longer documentation: take csv out of DOC_FILE');
  });

  it('only the tests of packages/games and the generator they check read the YAML of docs/, so the yaml lane covers it', () => {
    const generator = 'packages/games/scripts/sheets.ts';
    const all = tracked.filter((f) => !f.startsWith('tools/ci/') && /CONFIGURACAO\.ya?ml/.test(code(f)));
    assert.ok(all.includes(generator));
    // the generator is never imported by the app, and its test fails when a generated file is stale
    const users = tracked.filter((f) => /from '[^']*scripts\/sheets(?:\.ts)?'/.test(code(f)));
    assert.ok(users.includes('packages/games/src/trail/generated.test.ts'));
    const readers = [...all.filter((f) => f !== generator), ...users];
    for (const reader of readers) assert.match(reader, /^packages\/games\/src\/.+\.test\.ts$/, reader);
  });

  it('every browser spec of a stage is found by its stage', () => {
    for (const spec of SPECS.filter((s) => /^t\d/.test(s))) {
      const stage = classify(`apps/web/e2e/${spec}`).stage!;
      assert.ok(specsOfStage(stage, SPECS).includes(`e2e/${spec}`), spec);
    }
  });
});
