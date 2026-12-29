/**
 * Desempenho e regras do motor por unidade, com os mesmos sorteios da simulação A
 * (100 sequências × 10 rodadas): tempo por rodada, tentativas de rodada inteira, sorteios de família,
 * rodadas impossíveis e equilíbrio da posição da resposta certa.
 *
 * As famílias da receita são embrulhadas só para contar (o sorteio sai idêntico). Tentativa = um
 * sorteio no lugar 0 da rodada; no motor com candidatas, o lugar 0 nunca tem com o que repetir,
 * então continua sendo um sorteio por tentativa.
 *
 * Uso: [MEMORY=3] node run.ts bench.ts SAIDA.csv [SEQS] [ROUNDS] (MEMORY: as rodadas anteriores da sequência, Fase 11.2)
 */
import { writeFileSync } from 'node:fs';
import { answerPlace, drawLevel, levelSpec, levelsOf } from '../../../../packages/games/src/v2/index';
import type { Family, LevelSpec } from '../../../../packages/games/src/v2/rounds';
import { STAGES } from '../../../../packages/games/src/trail/stages';
import { seedFor } from './lib/seed';
import type { TrailQuestion } from '../../../../packages/games/src/keyboard/questions';

const OUT = process.argv[3]!;
const MEMORY = Number(process.env.MEMORY ?? 0);
const SEQS = Number(process.argv[4] ?? 100);
const ROUNDS = Number(process.argv[5] ?? 10);
const VAR = ['A', 'B', 'C'];
const rows: string[] = [
  'unit,rounds,failures,ms_mean,ms_p95,ms_p99,ms_max,attempts_mean,attempts_max,draws_mean,draws_max,answer_place_max_dev_pp',
];
// a whole-round attempt starts when the draw comes back to place 0 from another place (the
// candidates of place 0, Fase 11.1, are not new attempts)
const counter = { draws: 0, attempts: 0, lastIndex: -1 };
const wrap = (f: Family): Family => ({
  ...f,
  draw: (input) => {
    counter.draws++;
    if (input.state.index === 0 && counter.lastIndex !== 0) counter.attempts++;
    counter.lastIndex = input.state.index;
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
        for (let s = 0; s < SEQS; s++) {
          const past: TrailQuestion[][] = [];
          for (let r = 0; r < ROUNDS; r++) {
            counter.draws = 0;
            counter.attempts = 0;
            counter.lastIndex = -1;
            const t = performance.now();
            try {
              const recent = MEMORY ? past.slice(Math.max(0, r - MEMORY), r).reverse() : [];
              const qs = drawLevel(spec, seedFor(unit, s, r), r, v, recent);
              ms.push(performance.now() - t);
              past.push(qs.map((x) => x.question));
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
        }
        let dev = 0;
        for (const [k, c] of places) {
          const n = c.reduce((a, b) => a + b, 0);
          for (const x of c) dev = Math.max(dev, Math.abs(x / n - 1 / k) * 100);
        }
        const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
        rows.push(
          [unit, SEQS * ROUNDS, failures, mean(ms).toFixed(3), q(ms, 0.95).toFixed(3), q(ms, 0.99).toFixed(3), Math.max(...ms).toFixed(3),
            mean(att).toFixed(3), Math.max(...att), mean(dr).toFixed(2), Math.max(...dr), dev.toFixed(2)].join(','),
        );
      }
    }
writeFileSync(OUT, rows.join('\n'));
console.log('ok', rows.length - 1);
