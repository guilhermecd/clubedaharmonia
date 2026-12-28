/**
 * Simulações A (distribuição por nível), B (rodadas sucessivas) e D (variantes de revisão).
 * Usa os geradores reais (`drawEvidencedRound`, o mesmo que `plannedTrailRound` chama na API).
 *
 * Para cada unidade (nível; nas revisões em variantes, nível × variante):
 *   SEQS sequências × ROUNDS rodadas sucessivas no mesmo nível. Na rodada r da sequência,
 *   round = r (rodadas já terminadas no nível, como `countFinishedAtLevel`), goodRounds = índice da
 *   variante (0 sem variantes) e semente = hash(unidade, sequência, r), no lugar do `newSeed()`.
 *   Sequências de uma variante equivalem a repeti-la depois de rodadas abaixo de 8 (D17).
 *
 * Memória (Fase 11.2): com MEMORY=3, cada rodada recebe as 3 anteriores da sequência, como a API
 * passa as últimas rodadas do aluno no nível (todas terminadas: histórico de quem repete o nível).
 *
 * Uso: [MEMORY=3] [OUT=../dados/pasta] node run.ts simulate.ts [SEQS] [ROUNDS] [filtro de parte, ex.: T8.]
 * Cada execução grava na sua pasta (OUT); com filtro, os arquivos levam o filtro no nome.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import type { TrailQuestion } from '../../../../packages/games/src/keyboard/questions';
import { drawEvidencedRound, levelSpec, levelsOf, recipeOf } from '../../../../packages/games/src/v2/index';
import { STAGES } from '../../../../packages/games/src/trail/stages';
import { compact, content, hash, k1, k2, k3, k3obj, k3w, op } from './lib/signatures';
import { seedFor } from './lib/seed';

const SEQS = Number(process.argv[3] ?? 100);
const ROUNDS = Number(process.argv[4] ?? 10);
const FILTER = process.argv[5] ?? '';
const OUT = process.env.OUT ?? '../dados';
const MEMORY = Number(process.env.MEMORY ?? 0);
mkdirSync(OUT, { recursive: true });
/** The rounds before round `r` of a sequence the draw remembers, the most recent first. */
const recentOf = (past: readonly TrailQuestion[][], r: number) => (MEMORY ? past.slice(Math.max(0, r - MEMORY), r).reverse() : []);


interface Q {
  fam: string;
  game: string;
  origin: string;
  op: string;
  ct: string;
  h1: string;
  h2: string;
  h3: string;
  h3w: string;
}

const VAR = ['A', 'B', 'C'];
const units: { stage: string; part: string; level: number; variant: string; gr: number; review: boolean }[] = [];
for (const st of STAGES)
  for (const sub of st.substages) {
    if (!sub.id.startsWith(FILTER)) continue;
    for (let l = 1; l <= levelsOf(sub.id); l++) {
      const spec = levelSpec(sub.id, l)!;
      const review = Boolean(sub.finalRoundsToPass) || spec.recipe.some((line) => line.origin);
      const nv = spec.variants?.length ?? 0;
      if (nv === 0) units.push({ stage: st.id, part: sub.id, level: l, variant: '', gr: 0, review });
      else for (let v = 0; v < nv; v++) units.push({ stage: st.id, part: sub.id, level: l, variant: VAR[v]!, gr: v, review });
    }
  }

