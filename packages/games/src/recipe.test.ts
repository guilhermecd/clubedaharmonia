import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { RecipeError, balancedPositions, checkRecipe, longestFamilyRun, planRecipe, type RecipeLine } from './recipe';
import { seededRandom } from './random';

const lines = (recipe: Record<string, number>): RecipeLine<string>[] =>
  Object.entries(recipe).map(([id, count]) => ({ family: id, id, count }));

describe('a round from a recipe', () => {
  it('keeps the exact counts and at most 3 of a family in a row', () => {
    const recipe = lines({ AG: 4, AA: 4, AR: 2 });
    for (let seed = 1; seed <= 1000; seed++) {
      const plan = planRecipe(seededRandom(seed), recipe);
      expect(plan).toHaveLength(10);
      expect(plan.filter((s) => s.id === 'AG')).toHaveLength(4);
      expect(plan.filter((s) => s.id === 'AR')).toHaveLength(2);
      expect(longestFamilyRun(plan)).toBeLessThanOrEqual(3);
    }
  });

  it('is the same for the same seed', () => {
    const recipe = lines({ NM: 6, SP: 2, PN: 2 });
    expect(planRecipe(seededRandom(7), recipe)).toEqual(planRecipe(seededRandom(7), recipe));
  });

  it('keeps the objective of origin of each question (reviews)', () => {
    const review: RecipeLine<string>[] = [
      { family: 'NOM', id: 'NOM', count: 1, origin: 'T4-O02' },
      { family: 'NOM', id: 'NOM', count: 1, origin: 'T4-O05' },
      ...lines({ CLV: 1, SEQ: 1, SUP: 1, EQ: 1, KP: 1, LOC: 1, AP: 1, PA: 1 }),
    ];
    const plan = planRecipe(seededRandom(3), review);
    expect(
      plan
        .filter((s) => s.id === 'NOM')
        .map((s) => s.origin)
        .sort(),
    ).toEqual(['T4-O02', 'T4-O05']);
  });

  it('never relaxes a rule: it says why the recipe cannot make a round', () => {
    expect(() => checkRecipe(lines({ A: 4, B: 5 }))).toThrow(RecipeError);
    expect(() => checkRecipe(lines({ A: 9, B: 1 }))).toThrowError(/in a row/);
    const yesNo: RecipeLine<string>[] = [{ family: 'Y', id: 'Y', count: 3, yesNo: true }, ...lines({ B: 7 })];
    expect(() => checkRecipe(yesNo)).toThrowError(/yes-or-no/);
    // one family for the whole level only with the objective's approved exception (T1-O09)
    expect(() => checkRecipe(lines({ DI: 10 }))).toThrow(RecipeError);
    expect(planRecipe(seededRandom(1), lines({ DI: 10 }), { allowLongRuns: true })).toHaveLength(10);
  });
});

describe('right answers spread over the positions', () => {
  it.each([
    [10, 2],
    [10, 3],
    [10, 4],
    [4, 3],
    [3, 4],
    [1, 2],
  ])('%i questions with %i options: each position floor or ceil of n/k', (n, k) => {
    for (let seed = 1; seed <= 200; seed++) {
      const positions = balancedPositions(seededRandom(seed), n, k);
      expect(positions).toHaveLength(n);
      for (let p = 0; p < k; p++) {
        const used = positions.filter((x) => x === p).length;
        expect(used).toBeGreaterThanOrEqual(Math.floor(n / k));
        expect(used).toBeLessThanOrEqual(Math.ceil(n / k));
      }
    }
  });

  it.each([
    [10, 3],
    [10, 4],
    [4, 3],
    [1, 2],
    [3, 2],
  ])('%i questions with %i options: over k rounds in a row, each position takes the extra alike', (n, k) => {
    const extras = n % k;
    for (const start of [0, 5]) {
      const used = Array.from({ length: k }, () => 0);
      for (let round = start; round < start + k; round++) {
        const positions = balancedPositions(seededRandom(round + 1), n, k, round);
        for (let p = 0; p < k; p++) {
          used[p]! += positions.filter((x) => x === p).length - Math.floor(n / k);
        }
      }
      expect(used, `from round ${start}`).toEqual(Array.from({ length: k }, () => extras));
    }
  });

  it('two rounds in a row never give the extra to the same position when there is one extra and k = 2', () => {
    const extraOf = (round: number) => {
      const positions = balancedPositions(seededRandom(9), 3, 2, round);
      return positions.filter((x) => x === 0).length === 2 ? 0 : 1;
    };
    expect([0, 1, 2, 3].map(extraOf)).toEqual([0, 1, 0, 1]);
  });

  it('without the round (Treino livre, Desafio do dia), the extras are drawn', () => {
    const firsts = new Set(Array.from({ length: 50 }, (_, s) => balancedPositions(seededRandom(s + 1), 1, 2)[0]));
    expect(firsts).toEqual(new Set([0, 1]));
  });
});

