import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BUILT, fileOf, generate, readYaml, sheetOf } from '../../scripts/sheets';
import { levelSpec } from '../v2';
import { STAGES } from './stages';

const unixLines = (text: string) => text.replaceAll('\r\n', '\n');

describe('the sheets are the only source of the recipes', () => {
  it('every built stage has its sheet, and only them', () => {
    expect(BUILT).toEqual(STAGES.filter((s) => s.substages.length > 0).map((s) => s.id));
  });

  it.each(BUILT)('%s: the generated file is the one its YAML makes (else: pnpm sheets)', (stage) => {
    expect(unixLines(readFileSync(fileOf(stage), 'utf8'))).toBe(generate(stage));
  });

  it.each(BUILT)(
    '%s: every level of the sheet has code, and every family drawn is of the game the sheet says',
    (stage) => {
      const { parts, families } = sheetOf(stage);
      for (const part of parts) {
        part.levels.forEach((level, i) => {
          const spec = levelSpec(part.id, i + 1)!;
          for (const { id, family } of [...spec.recipe, ...(spec.variants ?? []).flat()]) {
            expect(family.game, `${level.id} ${id}`).toBe(families[id]!.game);
          }
        });
      }
    },
  );

  it('a recipe that does not make 10 questions, or asks for a family the sheet lacks, is refused', () => {
    // the first level of T10 (`levels` by part), changed as a slip in the YAML would
    const changed = (recipe: Record<string, number>) => {
      const yaml = structuredClone(readYaml('T10'));
      (yaml.levels as { recipe: unknown }[])[0]!.recipe = recipe;
      return () => sheetOf('T10', yaml);
    };
    expect(changed({ IN01: 4, IN02: 3, IN03: 2 })).toThrow('9 questions');
    expect(changed({ IN01: 4, IN02: 3, IN99: 3 })).toThrow('IN99');
  });
});
