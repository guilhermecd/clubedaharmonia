/**
 * Causas das repetições que sobram no motor real (revisão da arquitetura, 28/12/2026).
 *
 * Para cada lugar de cada rodada em que a questão mantida repete outra da rodada (R: assinatura
 * musical) ou uma das 3 rodadas anteriores (M: memória), registra as candidatas que o motor sorteou
 * naquele lugar e compara com o universo observado da família (todas as candidatas sorteadas na
 * unidade, mantidas ou não), no todo e só com o mesmo lugar da resposta certa (`want`):
 *
 * - universo: a família deu menos questões diferentes (em toda a amostra) do que os lugares que
 *   tem na rodada, então tantas repetições são forçadas, caiam onde caírem (julgado por família, no
 *   fim da rodada); sem prova do universo, é "sem alternativa observada", não "inevitável";
 * - posição: há questões novas na família, mas não com o lugar da resposta que o motor fixou antes;
 * - colapso: há questões novas com esse lugar, mas as 8 candidatas saíram iguais (o que varia está
 *   preso ao estado da rodada: `evenly`, `turns`... que a candidata restaura);
 * - amostragem: as candidatas variaram, mas nenhuma acertou uma questão nova.
 *
 * O universo é o observado (limite inferior do real). Mesmas sementes da simulação A.
 *
 * Uso: [MEMORY=3] node run.ts causes.ts SAIDA_UNIDADES.csv SAIDA_FAMILIAS.csv [SEQS] [ROUNDS] [FILTRO]
 */
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const questionHash = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 12);
import { drawLevel, levelSpec, levelsOf, questionSignatures } from '../../../../packages/games/src/v2/index';
import type { Family, LevelSpec } from '../../../../packages/games/src/v2/rounds';
import { STAGES } from '../../../../packages/games/src/trail/stages';
import type { TrailQuestion } from '../../../../packages/games/src/keyboard/questions';
import { seedFor } from './lib/seed';

const OUT = process.argv[3]!;
const OUT_FAMILIES = process.argv[4]!;
const SEQS = Number(process.argv[5] ?? 100);
const ROUNDS = Number(process.argv[6] ?? 10);
const FILTER = process.argv[7] ?? '';
const MEMORY = Number(process.env.MEMORY ?? 3);
const VAR = ['A', 'B', 'C'];
const CAUSES = ['universo', 'posicao', 'colapso', 'amostragem'] as const;
type Cause = (typeof CAUSES)[number];

interface Draw {
  readonly index: number;
  readonly family: string;
  readonly want: number;
  readonly musical: string;
}
let log: Draw[] = [];
const wrap = (id: string, f: Family): Family => ({
  ...f,
  draw: (input) => {
    const q = f.draw(input);
    log.push({ index: input.state.index, family: id, want: input.want, musical: questionSignatures(q).musical });
    return q;
  },
});
const wrapSpec = (s: LevelSpec): LevelSpec => ({
  ...s,
  recipe: s.recipe.map((l) => ({ ...l, family: wrap(l.id, l.family) })),
  ...(s.variants ? { variants: s.variants.map((v) => v.map((l) => ({ ...l, family: wrap(l.id, l.family) }))) } : {}),
});

/** The draws of the whole-round attempt that was kept: the last run from place 0. */
function lastAttempt(draws: readonly Draw[]): Draw[] {
  let start = 0;
  for (let i = 1; i < draws.length; i++) if (draws[i]!.index === 0 && draws[i - 1]!.index !== 0) start = i;
  return draws.slice(start);
}

const unitRows = ['unit,places,in_round_rep,' + CAUSES.map((c) => `r_${c}`).join(',') + ',memory_rep,' + CAUSES.map((c) => `m_${c}`).join(',') + ',ms_mean,ms_p95,ms_p99,ms_max,hash'];
const familyRows = ['unit,family,kind,cause,count,universe,universe_same_place'];

