/**
 * (1) Repetição forçada × falta de controle, por família: mínimo inevitável de repetições numa
 *     rodada = max(0, cota − questões possíveis observadas); compara com o observado.
 * (2) A regra "mesma resposta no máximo 3 seguidas" (`rightAnswerKey`) nas sequências: com que
 *     frequência duas questões musicalmente iguais (K2) têm chaves diferentes, e duas diferentes têm a mesma.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { drawEvidencedRound } from '../../../../packages/games/src/v2/index';
import { rightAnswerKey } from '../../../../packages/games/src/keyboard/rounds';
import { hash, k2 } from './lib/signatures';
import { seedFor } from './lib/seed';

const fam = readFileSync('../dados/familias.csv', 'utf8').trim().split('\n');
const head = fam[0]!.split(',');
const idx = (k: string) => head.indexOf(k);
const parse = (line: string) => { const out: string[] = []; let cur = ''; let q = false; for (const c of line) { if (c === '"') q = !q; else if (c === ',' && !q) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; };
const rows = fam.slice(1).map(parse);
const out: string[] = ['unit,family,game,per_round,distinct_effective,forced_dup_pct,observed_dup_pct,excess_pp,diagnosis'];
for (const r of rows) {
  const per = Number(r[idx('per_round')]); const d = Number(r[idx('distinct_effective')]); const obs = Number(r[idx('in_round_effective_dup_pct')]);
  const forced = Math.round((Math.max(0, per - d) / per) * 1000) / 10;
  const excess = Math.round((obs - forced) * 10) / 10;
  const diag = forced > 0 ? (excess <= 1 ? 'forçada (banco menor que a cota); controle ótimo' : 'forçada + controle insuficiente') : excess > 1 ? 'controle insuficiente (banco suficiente)' : 'ok';
  if (forced > 0 || excess > 1) out.push([r[idx('unit')], r[idx('family')], r[idx('game')], per, d, forced, obs, excess, diag].join(','));
}
writeFileSync('../dados/controle-familias.csv', out.join('\n'));
console.log(out.length - 1, 'famílias com repetição dentro da rodada');

// (2) chaves por índice
const cases: [string, number][] = [['T8.1', 2], ['T9.2', 2], ['T9.3', 2], ['T8.4', 1], ['T7.10', 1], ['T1.2', 5], ['T9.4', 1]];
const res: string[] = ['part,level,pairs_same_music,of_which_key_differs_pct,pairs_different_music,of_which_key_equal_pct'];
for (const [part, level] of cases) {
  let same = 0, sameDiff = 0, diff = 0, diffEq = 0;
  for (let s = 0; s < 1000; s++) {
    const qs = drawEvidencedRound(part, level, seedFor('ctl', part, level, s)).map((d) => d.question);
    for (let i = 0; i < qs.length; i++) for (let j = i + 1; j < qs.length; j++) {
      const a = qs[i]!, b = qs[j]!;
      if (a.kind !== b.kind || !['scaleSequence', 'pathSequence', 'soundSequence', 'keyPairs', 'notePairs', 'rhythmSequence'].includes(a.kind)) continue;
      const ka = rightAnswerKey(a), kb = rightAnswerKey(b);
      if (ka === undefined) continue;
      if (hash(k2(a)) === hash(k2(b))) { same++; if (ka !== kb) sameDiff++; } else { diff++; if (ka === kb) diffEq++; }
    }
  }
  res.push([part, level, same, same ? Math.round((sameDiff / same) * 1000) / 10 : '', diff, diff ? Math.round((diffEq / diff) * 1000) / 10 : ''].join(','));
}
writeFileSync('../dados/chave-por-indice.csv', res.join('\n'));
console.log(res.join('\n'));
