/**
 * Investigação especial da T8: construções da escala inteira, mesma escala na rodada e entre
 * rodadas, balanceamento das cinco escalas e jornada (quantas vezes o aluno monta a mesma escala).
 * Classificação das famílias pela operação (seção 10 do pedido), a partir de
 * `docs/trilha/T8-escala-maior/EVIDENCIAS-POR-FAMILIA.md` e do código (`packages/games/src/scale`).
 *
 * Uso: node run.ts t8.ts [SEQS] [ALUNOS]
 */
import { writeFileSync } from 'node:fs';
import { drawEvidencedRound, levelSpec, levelsOf } from '../../../../packages/games/src/v2/index';
import { findSubstage } from '../../../../packages/games/src/trail/stages';
import { NEW_PROGRESS, applyRound } from '../../../../packages/games/src/trail/progress';
import { compact, content, hash, k1, k2, k3, k3obj, op } from './lib/signatures';
import { lcg, seedFor } from './lib/seed';

const SEQS = Number(process.argv[3] ?? 100);
const STUDENTS = Number(process.argv[4] ?? 200);
const OUT = '../dados';

/** Operação de cada família da T8 (categorias do pedido, seção 10). */
export const T8_CATEGORY: Record<string, string> = {
  EM04: 'construir a escala inteira (nomes)', EM31: 'construir a escala inteira (nomes)',
  EM16: 'construir a escala inteira (teclado)', EM27: 'construir a escala inteira (teclado)', EM34: 'construir a escala inteira (teclado)',
  EM11: 'construir o padrão (T/ST)',
  EM05: 'completar segmento', EM35: 'completar segmento', EM26: 'completar segmento', EM33: 'completar segmento', EM15: 'completar segmento', EM14: 'completar segmento', EM09: 'completar segmento',
  EM36: 'continuar / próxima nota', EM59: 'continuar / próxima nota', EM17: 'continuar / próxima nota',
  EM06: 'identificar a nota que falta', EM24: 'identificar a nota que falta (grafia)', EM41: 'identificar a nota que falta (grafia)',
  EM01: 'reconhecer a ordem', EM29: 'reconhecer a ordem', EM02: 'reconhecer a ordem (direção)',
  EM03: 'identificar erros', EM13: 'identificar erros', EM28: 'identificar erros', EM43: 'identificar erros', EM44: 'identificar erros', EM45: 'identificar erros', EM46: 'identificar erros', EM57: 'identificar erros',
  EM18: 'identificar graus', EM19: 'identificar graus', EM20: 'identificar graus', EM21: 'identificar graus', EM22: 'identificar graus', EM23: 'identificar graus', EM32: 'identificar graus', EM38: 'identificar graus',
  EM07: 'estrutura (tom/semitom)', EM08: 'estrutura (tom/semitom)', EM10: 'estrutura (tom/semitom)', EM12: 'estrutura (tom/semitom)', EM30: 'estrutura (tom/semitom)',
  EM37: 'ler na pauta', EM39: 'ler na pauta', EM42: 'ler na pauta', EM40: 'escrever na pauta',
  EM47: 'ouvir e comparar', EM48: 'ouvir e comparar', EM49: 'ouvir e comparar', EM50: 'ouvir e corresponder', EM51: 'ouvir e corresponder', EM52: 'ouvir e corresponder', EM53: 'ouvir e classificar', EM54: 'ouvir e classificar', EM55: 'ouvir e classificar',
  EM56: 'aplicar (pertencimento)', EM58: 'aplicar (pertencimento)', EM60: 'aplicar (produzir)', EM61: 'aplicar (produzir)',
};

/** Construção da escala inteira: as famílias integrais e o EM25 na forma inteira (7 casas). */
function isWholeBuild(fam: string, q: any): boolean {
  if (T8_CATEGORY[fam]?.startsWith('construir a escala inteira')) return true;
  if (fam === 'EM25') return q.slots.filter((s: unknown) => s === null).length === 7;
  return false;
}
const scaleOf = (q: any) => content(q);