/* eslint-disable @typescript-eslint/no-explicit-any -- four YAML layouts */
const FOLDERS = {
  T1: 'T1-o-som',
  T2: 'T2-notas-no-teclado',
  T3: 'T3-pauta-e-clave-de-sol',
  T4: 'T4-clave-de-fa-e-linhas-suplementares',
} as const;

function revised(stage: keyof typeof FOLDERS): any {
  const path = fileURLToPath(
    new URL(`../../../docs/trilha/${FOLDERS[stage]}/revisao-v2.0/CONFIGURACAO.yaml`, import.meta.url),
  );
  return parse(readFileSync(path, 'utf8'));
}

/** Every level recipe of a revised YAML: objective, lines, families of the catalog, exception. */
function recipesOf(stage: keyof typeof FOLDERS) {
  const yaml = revised(stage);
  const out: { objective: string; lines: RecipeLine<string>[]; known: string[]; singleFamilyAllowed: boolean }[] = [];
  const fromMap = (recipe: Record<string, number>) =>
    Object.entries(recipe).map(([key, count]) => {
      // T3 reviews: "O06.PN" is family PN recovered from T3-O06
      const [origin, id] = key.includes('.') ? key.split('.') : [undefined, key];
      return { family: id!, id: id!, count, ...(origin ? { origin: `${stage}-${origin}` } : {}) };
    });
  if (stage === 'T1') {
    for (const s of yaml.substages)
      for (const o of s.objectives)
        out.push({
          objective: o.id,
          lines: fromMap(o.recipe),
          known: Object.keys(yaml.families),
          singleFamilyAllowed: Boolean(o.varietyException),
        });
  } else if (stage === 'T2') {
    for (const s of yaml.substages)
      for (const l of s.levelSpecs)
        out.push({
          objective: l.objectiveId,
          lines: fromMap(l.recipe),
          known: Object.keys(yaml.families),
          singleFamilyAllowed: false,
        });
  } else if (stage === 'T3') {
    for (const o of yaml.objectives)
      out.push({
        objective: o.id,
        lines: fromMap(o.recipe),
        known: Object.keys(yaml.families),
        singleFamilyAllowed: false,
      });
  } else {
    for (const o of yaml.objectives)
      out.push({
        objective: o.id,
        lines: o.recipe.map((r: any) => ({
          family: r.id,
          id: r.id,
          count: r.count,
          ...(r.origin ? { origin: r.origin } : {}),
        })),
        // T4 has no family catalog: each line names its game
        known: o.recipe.map((r: any) => r.id),
        singleFamilyAllowed: false,
      });
  }
  return out;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

describe('the recipes of revision 2.0 (revisao-v2.0/CONFIGURACAO.yaml)', () => {
  it.each([
    ['T1', 22],
    ['T2', 18],
    ['T3', 16],
    ['T4', 14],
  ] as const)('%s: %i recipes of 10 questions, families of the catalog, an order for every draw', (stage, count) => {
    const recipes = recipesOf(stage);
    expect(recipes).toHaveLength(count);
    for (const { objective, lines: recipe, known, singleFamilyAllowed } of recipes) {
      expect(
        recipe.reduce((sum, l) => sum + l.count, 0),
        objective,
      ).toBe(10);
      for (const l of recipe) expect(known, `${objective} ${l.id}`).toContain(l.id);
      const single = new Set(recipe.map((l) => l.id)).size === 1;
      // a level of one family only with the objective's approved exception
      if (single) expect(singleFamilyAllowed, objective).toBe(true);
      for (let seed = 1; seed <= 200; seed++) {
        const plan = planRecipe(seededRandom(seed), recipe, { allowLongRuns: single });
        expect(plan, objective).toHaveLength(10);
        if (!single) expect(longestFamilyRun(plan), objective).toBeLessThanOrEqual(3);
      }
    }
  });
});
