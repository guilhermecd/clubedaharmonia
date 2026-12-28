// Posições das respostas e repetições de A4–A6 (T6.2 N2) e O1–O3 (T6.8 N1): COMPARATIVO, seção 3.1.
// Uso: node run.ts probe-t6.ts
import { drawEvidencedRound, rightAnswerKey } from '../../../../packages/games/src/index';
import { questionSignatures } from '../../../../packages/games/src/v2/signature';
for (const [p, l] of [['T6.2', 2], ['T6.8', 1]] as const) {
  const per = new Map<string, Map<string, number>>(); let rep = 0; const ex: string[] = [];
  for (let s = 1; s <= 300; s++) {
    const r = drawEvidencedRound(p, l, s * 7 + 1, s % 4);
    const seen = new Map<string, number>();
    for (const q of r) {
      const k = rightAnswerKey(q.question) ?? '?';
      const m = per.get(q.family) ?? new Map(); m.set(k, (m.get(k) ?? 0) + 1); per.set(q.family, m);
      const sig = q.family + questionSignatures(q.question).arranged;
      seen.set(sig, (seen.get(sig) ?? 0) + 1);
    }
    for (const [sig, c] of seen) if (c > 1) { rep += c - 1; if (ex.length < 2) ex.push(sig.slice(0, 300)); }
  }
  console.log(p, l, 'repeats', rep, [...per].map(([f, m]) => f + ':' + JSON.stringify(Object.fromEntries(m))).join(' | '));
  console.log(ex.join('\n'));
}
