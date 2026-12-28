/** Famílias em que a posição da resposta certa (`want`) decide o estímulo: um K3 por posição. */
import { writeFileSync } from 'node:fs';
import { levelSpec, levelsOf, recipeOf } from '../../../../packages/games/src/v2/index';
import { newDrawState } from '../../../../packages/games/src/drawing';
import { seededRandom } from '../../../../packages/games/src/random';
import { STAGES } from '../../../../packages/games/src/trail/stages';
import { hash, k3 } from './lib/signatures';
const rows = ['unit,family,options,distinct_total,max_distinct_per_position,tied_to_position'];
for (const st of STAGES) for (const sub of st.substages) for (let l = 1; l <= levelsOf(sub.id); l++) {
  const spec = levelSpec(sub.id, l)!;
  const nv = spec.variants?.length || 1;
  const seen = new Set<string>();
  for (let v = 0; v < nv; v++) for (const line of recipeOf(spec, v)) {
    const k = line.family.options;
    if (!k || seen.has(line.id)) continue;
    seen.add(line.id);
    const per: Set<string>[] = Array.from({ length: k }, () => new Set());
    const all = new Set<string>();
    for (let s = 0; s < 200; s++) for (let w = 0; w < k; w++) {
      const state = newDrawState(seededRandom(s * 31 + w));
      try {
        const q = line.family.draw({ state, want: w, round: s % 5 });
        const h = hash(k3(q)); per[w]!.add(h); all.add(h);
      } catch { /* família que depende de prepare/extra: fora desta sonda */ }
    }
    const maxPer = Math.max(...per.map((p) => p.size));
    rows.push([`${sub.id} N${l}`, line.id, k, all.size, maxPer, maxPer === 1 && all.size > 0 ? 'sim' : 'não'].join(','));
  }
}
writeFileSync('../dados/estimulo-por-posicao.csv', rows.join('\n'));
const tied = rows.filter((r) => r.endsWith(',sim'));
console.log(tied.length, 'famílias com estímulo amarrado à posição'); console.log(tied.join('\n'));