const pct = (x: number) => Math.round(x * 1000) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const quant = (xs: number[], p: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))]! : 0;
};
const maxCount = (xs: string[]) => {
  const m = new Map<string, number>();
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
  return Math.max(0, ...m.values());
};
const longest = (xs: string[]) => {
  let best = 0;
  let run = 0;
  xs.forEach((x, i) => {
    run = i > 0 && xs[i - 1] === x ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
};
const distinct = (xs: string[]) => new Set(xs).size;
const counts = (xs: string[]) => {
  const m = new Map<string, number>();
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
  return m;
};
const effN = (m: Map<string, number>) => {
  const total = [...m.values()].reduce((a, b) => a + b, 0);
  let h = 0;
  for (const c of m.values()) h -= (c / total) * Math.log(c / total);
  return Math.exp(h);
};
const csvCell = (v: unknown) => {
  const s = String(v ?? '');
  return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (rows: Record<string, unknown>[]) =>
  rows.length ? [Object.keys(rows[0]!).join(','), ...rows.map((r) => Object.values(r).map(csvCell).join(','))].join('\n') : '';

const unitKey = (u: (typeof units)[number]) => `${u.part} N${u.level}${u.variant ? ` ${u.variant}` : ''}`;

const matrix: Record<string, unknown>[] = [];
const famRows: Record<string, unknown>[] = [];
const opRows: Record<string, unknown>[] = [];
const ctRows: Record<string, unknown>[] = [];
const gameRows: Record<string, unknown>[] = [];
const topRows: Record<string, unknown>[] = [];
const rawRows: Record<string, unknown>[] = [];
const examples: Record<string, unknown> = {};
const k3sets: Record<string, string[]> = {};

const t0 = Date.now();
for (const u of units) {
  const key = unitKey(u);
  const spec = levelSpec(u.part, u.level)!;
  const recipe = recipeOf(spec, u.gr);
  const famsAvail = new Set(recipe.map((l) => l.id)).size;
  const rounds: Q[][][] = []; // [seq][r][pos]
  const asked: TrailQuestion[][][] = []; // [seq][r] as drawn, for the memory
  for (let s = 0; s < SEQS; s++) {
    const seq: Q[][] = [];
    const past: TrailQuestion[][] = [];
    asked.push(past);
    for (let r = 0; r < ROUNDS; r++) {
      const seed = seedFor(key, s, r);
      const drawn = drawEvidencedRound(u.part, u.level, seed, r, u.gr, recentOf(past, r));
      past.push(drawn.map((d) => d.question));
      seq.push(
        drawn.map((d) => ({
          fam: d.family,
          game: d.game,
          origin: d.origin ?? '',
          op: op(d.question),
          ct: content(d.question),
          h1: hash(k1(d.question)),
          h2: hash(k2(d.question)),
          h3: hash(k3(d.question)),
          h3w: hash(k3w(d.question)),
        })),
      );
      if (s < 10)
        drawn.forEach((d, pos) => {
          const q = seq[r]![pos]!;
          rawRows.push({ unit: key, stage: u.stage, part: u.part, level: u.level, variant: u.variant, seq: s, round: r, pos, seed, family: q.fam, game: q.game, origin: q.origin, op: q.op, content: q.ct, k1: q.h1, k2: q.h2, k3: q.h3 });
        });
      if (s === 0 && r < 3) {
        (examples[key] ??= []) as unknown[];
        (examples[key] as unknown[]).push({
          seed,
          round: r,
          questions: drawn.map((d) => ({ family: d.family, game: d.game, op: op(d.question), k1: hash(k1(d.question)), k2: hash(k2(d.question)), k3: hash(k3(d.question)), text: compact(k3obj(d.question)).slice(0, 400), full: d.question })),
        });
      }
    }
    rounds.push(seq);
  }
  const all = rounds.flat(2);
  const flatRounds = rounds.flat();

  // dentro da rodada
  const d1 = flatRounds.map((rd) => distinct(rd.map((q) => q.h1)));
  const d2 = flatRounds.map((rd) => distinct(rd.map((q) => q.h2)));
  const d3 = flatRounds.map((rd) => distinct(rd.map((q) => q.h3)));
  const d3w = flatRounds.map((rd) => distinct(rd.map((q) => q.h3w)));
  const n = flatRounds[0]!.length;
  const maxK3 = flatRounds.map((rd) => maxCount(rd.map((q) => q.h3)));
  const maxOp = flatRounds.map((rd) => maxCount(rd.map((q) => q.op)));
  const maxCt = flatRounds.map((rd) => maxCount(rd.map((q) => q.ct)));
  const runOp = flatRounds.map((rd) => longest(rd.map((q) => q.op)));
  const runK3 = flatRounds.map((rd) => longest(rd.map((q) => q.h3)));
  const maxGame = flatRounds.map((rd) => maxCount(rd.map((q) => q.game)));

  // entre rodadas
  const ov = (field: 'h1' | 'h2' | 'h3' | 'h3w', back: number) => {
    const xs: number[] = [];
    for (const seq of rounds)
      for (let r = back; r < seq.length; r++) {
        const prev = new Set(seq.slice(r - back, r).flat().map((q) => q[field]));
        xs.push(seq[r]!.filter((q) => prev.has(q[field])).length / n);
      }
    return mean(xs);
  };
  const ovAll = (field: 'h3', back: number) => {
    // com menos de `back` rodadas anteriores, usa as que houver (r ≥ 1)
    const xs: number[] = [];
    for (const seq of rounds)
      for (let r = 1; r < seq.length; r++) {
        const prev = new Set(seq.slice(Math.max(0, r - back), r).flat().map((q) => q[field]));
        xs.push(seq[r]!.filter((q) => prev.has(q[field])).length / n);
      }
    return mean(xs);
  };
  const newPerRound: number[] = [];
  const cumDistinct: number[] = [];
  for (const seq of rounds) {
    const seen = new Set<string>();
    seq.forEach((rd, r) => {
      const fresh = new Set(rd.filter((q) => !seen.has(q.h3)).map((q) => q.h3)).size;
      if (r > 0) newPerRound.push(fresh);
      rd.forEach((q) => seen.add(q.h3));
    });
    cumDistinct.push(seen.size);
  }

  // capacidade
  const c1 = counts(all.map((q) => q.h1));
  const c2 = counts(all.map((q) => q.h2));
  const c3 = counts(all.map((q) => q.h3));
  const half = new Set(all.slice(0, Math.floor(all.length / 2)).map((q) => q.h3)).size;
  const top = [...c3.entries()].sort((a, b) => b[1] - a[1]);
  const top10 = top.slice(0, 10).reduce((a, [, c]) => a + c, 0) / all.length;

  // linha de base: sorteios independentes de cada família (sem controle dentro da rodada)
  const pool = new Map<string, string[]>();
  for (const q of all) (pool.get(q.fam) ?? pool.set(q.fam, []).get(q.fam)!).push(q.h3);
  let rng = seedFor('base', key);
  const rand = () => ((rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296);
  const base = flatRounds.map((rd) => distinct(rd.map((q) => { const p = pool.get(q.fam)!; return p[Math.floor(rand() * p.length)]!; })));

  const r1 = mean(d1.map((d) => (n - d) / n));
  const r2 = mean(d1.map((d, i) => (d - d2[i]!) / n));
  const r3 = mean(d2.map((d, i) => (d - d3[i]!) / n));
  const ovPrev3 = ov('h3', 1);
  const row = {
    unit: key,
    stage: u.stage,
    part: u.part,
    level: u.level,
    variant: u.variant,
    review: u.review ? 'sim' : '',
    objective: spec.objective,
    families: famsAvail,
    families_drawn: distinct(all.map((q) => q.fam)),
    games: distinct(all.map((q) => q.game)),
    games_list: [...new Set(all.map((q) => q.game))].join(' '),
    ops: distinct(all.map((q) => q.op)),
    rounds: flatRounds.length,
    questions: all.length,
    unique_exact_pct: pct(mean(d1) / n),
    unique_effective_pct: pct(mean(d3) / n),
    r1_pct: pct(r1),
    r2_pct: pct(r2),
    r3_pct: pct(r3),
    rounds_with_r1r2_pct: pct(mean(d2.map((d) => (d < n ? 1 : 0)))),
    rounds_with_any_rep_pct: pct(mean(d3.map((d) => (d < n ? 1 : 0)))),
    rounds_with_2plus_rep_pct: pct(mean(d3.map((d) => (n - d >= 2 ? 1 : 0)))),
    max_same_q_mean: Math.round(mean(maxK3) * 100) / 100,
    max_same_q_p95: quant(maxK3, 0.95),
    max_same_q_max: Math.max(...maxK3),
    max_same_op_mean: Math.round(mean(maxOp) * 100) / 100,
    max_same_op_max: Math.max(...maxOp),
    max_same_content_mean: Math.round(mean(maxCt) * 100) / 100,
    max_same_content_max: Math.max(...maxCt),
    max_same_game_max: Math.max(...maxGame),
    longest_run_op_mean: Math.round(mean(runOp) * 100) / 100,
    longest_run_op_max: Math.max(...runOp),
    longest_run_same_q_max: Math.max(...runK3),
    overlap_prev_exact_pct: pct(ov('h1', 1)),
    overlap_prev_shuffle_pct: pct(ov('h2', 1)),
    overlap_prev_pct: pct(ovPrev3),
    overlap_prev3_pct: pct(ovAll('h3', 3)),
    overlap_prev5_pct: pct(ovAll('h3', 5)),
    new_per_round_mean: Math.round(mean(newPerRound) * 100) / 100,
    distinct_in_10_rounds_mean: Math.round(mean(cumDistinct) * 10) / 10,
    distinct_exact: c1.size,
    distinct_shuffle: c2.size,
    distinct_effective: c3.size,
    distinct_effective_half_sample: half,
    saturated: half === c3.size ? 'sim' : '',
    effective_n: Math.round(effN(c3) * 10) / 10,
    top1_share_pct: pct(top[0]![1] / all.length),
    top10_share_pct: pct(top10),
    baseline_unique_effective_pct: pct(mean(base) / n),
    control_gain_pp: Math.round((mean(d3) - mean(base)) / n * 1000) / 10,
    unique_effective_without_window_pct: pct(mean(d3w) / n),
    overlap_prev_without_window_pct: pct(ov('h3w', 1)),
    distinct_effective_without_window: distinct(all.map((q) => q.h3w)),
  };
  matrix.push(row);
  k3sets[key] = [...c3.keys()];

  // por família
  const fams = [...new Set(all.map((q) => q.fam))];
  for (const f of fams) {
    const qs = all.filter((q) => q.fam === f);
    const perRound = flatRounds.map((rd) => rd.filter((q) => q.fam === f));
    const cnt = perRound[0]!.length;
    const dupIn = mean(perRound.map((rd) => (rd.length - distinct(rd.map((q) => q.h3))) / Math.max(1, rd.length)));
    const dupInShuffle = mean(perRound.map((rd) => (distinct(rd.map((q) => q.h1)) - distinct(rd.map((q) => q.h2))) / Math.max(1, rd.length)));
    const dupInExact = mean(perRound.map((rd) => (rd.length - distinct(rd.map((q) => q.h1))) / Math.max(1, rd.length)));
    const ovf: number[] = [];
    for (const seq of rounds)
      for (let r = 1; r < seq.length; r++) {
        const prev = new Set(seq[r - 1]!.filter((q) => q.fam === f).map((q) => q.h3));
        const cur = seq[r]!.filter((q) => q.fam === f);
        ovf.push(cur.filter((q) => prev.has(q.h3)).length / cur.length);
      }
    const cf = counts(qs.map((q) => q.h3));
    const topf = Math.max(...cf.values());
    famRows.push({
      unit: key, stage: u.stage, part: u.part, level: u.level, variant: u.variant, family: f, game: qs[0]!.game,
      origin: [...new Set(qs.map((q) => q.origin))].join(' '), ops: [...new Set(qs.map((q) => q.op))].join(' '),
      per_round: cnt, share_pct: pct(qs.length / all.length), draws: qs.length,
      distinct_exact: distinct(qs.map((q) => q.h1)), distinct_shuffle: distinct(qs.map((q) => q.h2)), distinct_effective: cf.size,
      effective_n: Math.round(effN(cf) * 10) / 10, top1_share_pct: pct(topf / qs.length),
      in_round_exact_pct: pct(dupInExact), in_round_shuffle_pct: pct(dupInShuffle), in_round_effective_dup_pct: pct(dupIn),
      overlap_prev_pct: pct(mean(ovf)),
      contents: [...counts(qs.map((q) => q.ct)).entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([c, k]) => `${c} ${pct(k / qs.length)}%`).join(' | '),
    });
  }
  for (const [o, c] of [...counts(all.map((q) => q.op)).entries()].sort((a, b) => b[1] - a[1]))
    opRows.push({ unit: key, stage: u.stage, part: u.part, level: u.level, variant: u.variant, op: o, share_pct: pct(c / all.length) });
  for (const [g, c] of [...counts(all.map((q) => q.game)).entries()].sort((a, b) => b[1] - a[1]))
    gameRows.push({ unit: key, stage: u.stage, part: u.part, level: u.level, variant: u.variant, game: g, share_pct: pct(c / all.length) });
  for (const [g, c] of [...counts(all.map((q) => q.ct)).entries()].sort((a, b) => b[1] - a[1]).slice(0, 25))
    ctRows.push({ unit: key, stage: u.stage, part: u.part, level: u.level, variant: u.variant, content: g, share_pct: pct(c / all.length) });
  // 10 questões mais sorteadas, com texto legível (refaz a rodada onde apareceram pela primeira vez)
  const where = new Map<string, [number, number, number]>();
  rounds.forEach((seq, s) => seq.forEach((rd, r) => rd.forEach((q, p) => { if (!where.has(q.h3)) where.set(q.h3, [s, r, p]); })));
  top.slice(0, 10).forEach(([h, c], rank) => {
    const [s, r, p] = where.get(h)!;
    const q = drawEvidencedRound(u.part, u.level, seedFor(key, s, r), r, u.gr, recentOf(asked[s]!, r))[p]!;
    topRows.push({ unit: key, stage: u.stage, part: u.part, level: u.level, variant: u.variant, rank: rank + 1, k3: h, count: c, share_pct: pct(c / all.length), per_round_mean: Math.round((c / flatRounds.length) * 100) / 100, family: q.family, op: op(q.question), text: compact(k3obj(q.question)).slice(0, 300) });
  });
  console.log(`${key}\tuniq ${row.unique_effective_pct}%\tR1 ${row.r1_pct} R2 ${row.r2_pct} R3 ${row.r3_pct}\tprev ${row.overlap_prev_pct}%\tdistinct ${row.distinct_effective}\t${((Date.now() - t0) / 1000).toFixed(0)}s`);
}

const suffix = FILTER ? `-${FILTER.replace(/\W/g, '')}` : '';
writeFileSync(`${OUT}/matriz-niveis${suffix}.csv`, csv(matrix));
writeFileSync(`${OUT}/familias${suffix}.csv`, csv(famRows));
writeFileSync(`${OUT}/operacoes${suffix}.csv`, csv(opRows));
writeFileSync(`${OUT}/mecanicas${suffix}.csv`, csv(gameRows));
writeFileSync(`${OUT}/conteudos${suffix}.csv`, csv(ctRows));
writeFileSync(`${OUT}/top10-questoes${suffix}.csv`, csv(topRows));
writeFileSync(`${OUT}/questoes-amostra${suffix}.csv`, csv(rawRows));
writeFileSync(`${OUT}/exemplos-rodadas${suffix}.json`, JSON.stringify(examples));
writeFileSync(`${OUT}/k3-conjuntos${suffix}.json`, JSON.stringify(k3sets));
writeFileSync(`${OUT}/matriz-niveis${suffix}.json`, JSON.stringify({ seqs: SEQS, rounds: ROUNDS, generatedAt: new Date().toISOString(), rows: matrix }));
console.log('ok', units.length, 'unidades', ((Date.now() - t0) / 1000).toFixed(0), 's');
