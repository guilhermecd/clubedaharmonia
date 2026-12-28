/**
 * Simulação C (jornada completa por etapa) e parte da D (revisão contra o que o aluno já viu).
 * Regra de passagem real: `applyRound` (D11, D17 acumulativa). Em cada rodada, como a API:
 *   round = rodadas já terminadas pelo aluno naquele nível (passou ou não);
 *   goodRounds = rodadas boas do nível atual (escolhe a variante A/B/C da revisão);
 *   semente nova (aqui reproduzível: hash de cenário, aluno, parte, nível, rodada).
 *
 * Cenários:
 *   S1 acerta tudo — passa em toda rodada (mínimo de rodadas).
 *   S2 passa com o mínimo (8/10) — o sorteio não lê o acerto, então a exposição é a do S1
 *      (`drawLevel(spec, seed, round, goodRounds)`; nada do resultado entra). Registrado, não sorteado.
 *   S3 repete alguns níveis — cada rodada passa com probabilidade 0,6.
 *   S4 dificuldade persistente — numa parte, 5 rodadas abaixo de 8 em cada nível antes de passar
 *      (simulada parte a parte, só a parte).
 *
 * Uso: node run.ts journey.ts [ALUNOS]
 */
import { writeFileSync } from 'node:fs';
import { drawEvidencedRound } from '../../../../packages/games/src/v2/index';
import { STAGES } from '../../../../packages/games/src/trail/stages';
import { NEW_PROGRESS, applyRound } from '../../../../packages/games/src/trail/progress';
import { content, hash, k1, k2, k3 } from './lib/signatures';
import { lcg, seedFor } from './lib/seed';

const STUDENTS = Number(process.argv[3] ?? 200);
const OUT = '../dados';

