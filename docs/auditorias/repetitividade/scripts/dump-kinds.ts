import { drawEvidencedRound, levelsOf } from '../../../../packages/games/src/v2/index';
import { STAGES } from '../../../../packages/games/src/trail/stages';
import { writeFileSync } from 'node:fs';
const seen = new Map<string, unknown>();
let levels = 0;
for (const st of STAGES) for (const sub of st.substages) {
  const n = levelsOf(sub.id);
  if (n !== sub.levels) console.log('MISMATCH', sub.id, n, sub.levels);
  for (let l = 1; l <= n; l++) { levels++;
    for (let s = 1; s <= 3; s++) for (const q of drawEvidencedRound(sub.id, l, s)) {
      const k = q.question.kind + ':' + ((q.question as any).ask ?? (q.question as any).prompt?.type ?? '');
      if (!seen.has(k)) seen.set(k, { at: `${sub.id} N${l} ${q.family}`, q: q.question });
    }
  }
}
console.log('levels', levels, 'kinds', seen.size);
writeFileSync('../dados/kinds-sample.json', JSON.stringify(Object.fromEntries(seen), null, 1));
for (const [k, v] of seen) console.log(k, (v as any).at, Object.keys((v as any).q).join(','));
