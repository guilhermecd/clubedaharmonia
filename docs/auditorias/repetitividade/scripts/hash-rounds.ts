// Impressão digital das rodadas sem histórico: a mesma em duas versões do código = mesmas rodadas.
// Uso: node run.ts hash-rounds.ts [RODADAS por unidade]
import { createHash } from 'node:crypto';
import { drawEvidencedRound, levelsOf, variantsOf } from '../../../../packages/games/src/v2/index';
import { STAGES } from '../../../../packages/games/src/trail/stages';
const N = Number(process.argv[3] ?? 50);
const all = createHash('sha256');
let units = 0;
for (const stage of STAGES)
  for (const part of stage.substages)
    for (let level = 1; level <= levelsOf(part.id); level++)
      for (let good = 0; good < Math.max(1, variantsOf(part.id, level)); good++) {
        units++;
        for (let s = 0; s < N; s++) all.update(JSON.stringify(drawEvidencedRound(part.id, level, s * 7919 + 13, s % 5, good)));
      }
console.log(units, 'unidades', all.digest('hex'));