const pct = (x: number) => Math.round(x * 1000) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const quant = (xs: number[], p: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))]! : 0;
};
const csvCell = (v: unknown) => {
  const s = String(v ?? '');
  return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (rows: Record<string, unknown>[]) =>
  rows.length ? [Object.keys(rows[0]!).join(','), ...rows.map((r) => Object.values(r).map(csvCell).join(','))].join('\n') : '';

interface Seen {
  part: string;
  level: number;
  variant: number;
  review: boolean;
  h1: string;
  h2: string;
  h3: string;
  ct: string;
}

/** Uma rodada sorteada como a API sorteia. */
function play(scn: string, student: number, part: string, level: number, round: number, good: number): Omit<Seen, 'review'>[] {
  const seed = seedFor('jornada', scn, student, part, level, round);
  return drawEvidencedRound(part, level, seed, round, good).map((d) => ({
    part,
    level,
    variant: good,
    h1: hash(k1(d.question)),
    h2: hash(k2(d.question)),
    h3: hash(k3(d.question)),
    ct: content(d.question),
  }));
}

/** Percorre uma parte até concluí-la; `passes(level, tentativa)` decide se a rodada tem 8 ou mais. */
function walkPart(scn: string, student: number, sub: (typeof STAGES)[number]['substages'][number], passes: (level: number, attempt: number) => boolean, out: Seen[]) {
  let progress = NEW_PROGRESS;
  const finished = new Map<number, number>();
  const review = Boolean(sub.finalRoundsToPass);
  for (let guard = 0; !progress.completed && guard < 500; guard++) {
    const level = progress.level;
    const round = finished.get(level) ?? 0;
    for (const q of play(scn, student, sub.id, level, round, progress.goodRounds)) out.push({ ...q, review });
    finished.set(level, round + 1);
    const correct = passes(level, round) ? 10 : 5;
    progress = applyRound(sub, progress, correct, 'd11').progress;
  }
}

/** Métricas de exposição de uma lista de questões vistas, em ordem. */
function exposure(seen: Seen[]) {
  const s1 = new Set<string>();
  const s2 = new Set<string>();
  const c3 = new Map<string, number>();
  let rep1 = 0;
  let rep2 = 0;
  let rep3 = 0;
  for (const q of seen) {
    if (s1.has(q.h1)) rep1++;
    if (s2.has(q.h2)) rep2++;
    if (c3.has(q.h3)) rep3++;
    s1.add(q.h1);
    s2.add(q.h2);
    c3.set(q.h3, (c3.get(q.h3) ?? 0) + 1);
  }
  const n = seen.length;
  return {
    questions: n,
    rounds: n / 10,
    distinct_effective: c3.size,
    seen_before_exact_pct: pct(rep1 / n),
    seen_before_shuffle_pct: pct(rep2 / n),
    seen_before_effective_pct: pct(rep3 / n),
    max_exposure_same_q: Math.max(...c3.values()),
    q_seen_3plus: [...c3.values()].filter((c) => c >= 3).length,
    q_seen_5plus: [...c3.values()].filter((c) => c >= 5).length,
  };
}

const stageRows: Record<string, unknown>[] = [];
const partRows: Record<string, unknown>[] = [];
const reviewRows: Record<string, unknown>[] = [];
const hardRows: Record<string, unknown>[] = [];

const scenarios: Record<string, (st: string, student: number) => (level: number, attempt: number) => boolean> = {
  S1: () => () => true,
  // p = 0,6 por rodada, reproduzível por etapa e aluno
  S3: (st, student) => {
    const r = lcg(seedFor('S3', st, student));
    return () => r() < 0.6;
  },
};

for (const st of STAGES) {
  if (st.substages.length === 0) continue;
  for (const [scn, make] of Object.entries(scenarios)) {
    const perStudent: ReturnType<typeof exposure>[] = [];
    const perPart = new Map<string, ReturnType<typeof exposure>[]>();
    const rev: { seenBefore: number[]; byVariant: Map<number, number[]>; crossVar: number[]; crossVarShuffle: number[] } = { seenBefore: [], byVariant: new Map(), crossVar: [], crossVarShuffle: [] };
    for (let s = 0; s < STUDENTS; s++) {
      const seen: Seen[] = [];
      const decide = make(st.id, s);
      for (const sub of st.substages) {
        const start = seen.length;
        walkPart(scn, s, sub, decide, seen);
        const mine = seen.slice(start);
        (perPart.get(sub.id) ?? perPart.set(sub.id, []).get(sub.id)!).push(exposure(mine));
        if (sub.finalRoundsToPass) {
          // revisão: questões já vistas antes nesta etapa (K3), e entre variantes do mesmo aluno
          const before = new Set(seen.slice(0, start).map((q) => q.h3));
          rev.seenBefore.push(mine.filter((q) => before.has(q.h3)).length / mine.length);
          for (const v of new Set(mine.map((q) => q.variant))) {
            const qs = mine.filter((q) => q.variant === v);
            (rev.byVariant.get(v) ?? rev.byVariant.set(v, []).get(v)!).push(qs.filter((q) => before.has(q.h3)).length / qs.length);
          }
          const earlier = new Set<string>();
          const earlier2 = new Set<string>();
          for (let i = 0; i < mine.length; i += 10) {
            const rd = mine.slice(i, i + 10);
            if (i > 0) {
              rev.crossVar.push(rd.filter((q) => earlier.has(q.h3)).length / 10);
              rev.crossVarShuffle.push(rd.filter((q) => earlier2.has(q.h2)).length / 10);
            }
            rd.forEach((q) => (earlier.add(q.h3), earlier2.add(q.h2)));
          }
        }
      }
      perStudent.push(exposure(seen));
    }
    const agg = (xs: ReturnType<typeof exposure>[]) => ({
      rounds_mean: Math.round(mean(xs.map((x) => x.rounds)) * 10) / 10,
      rounds_p95: quant(xs.map((x) => x.rounds), 0.95),
      questions_mean: Math.round(mean(xs.map((x) => x.questions))),
      distinct_effective_mean: Math.round(mean(xs.map((x) => x.distinct_effective)) * 10) / 10,
      seen_before_exact_pct: Math.round(mean(xs.map((x) => x.seen_before_exact_pct)) * 10) / 10,
      seen_before_shuffle_pct: Math.round(mean(xs.map((x) => x.seen_before_shuffle_pct)) * 10) / 10,
      seen_before_effective_pct: Math.round(mean(xs.map((x) => x.seen_before_effective_pct)) * 10) / 10,
      max_exposure_same_q_mean: Math.round(mean(xs.map((x) => x.max_exposure_same_q)) * 10) / 10,
      max_exposure_same_q_max: Math.max(...xs.map((x) => x.max_exposure_same_q)),
      q_seen_3plus_mean: Math.round(mean(xs.map((x) => x.q_seen_3plus)) * 10) / 10,
      q_seen_5plus_mean: Math.round(mean(xs.map((x) => x.q_seen_5plus)) * 10) / 10,
    });
    stageRows.push({ stage: st.id, scenario: scn, students: STUDENTS, ...agg(perStudent) });
    for (const [part, xs] of perPart) partRows.push({ stage: st.id, part, scenario: scn, ...agg(xs) });
    if (rev.seenBefore.length)
      reviewRows.push({
        stage: st.id,
        scenario: scn,
        review_seen_earlier_in_stage_pct: pct(mean(rev.seenBefore)),
        ...Object.fromEntries([...rev.byVariant.entries()].map(([v, xs]) => [`variant_${'ABC'[v]}_seen_earlier_pct`, pct(mean(xs))])),
        review_round_overlap_with_earlier_review_rounds_pct: pct(mean(rev.crossVar)),
        review_round_overlap_shuffle_pct: pct(mean(rev.crossVarShuffle)),
      });
    console.log(st.id, scn, JSON.stringify(stageRows.at(-1)));
  }
  // S4: dificuldade persistente numa parte (5 rodadas abaixo de 8 por nível antes de passar)
  for (const sub of st.substages) {
    const xs: ReturnType<typeof exposure>[] = [];
    for (let s = 0; s < Math.min(STUDENTS, 100); s++) {
      const seen: Seen[] = [];
      walkPart('S4', s, sub, (_l, attempt) => attempt >= 5, seen);
      xs.push(exposure(seen));
    }
    hardRows.push({
      stage: st.id,
      part: sub.id,
      scenario: 'S4',
      rounds: xs[0]!.rounds,
      distinct_effective_mean: Math.round(mean(xs.map((x) => x.distinct_effective)) * 10) / 10,
      seen_before_exact_pct: Math.round(mean(xs.map((x) => x.seen_before_exact_pct)) * 10) / 10,
      seen_before_shuffle_pct: Math.round(mean(xs.map((x) => x.seen_before_shuffle_pct)) * 10) / 10,
      seen_before_effective_pct: Math.round(mean(xs.map((x) => x.seen_before_effective_pct)) * 10) / 10,
      max_exposure_same_q_mean: Math.round(mean(xs.map((x) => x.max_exposure_same_q)) * 10) / 10,
      max_exposure_same_q_max: Math.max(...xs.map((x) => x.max_exposure_same_q)),
      q_seen_5plus_mean: Math.round(mean(xs.map((x) => x.q_seen_5plus)) * 10) / 10,
    });
  }
}

writeFileSync(`${OUT}/jornada-etapas.csv`, csv(stageRows));
writeFileSync(`${OUT}/jornada-partes.csv`, csv(partRows));
writeFileSync(`${OUT}/jornada-revisoes.csv`, csv(reviewRows));
writeFileSync(`${OUT}/jornada-dificuldade-persistente.csv`, csv(hardRows));
console.log('ok');