for (const st of STAGES)
  for (const sub of st.substages)
    for (let l = 1; l <= levelsOf(sub.id); l++) {
      const spec = wrapSpec(levelSpec(sub.id, l)!);
      const nv = spec.variants?.length ?? 0;
      for (let v = 0; v < Math.max(1, nv); v++) {
        const unit = `${sub.id} N${l}${nv ? ` ${VAR[v]}` : ''}`;
        if (!unit.startsWith(FILTER)) continue;
        // pass 1 data: every round with the candidates of each place
        const rounds: { kept: string[]; families: string[]; wants: number[]; cands: Draw[][]; memory: Set<string> }[] = [];
        const universe = new Map<string, Set<string>>();
        const universeAt = new Map<string, Set<string>>();
        const ms: number[] = [];
        for (let s = 0; s < SEQS; s++) {
          const past: TrailQuestion[][] = [];
          for (let r = 0; r < ROUNDS; r++) {
            log = [];
            const recent = MEMORY ? past.slice(Math.max(0, r - MEMORY), r).reverse() : [];
            const t0 = performance.now();
            const qs = drawLevel(spec, seedFor(unit, s, r), r, v, recent);
            ms.push(performance.now() - t0);
            for (const d of log) {
              (universe.get(d.family) ?? universe.set(d.family, new Set()).get(d.family)!).add(d.musical);
              const k = `${d.family}|${d.want}`;
              (universeAt.get(k) ?? universeAt.set(k, new Set()).get(k)!).add(d.musical);
            }
            const attempt = lastAttempt(log);
            const cands = qs.map((_, i) => attempt.filter((d) => d.index === i));
            rounds.push({
              kept: qs.map((x) => questionSignatures(x.question).musical),
              families: qs.map((x) => x.family),
              wants: qs.map((_, i) => cands[i]![0]?.want ?? 0),
              cands,
              memory: new Set(recent.flat().map((x) => questionSignatures(x).musical)),
            });
            past.push(qs.map((x) => x.question));
          }
        }
        // pass 2: the cause of each repetition, against the universe of the whole unit
        const r: Record<Cause, number> = { universo: 0, posicao: 0, colapso: 0, amostragem: 0 };
        const m: Record<Cause, number> = { universo: 0, posicao: 0, colapso: 0, amostragem: 0 };
        const byFamily = new Map<string, number>();
        let places = 0;
        const causeOf = (f: string, want: number, cands: Draw[], blocked: Set<string>): Cause => {
          const fresh = (set: Set<string> | undefined) => [...(set ?? [])].some((x) => !blocked.has(x));
          if (!fresh(universe.get(f))) return 'universo';
          if (!fresh(universeAt.get(`${f}|${want}`))) return 'posicao';
          return new Set(cands.map((c) => c.musical)).size <= 1 ? 'colapso' : 'amostragem';
        };
        // a family that gives fewer questions than its places in the round must repeat (or meet
        // the memory) that many times: those are 'universo', whatever place they fell on; the
        // others are judged by the cause of their own place (`causeOf`)
        const ORDER: Record<Cause, number> = { universo: 0, posicao: 1, colapso: 2, amostragem: 3 };
        const label = (causes: Cause[], forced: number): Cause[] =>
          [...causes]
            .sort((x, y) => ORDER[x] - ORDER[y])
            .map((c, i) => (i < forced ? 'universo' : c === 'universo' ? 'amostragem' : c));
        for (const round of rounds) {
          const before = new Set<string>();
          const quota = new Map<string, number>();
          const inRound = new Map<string, Cause[]>();
          const inMemory = new Map<string, Cause[]>();
          round.kept.forEach((sig, i) => {
            places++;
            const f = round.families[i]!;
            quota.set(f, (quota.get(f) ?? 0) + 1);
            if (before.has(sig)) {
              inRound.set(f, [...(inRound.get(f) ?? []), causeOf(f, round.wants[i]!, round.cands[i]!, before)]);
            } else if (round.memory.has(sig)) {
              const blocked = new Set([...before, ...round.memory]);
              inMemory.set(f, [...(inMemory.get(f) ?? []), causeOf(f, round.wants[i]!, round.cands[i]!, blocked)]);
            }
            before.add(sig);
          });
          for (const [f, n] of quota) {
            const own = universe.get(f) ?? new Set<string>();
            const rep = inRound.get(f) ?? [];
            const forced = Math.max(0, n - own.size);
            for (const c of label(rep, forced)) {
              r[c]++;
              byFamily.set(`${f}|R|${c}`, (byFamily.get(`${f}|R|${c}`) ?? 0) + 1);
            }
            const fresh = [...own].filter((x) => !round.memory.has(x)).length;
            const forcedMemory = Math.max(0, n - fresh - rep.length);
            for (const c of label(inMemory.get(f) ?? [], forcedMemory)) {
              m[c]++;
              byFamily.set(`${f}|M|${c}`, (byFamily.get(`${f}|M|${c}`) ?? 0) + 1);
            }
          }
        }
        const sum = (x: Record<Cause, number>) => CAUSES.reduce((a, c) => a + x[c], 0);
        const sorted = [...ms].sort((a, b) => a - b);
        const hash = questionHash(rounds.map((x) => x.kept.join('§')).join('¶'));
        unitRows.push(
          [unit, places, sum(r), ...CAUSES.map((c) => r[c]), sum(m), ...CAUSES.map((c) => m[c]),
            (ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(3), sorted[Math.floor(0.95 * sorted.length)]!.toFixed(3), sorted[Math.floor(0.99 * sorted.length)]!.toFixed(3), sorted.at(-1)!.toFixed(3), hash].join(','),
        );
        for (const [k, n] of byFamily) {
          const [f, kind, cause] = k.split('|');
          const sameAt = [...universeAt.entries()].filter(([key]) => key.startsWith(`${f}|`)).map(([, s]) => s.size);
          familyRows.push([unit, f, kind, cause, n, universe.get(f!)?.size ?? 0, `"${sameAt.join(' ')}"`].join(','));
        }
        console.log(unit, 'R', sum(r), JSON.stringify(r), 'M', sum(m), JSON.stringify(m));
      }
    }
writeFileSync(OUT, unitRows.join('\n'));
writeFileSync(OUT_FAMILIES, familyRows.join('\n'));
console.log('ok', unitRows.length - 1);
