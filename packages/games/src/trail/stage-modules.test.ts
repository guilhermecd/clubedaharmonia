import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SRC = fileURLToPath(new URL('..', import.meta.url));
/** The stage a module belongs to by its name (`scale/t8-order.ts` is T8's), if any. */
const stageOf = (path: string) => /(?:^|\/)t(\d+)-[^/]*$/.exec(path)?.[1];

/**
 * A new stage uses what the others built by subject (`scale/scales.ts`, `keyboard/windows.ts`), not
 * by reaching into the files of another stage: what two stages need moves to a module without a
 * stage in its name (docs/arquitetura.md, "Etapas plug and play").
 */
describe('stage modules', () => {
  const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'));

  it('never import from the module of another stage', () => {
    const borrowed = files.flatMap((file) => {
      const stage = stageOf(file);
      if (!stage) return [];
      const imports = [...readFileSync(`${SRC}${file}`, 'utf8').matchAll(/from '(\.[^']+)'/g)].map((m) => m[1]!);
      return imports.filter((path) => (stageOf(path) ?? stage) !== stage).map((path) => `${file} <- ${path}`);
    });
    expect(files.filter(stageOf).length).toBeGreaterThan(20);
    expect(borrowed).toEqual([]);
  });
});
