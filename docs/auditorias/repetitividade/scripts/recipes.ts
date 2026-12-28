/** Receita de cada nível (família × cota e objetivo), para a tabela de decisões pedagógicas. */
import { writeFileSync } from 'node:fs';
import { levelSpec, levelsOf } from '../../../../packages/games/src/v2/index';
import { STAGES } from '../../../../packages/games/src/trail/stages';
const rows: string[] = ['unit,variant,family,count,game,objective'];
const q = (s: string) => `"${String(s ?? '').replace(/"/g, '""')}"`;
for (const st of STAGES) for (const sub of st.substages) for (let l = 1; l <= levelsOf(sub.id); l++) {
  const spec = levelSpec(sub.id, l)!;
  const variants = spec.variants?.length ? spec.variants.map((v, i) => ['ABC'[i]!, v] as const) : [['', spec.recipe] as const];
  for (const [v, recipe] of variants) for (const line of recipe as any[])
    rows.push([`${sub.id} N${l}`, v, line.id, line.count, line.family.game, q(spec.objective)].join(','));
}
writeFileSync('../dados/receitas.csv', rows.join('\n'));
console.log(rows.length - 1);
