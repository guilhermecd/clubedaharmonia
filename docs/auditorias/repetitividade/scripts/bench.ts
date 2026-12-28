/**
 * Desempenho e regras do motor por unidade, com os mesmos sorteios da simulação A
 * (100 sequências × 10 rodadas): tempo por rodada, tentativas de rodada inteira, sorteios de família,
 * rodadas impossíveis e equilíbrio da posição da resposta certa.
 *
 * As famílias da receita são embrulhadas só para contar (o sorteio sai idêntico). Tentativa = um
 * sorteio no lugar 0 da rodada; no motor com candidatas, o lugar 0 nunca tem com o que repetir,
 * então continua sendo um sorteio por tentativa.
 *
 * Uso: node run.ts bench.ts SAIDA.csv [SEQS] [ROUNDS]
 */
import { writeFileSync } from 'node:fs';
import { answerPlace, drawLevel, levelSpec, levelsOf } from '../../../../packages/games/src/v2/index';
import type { Family, LevelSpec } from '../../../../packages/games/src/v2/rounds';
import { STAGES } from '../../../../packages/games/src/trail/stages';
import { seedFor } from './lib/seed';

const OUT = process.argv[3]!;
const SEQS = Number(process.argv[4] ?? 100);
const ROUNDS = Number(process.argv[5] ?? 10);
const VAR = ['A', 'B', 'C'];
const rows: string[] = [
  'unit,rounds,failures,ms_mean,ms_p95,ms_max,attempts_mean,attempts_max,draws_mean,draws_max,answer_place_max_dev_pp',
];
const counter = { draws: 0, attempts: 0 };
const wrap = (f: Family): Family => ({
  ...f,
  draw: (input) => {
    counter.draws++;
    if (input.state.index === 0) counter.attempts++;
    return f.draw(input);
  },
});
const wrapSpec = (s: LevelSpec): LevelSpec => ({
  ...s,
  recipe: s.recipe.map((l) => ({ ...l, family: wrap(l.family) })),
  ...(s.variants ? { variants: s.variants.map((v) => v.map((l) => ({ ...l, family: wrap(l.family) }))) } : {}),
});
const q = (xs: number[], p: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(p * xs.length))] ?? 0;
for (const st of STAGES)
  for (const sub of st.substages)
    for (let l = 1; l <= levelsOf(sub.id); l++) {
      const spec = wrapSpec(levelSpec(sub.id, l)!);
      const nv = spec.variants?.length ?? 0;
      for (let v = 0; v < Math.max(1, nv); v++) {
        const unit = `${sub.id} N${l}${nv ? ` ${VAR[v]}` : ''}`;
        const ms: number[] = [];
        const att: number[] = [];
        const dr: number[] = [];
        let failures = 0;
        const places = new Map<number, number[]>();
        for (let s = 0; s < SEQS; s++)
          for (let r = 0; r < ROUNDS; r++) {
            counter.draws = 0;
            counter.attempts = 0;
            const t = performance.now();
            try {
              const qs = drawLevel(spec, seedFor(unit, s, r), r, v);
              ms.push(performance.now() - t);
              for (const x of qs) {
                const p = answerPlace(x.question);
                const k = 'options' in x.question && Array.isArray(x.question.options) ? x.question.options.length : 0;
                if (p === undefined || !k) continue;
                const c = places.get(k) ?? Array.from({ length: k }, () => 0);
                c[p]!++;
                places.set(k, c);
              }
            } catch {
              failures++;
            }
            att.push(counter.attempts);
            dr.push(counter.draws);
          }
        let dev = 0;
        for (const [k, c] of places) {
          const n = c.reduce((a, b) => a + b, 0);
          for (const x of c) dev = Math.max(dev, Math.abs(x / n - 1 / k) * 100);
        }
        const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
        rows.push(
          [unit, SEQS * ROUNDS, failures, mean(ms).toFixed(3), q(ms, 0.95).toFixed(3), Math.max(...ms).toFixed(3),
            mean(att).toFixed(3), Math.max(...att), mean(dr).toFixed(2), Math.max(...dr), dev.toFixed(2)].join(','),
        );
      }
    }
writeFileSync(OUT, rows.join('\n'));
console.log('ok', rows.length - 1);
