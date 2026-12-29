/**
 * Identidade das rodadas entre duas versões do motor: com as mesmas entradas, toda rodada que na
 * versão ANTES não repetia nada em si (assinatura musical do produto) tem de sair igual na versão
 * DEPOIS; só as que repetiam podem mudar.
 *
 * 1. Em cada versão do código (a antiga num `git worktree`), grave as impressões digitais:
 *      node run.ts identity.ts ../dados/PASTA/identidade.csv [SEQS] [ROUNDS]
 * 2. Compare:
 *      node run.ts identity.ts compare ANTES.csv DEPOIS.csv
 *
 * Cada versão joga as rodadas seguintes com o seu próprio histórico (memória das 3 últimas); por
 * isso, numa sequência, a comparação para na primeira rodada que muda: dali em diante as entradas
 * já não são as mesmas.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { drawLevel, levelSpec, levelsOf, questionSignatures } from '../../../../packages/games/src/v2/index';
import { STAGES } from '../../../../packages/games/src/trail/stages';
import type { TrailQuestion } from '../../../../packages/games/src/keyboard/questions';
import { seedFor } from './lib/seed';

const VAR = ['A', 'B', 'C'];
const hashOf = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16);

if (process.argv[3] === 'compare') {
  const read = (file: string) =>
    readFileSync(file, 'utf8')
      .trim()
      .split('\n')
      .slice(1)
      .map((line) => {
        const [unit, seq, round, repeats, hash] = line.split(',');
        return { key: `${unit},${seq},${round}`, sequence: `${unit},${seq}`, unit: unit!, repeats: repeats === '1', hash: hash! };
      });
  const after = new Map(read(process.argv[5]!).map((row) => [row.key, row.hash]));
  let without = 0;
  let same = 0;
  let withRepetition = 0;
  let changed = 0;
  const stopped = new Set<string>();
  const broken = new Set<string>();
  for (const row of read(process.argv[4]!)) {
    if (stopped.has(row.sequence)) continue;
    const equal = after.get(row.key) === row.hash;
    if (row.repeats) {
      withRepetition++;
      if (!equal) changed++;
    } else {
      without++;
      if (equal) same++;
      else broken.add(row.unit);
    }
    if (!equal) stopped.add(row.sequence);
  }
  console.log(`sem repetição: ${without}, iguais: ${same}; com repetição: ${withRepetition}, mudaram: ${changed}`);
  console.log(`unidades com rodada sem repetição alterada: ${broken.size}`, [...broken].slice(0, 10));
} else {
  const OUT = process.argv[3]!;
  const SEQS = Number(process.argv[4] ?? 100);
  const ROUNDS = Number(process.argv[5] ?? 10);
  const rows = ['unit,seq,round,repeats,hash'];
  for (const stage of STAGES)
    for (const part of stage.substages)
      for (let level = 1; level <= levelsOf(part.id); level++) {
        const spec = levelSpec(part.id, level)!;
        const variants = spec.variants?.length ?? 0;
        for (let v = 0; v < Math.max(1, variants); v++) {
          const unit = `${part.id} N${level}${variants ? ` ${VAR[v]}` : ''}`;
          for (let s = 0; s < SEQS; s++) {
            const past: TrailQuestion[][] = [];
            for (let r = 0; r < ROUNDS; r++) {
              const recent = past.slice(Math.max(0, r - 3), r).reverse();
              const round = drawLevel(spec, seedFor(unit, s, r), r, v, recent).map((q) => q.question);
              const musical = round.map((q) => questionSignatures(q).musical);
              rows.push([unit, s, r, new Set(musical).size < musical.length ? 1 : 0, hashOf(JSON.stringify(round))].join(','));
              past.push(round);
            }
          }
        }
      }
  writeFileSync(OUT, rows.join('\n'));
  console.log('ok', rows.length - 1, 'rodadas');
}
