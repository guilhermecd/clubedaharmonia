// Runs a TS audit script against the real generators of the repo (source, not dist):
//   node docs/auditorias/repetitividade/scripts/run.ts simulate.ts [args]
// from this folder (the scripts write to ../dados, outside git).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// @ts-expect-error jiti ships no types for this entry
import { createJiti } from '../../../../node_modules/jiti/lib/jiti.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../../..');
const jiti = createJiti(import.meta.url, {
  alias: {
    '@clube/theory': path.join(repo, 'packages/theory/src/index.ts'),
    '@clube/games': path.join(repo, 'packages/games/src/index.ts'),
  },
  fsCache: false,
});
await jiti.import(path.resolve(process.argv[2]!));
