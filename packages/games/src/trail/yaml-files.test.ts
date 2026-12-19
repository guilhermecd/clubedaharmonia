import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseAllDocuments } from 'yaml';

// Structure every pedagogical YAML of docs/trilha must keep, from T1 to the last stage, whether code
// reads it yet or not. Only what all of them share: the canonical schema is still to be decided.
const TRILHA = fileURLToPath(new URL('../../../../docs/trilha/', import.meta.url));

/** Every `.yaml`/`.yml` under docs/trilha, as `T2-notas-no-teclado/revisao-v2.0/CONFIGURACAO.yaml`. */
function yamlFiles(): string[] {
  return (readdirSync(TRILHA, { recursive: true, encoding: 'utf8' }) as string[])
    .map((path) => path.replace(/\\/g, '/'))
    .filter((path) => /\.ya?ml$/i.test(path))
    .sort();
}

describe('pedagogical YAML in docs/trilha', () => {
  const files = yamlFiles();

  it('there are files to check', () => {
    expect(files.length).toBeGreaterThanOrEqual(8);
  });

  it.each(files)('%s is one valid YAML document, a mapping, of the stage of its folder', (file) => {
    const docs = parseAllDocuments(readFileSync(`${TRILHA}${file}`, 'utf8'), { uniqueKeys: true });
    expect(Array.isArray(docs) ? docs.length : 0).toBe(1);
    const [doc] = docs as Exclude<typeof docs, { empty: true }>;
    expect(doc!.errors.map((e) => e.message)).toEqual([]);

    const value = doc!.toJS() as unknown;
    expect(value !== null && typeof value === 'object' && !Array.isArray(value)).toBe(true);
    const config = value as { stage?: unknown; substages?: unknown };

    const folderStage = /^(T\d+)-/.exec(file)?.[1];
    expect(folderStage).toBeDefined();
    expect(config.stage).toBe(folderStage);
    if ('substages' in config) expect(Array.isArray(config.substages)).toBe(true);
  });
});