const pct = (x: number) => Math.round(x * 1000) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const csvCell = (v: unknown) => {
  const s = String(v ?? '');
  return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (rows: Record<string, unknown>[]) =>
  rows.length ? [Object.keys(rows[0]!).join(','), ...rows.map((r) => Object.values(r).map(csvCell).join(','))].join('\n') : '';

const parts = Array.from({ length: 10 }, (_, i) => `T8.${i + 1}`);
const levelRows: Record<string, unknown>[] = [];
const catRows: Record<string, unknown>[] = [];
const scaleRows: Record<string, unknown>[] = [];
const examples: string[] = [];

for (const part of parts)
  for (let level = 1; level <= levelsOf(part); level++) {
    const nv = levelSpec(part, level)!.variants?.length ?? 1;
    for (let v = 0; v < nv; v++) {
      const key = `${part} N${level}${nv > 1 ? ` ${'ABC'[v]}` : ''}`;
      const builds: number[] = [];
      const buildsDistinct: number[] = [];
      const buildsSameScale: number[] = [];
      const sameScaleMax: number[] = [];
      const buildPrevSame: number[] = [];
      const buildPrevExact: number[] = [];
      const cats = new Map<string, number>();
      const scales = new Map<string, number>();
      let total = 0;
      for (let s = 0; s < SEQS; s++) {
        let prev: { h1: string; h2: string }[] = [];
        for (let r = 0; r < 10; r++) {
          const seed = seedFor('t8', key, s, r);
          const round = drawEvidencedRound(part, level, seed, r, v);
          const wb = round.filter((d) => isWholeBuild(d.family, d.question));
          const sigs = wb.map((d) => ({ h1: hash(k1(d.question)), h2: hash(k2(d.question)), sc: scaleOf(d.question) }));
          builds.push(wb.length);
          buildsDistinct.push(new Set(sigs.map((x) => x.h2)).size);
          const bySc = new Map<string, number>();
          sigs.forEach((x) => bySc.set(x.sc, (bySc.get(x.sc) ?? 0) + 1));
          buildsSameScale.push(Math.max(0, ...bySc.values()));
          const ct = new Map<string, number>();
          for (const d of round) {
            const c = scaleOf(d.question);
            if (c.startsWith('escala')) ct.set(c, (ct.get(c) ?? 0) + 1);
            cats.set(T8_CATEGORY[d.family] ?? (d.family === 'EM25' ? 'construir a escala (grafia)' : '?'), (cats.get(T8_CATEGORY[d.family] ?? (d.family === 'EM25' ? 'construir a escala (grafia)' : '?')) ?? 0) + 1);
            if (c.startsWith('escala')) scales.set(c, (scales.get(c) ?? 0) + 1);
            total++;
          }
          sameScaleMax.push(Math.max(0, ...ct.values()));
          if (r > 0 && sigs.length) {
            buildPrevSame.push(sigs.filter((x) => prev.some((p) => p.h2 === x.h2)).length / sigs.length);
            buildPrevExact.push(sigs.filter((x) => prev.some((p) => p.h1 === x.h1)).length / sigs.length);
          }
          prev = sigs;
          if (s === 0 && r < 2) {
            examples.push(`\n### ${key} — rodada ${r + 1} da sequência 1 (semente ${seed}, round=${r})\n`);
            round.forEach((d, i) => examples.push(`${i + 1}. ${d.family} [${T8_CATEGORY[d.family] ?? (d.family === 'EM25' ? (isWholeBuild('EM25', d.question) ? 'construir a escala inteira (grafia)' : 'completar segmento (grafia)') : '?')}] ${op(d.question)} · K2 ${hash(k2(d.question))} — ${compact(k3obj(d.question)).slice(0, 220)}`));
          }
        }
      }
      levelRows.push({
        unit: key,
        whole_builds_per_round: Math.round(mean(builds) * 100) / 100,
        whole_builds_distinct_per_round: Math.round(mean(buildsDistinct) * 100) / 100,
        whole_builds_identical_in_round_pct: pct(mean(builds.map((b, i) => (b ? (b - buildsDistinct[i]!) / 10 : 0)))),
        whole_builds_same_scale_max: Math.max(...buildsSameScale),
        same_scale_in_round_mean: Math.round(mean(sameScaleMax) * 100) / 100,
        same_scale_in_round_max: Math.max(...sameScaleMax),
        whole_build_repeats_prev_round_shuffle_pct: buildPrevSame.length ? pct(mean(buildPrevSame)) : '',
        whole_build_repeats_prev_round_exact_pct: buildPrevExact.length ? pct(mean(buildPrevExact)) : '',
      });
      for (const [c, n] of [...cats.entries()].sort((a, b) => b[1] - a[1])) catRows.push({ unit: key, category: c, share_pct: pct(n / total) });
      for (const [c, n] of [...scales.entries()].sort((a, b) => b[1] - a[1])) scaleRows.push({ unit: key, scale: c, share_pct: pct(n / total) });
      console.log(key, JSON.stringify(levelRows.at(-1)));
    }
  }

// Jornada na T8: construções inteiras por aluno, por escala, e quantas repetem uma já feita
const journey: Record<string, unknown>[] = [];
for (const scn of ['S1', 'S3'] as const) {
  const per: { total: number; distinct: number; byScale: Map<string, number>; exactRepeats: number; maxSame: number }[] = [];
  for (let s = 0; s < STUDENTS; s++) {
    const decide = scn === 'S1' ? () => true : (() => { const r = lcg(seedFor('S3', 'T8', s)); return () => r() < 0.6; })();
    const seen2 = new Map<string, number>();
    const seen1 = new Set<string>();
    let exactRepeats = 0;
    const byScale = new Map<string, number>();
    let total = 0;
    for (const part of parts) {
      const sub = findSubstage(part)!.substage;
      let progress = NEW_PROGRESS;
      const finished = new Map<number, number>();
      while (!progress.completed) {
        const level = progress.level;
        const round = finished.get(level) ?? 0;
        for (const d of drawEvidencedRound(part, level, seedFor('t8j', scn, s, part, level, round), round, progress.goodRounds)) {
          if (!isWholeBuild(d.family, d.question)) continue;
          total++;
          const h2 = hash(k2(d.question));
          const h1 = hash(k1(d.question));
          if (seen1.has(h1)) exactRepeats++;
          seen1.add(h1);
          seen2.set(h2, (seen2.get(h2) ?? 0) + 1);
          const sc = `${scaleOf(d.question)} ${d.family}`;
          byScale.set(sc, (byScale.get(sc) ?? 0) + 1);
        }
        finished.set(level, round + 1);
        progress = applyRound(sub, progress, decide() ? 10 : 5, 'd11').progress;
      }
    }
    per.push({ total, distinct: seen2.size, byScale, exactRepeats, maxSame: Math.max(...seen2.values()) });
  }
  const keys = [...new Set(per.flatMap((p) => [...p.byScale.keys()]))].sort();
  journey.push({
    scenario: scn,
    whole_builds_mean: Math.round(mean(per.map((p) => p.total)) * 10) / 10,
    distinct_whole_builds_mean: Math.round(mean(per.map((p) => p.distinct)) * 10) / 10,
    identical_shuffle_repeats_mean: Math.round(mean(per.map((p) => p.total - p.distinct)) * 10) / 10,
    identical_exact_repeats_mean: Math.round(mean(per.map((p) => p.exactRepeats)) * 10) / 10,
    max_same_build_mean: Math.round(mean(per.map((p) => p.maxSame)) * 10) / 10,
    max_same_build_max: Math.max(...per.map((p) => p.maxSame)),
    by_scale_family: keys.map((k) => `${k}: ${Math.round(mean(per.map((p) => p.byScale.get(k) ?? 0)) * 10) / 10}`).join(' | '),
  });
  console.log(JSON.stringify(journey.at(-1)));
}

writeFileSync(`${OUT}/t8-niveis.csv`, csv(levelRows));
writeFileSync(`${OUT}/t8-operacoes.csv`, csv(catRows));
writeFileSync(`${OUT}/t8-escalas.csv`, csv(scaleRows));
writeFileSync(`${OUT}/t8-jornada-construcoes.csv`, csv(journey));
writeFileSync(`${OUT}/t8-exemplos.md`, `# T8 — rodadas reais geradas pelo aplicativo (duas sucessivas por nível)\n\nGeradas por \`drawEvidencedRound\` com as sementes indicadas. K2 igual = mesma questão, só outra arrumação. Texto = forma K3 (sem distratores, sem arrumação).\n${examples.join('\n')}\n`);
console.log('ok');
