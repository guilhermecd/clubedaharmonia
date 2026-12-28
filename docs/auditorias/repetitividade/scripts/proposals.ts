// Frente C: as propostas de receita de DECISOES-PEDAGOGICAS.md, sorteadas pelo motor atual (Frentes A e
// B), só com as cotas trocadas. Nada do produto muda: a spec do nível é copiada com outras cotas.
// Uso: node run.ts proposals.ts [SEQUÊNCIAS] [RODADAS] > ../dados/frente-c/propostas.csv
import type { TrailQuestion } from '../../../../packages/games/src/keyboard/questions';
import { drawLevel, levelSpec, recipeOf, type LevelSpec } from '../../../../packages/games/src/v2/index';
import { hash, k3 } from './lib/signatures';
import { seedFor } from './lib/seed';

const SEQS = Number(process.argv[3] ?? 100);
const ROUNDS = Number(process.argv[4] ?? 10);
type Quotas = Record<string, number>;
const PROPOSALS: { part: string; level: number; good?: number; name: string; quotas: Quotas }[] = [
  { part: 'T8.1', level: 2, name: 'EM04x1 EM05x4 EM06x5', quotas: { EM04: 1, EM05: 4, EM06: 5 } },
  { part: 'T8.1', level: 1, name: 'EM01x4 EM02x2 EM03x4', quotas: { EM02: 2, EM03: 4 } },
  { part: 'T6.2', level: 1, name: 'A1x4 A2x5 A3x1', quotas: { A2: 5, A3: 1 } },
  { part: 'T9.2', level: 2, name: 'AC13x1 AC15x2', quotas: { AC13: 1, AC15: 2 } },
  { part: 'T9.3', level: 2, name: 'AC20x1 AC22x2', quotas: { AC20: 1, AC22: 2 } },
  { part: 'T5.3', level: 1, name: 'FVx3 VFx3 VCx4', quotas: { FV: 3, VC: 4 } },
  { part: 'T5.7', level: 1, name: 'AIx3 ASx4 ALx3', quotas: { AI: 3, AS: 4 } },
  { part: 'T4.1', level: 1, name: 'REFx1 CLVx3 (opcional)', quotas: { REF: 1, CLV: 3 } },
  { part: 'T3.4', level: 1, name: 'NMx5 SPx3 (opcional)', quotas: { NM: 5, SP: 3 } },
  { part: 'T3.5', level: 1, name: 'NMx4 CPx3 (opcional)', quotas: { NM: 4, CP: 3 } },
  { part: 'T9.5', level: 2, name: 'AC35x3 AC36x3 AC31x2 AC33x2 (se não for fluência)', quotas: { AC35: 3, AC36: 3, AC31: 2, AC33: 2 } },
];

function withQuotas(spec: LevelSpec, quotas: Quotas): LevelSpec {
  const recipe = spec.recipe.map((l) => (l.id in quotas ? { ...l, count: quotas[l.id]! } : l));
  const total = recipe.reduce((n, l) => n + l.count, 0);
  if (total !== 10) throw new Error(`receita com ${total} questões`);
  for (const id of Object.keys(quotas)) if (!spec.recipe.some((l) => l.id === id)) throw new Error(`sem ${id}`);
  return { ...spec, recipe };
}

function measure(key: string, spec: LevelSpec) {
  let inRound = 0, prev = 0, prev3 = 0, n = 0, n3 = 0, impossible = 0, ms = 0, worst = 0;
  const distinct = new Set<string>();
  for (let s = 0; s < SEQS; s++) {
    const past: TrailQuestion[][] = [];
    const sigs: string[][] = [];
    for (let r = 0; r < ROUNDS; r++) {
      const t = performance.now();
      let drawn;
      try {
        drawn = drawLevel(spec, seedFor(key, s, r), r, 0, past.slice(Math.max(0, r - 3), r).reverse());
      } catch {
        impossible++;
        continue;
      }
      const dt = performance.now() - t;
      ms += dt; worst = Math.max(worst, dt);
      past.push(drawn.map((d) => d.question));
      const h = drawn.map((d) => hash(k3(d.question)));
      h.forEach((x) => distinct.add(x));
      inRound += 10 - new Set(h).size;
      if (r > 0) { n++; prev += h.filter((x) => sigs[r - 1]!.includes(x)).length; }
      if (r > 2) { n3++; const u = new Set(sigs.slice(r - 3, r).flat()); prev3 += h.filter((x) => u.has(x)).length; }
      sigs.push(h);
    }
  }
  const rounds = SEQS * ROUNDS;
  const r1 = (x: number) => Math.round(x * 10) / 10;
  return { in_round_rep_pct: r1((inRound / rounds) * 10), overlap_prev_pct: r1((prev / n) * 10), overlap_prev3_pct: r1((prev3 / n3) * 10), distinct: distinct.size, impossible, ms_mean: r1(ms / rounds), ms_max: r1(worst) };
}

console.log('unit,receita,in_round_rep_pct,overlap_prev_pct,overlap_prev3_pct,distinct,impossible,ms_mean,ms_max');
for (const p of PROPOSALS) {
  const spec = levelSpec(p.part, p.level)!;
  const key = `${p.part} N${p.level}`;
  const now = recipeOf(spec, 0).map((l) => `${l.id}x${l.count}`).join(' ');
  for (const [name, s] of [[`atual: ${now}`, spec], [p.name, withQuotas(spec, p.quotas)]] as const) {
    const m = measure(key, s);
    console.log([key, `"${name}"`, ...Object.values(m)].join(','));
  }
}
