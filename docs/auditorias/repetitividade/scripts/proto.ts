/**
 * Protótipo de AVALIAÇÃO (não é implementação do produto) das frentes A e B do plano técnico.
 *
 * `drawLevelProto` é uma cópia fiel de `drawLevel` (packages/games/src/v2/rounds.ts, main 4de5236) com
 * um único ponto novo: em cada lugar da rodada, a família sorteia até `tries` candidatas e fica a de
 * menor custo — repetir na rodada (assinatura musical) custa mais que tudo; ter saído numa rodada
 * recente custa mais quanto mais recente (prioriza a menos recente quando não há inédita). Com
 * tries = 1 e sem histórico, é idêntica ao motor real (conferido em todas as unidades: `fidelity`).
 *
 * Políticas: P0 atual · A (sem repetição na rodada + chave de resposta por valor) · B1 (A + última
 * rodada) · B3 (A + três últimas). Mede repetição na rodada, sobreposição, sorteios de família por
 * rodada, tentativas de rodada inteira, tempo, falhas e deriva das distribuições (conteúdo).
 *
 * Uso: node run.ts proto.ts [SEQS] [TRIES]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { drawLevel, fillBalanced, levelSpec, levelsOf, recipeOf } from '../../../../packages/games/src/v2/index';
import type { Family, LevelSpec, V2Question } from '../../../../packages/games/src/v2/rounds';
import { type DrawState, newDrawState } from '../../../../packages/games/src/drawing';
import { longestRun, noteAsked, rightAnswerKey } from '../../../../packages/games/src/keyboard/rounds';
import type { TrailQuestion } from '../../../../packages/games/src/keyboard/questions';
import { type Random, seededRandom } from '../../../../packages/games/src/random';
import { type PlannedSlot, planRecipe } from '../../../../packages/games/src/recipe';
import { STAGES } from '../../../../packages/games/src/trail/stages';
import { canon, content, hash, k1, k2, k2obj, k3 } from './lib/signatures';
import { seedFor } from './lib/seed';

const SEQS = Number(process.argv[3] ?? 20);
const ONLY = (process.argv[5] ?? '').split(',');
const OUT = process.argv[6] ?? '../dados/prototipo-politicas.csv';
/** Famílias cujo estímulo é decidido pela posição da resposta (probe-want.ts). */
const TIED = new Set(readFileSync('../dados/estimulo-por-posicao.csv', 'utf8').split('\n').filter((l) => l.endsWith(',sim')).map((l) => l.split(',')[1]!));
const TRIES = Number(process.argv[4] ?? 8);

// ---------- cópias fiéis das funções privadas de rounds.ts ----------
function placesOfAnswers(random: Random, slots: readonly PlannedSlot<Family>[], round: number, distinctTied = false): number[] {
  const wants: number[] = [];
  const byFamily = new Map<string, number[]>();
  const keyOf = (slot: PlannedSlot<Family>) => `${slot.id}:${slot.family.options ?? 0}`;
  slots.forEach((slot, i) => byFamily.set(keyOf(slot), [...(byFamily.get(keyOf(slot)) ?? []), i]));
  const free = new Map<number, number[]>();
  const fixed = new Map<number, number[]>();
  for (const [, indexes] of byFamily) {
    const family = slots[indexes[0]!]!.family;
    const k = family.options;
    if (!k) continue;
    // frente A, sem reposição: quando a posição decide o estímulo, cada posição uma vez antes de repetir
    const own = family.positions?.(random, indexes.length, round) ??
      (distinctTied && TIED.has(slots[indexes[0]!]!.id) ? cycleShuffled(random, indexes.length, k) : undefined);
    if (own) {
      indexes.forEach((slot, i) => (wants[slot] = own[i]!));
      fixed.set(k, [...(fixed.get(k) ?? []), ...own]);
    } else free.set(k, [...(free.get(k) ?? []), ...indexes]);
  }
  for (const [k, indexes] of free) {
    const places = fillBalanced(random, indexes.length, k, fixed.get(k) ?? [], round);
    indexes.forEach((slot, i) => (wants[slot] = places[i]!));
  }
  return wants;
}
function cycleShuffled(random: Random, n: number, k: number): number[] {
  const out: number[] = [];
  while (out.length < n) {
    const block = Array.from({ length: k }, (_, i) => i);
    for (let i = k - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [block[i], block[j]] = [block[j]!, block[i]!];
    }
    out.push(...block);
  }
  return out.slice(0, n);
}
function needsSound(question: TrailQuestion): TrailQuestion {
  if (question.kind === 'listen' || question.kind === 'soundSequence') return { ...question, soundRequired: true };
  if (question.kind === 'sequence' && 'heard' in question) return { ...question, soundRequired: true };
  if (question.kind === 'rhythmSequence') return { ...question, soundRequired: true };
  return question;
}

/** Chave de resposta por VALOR (frente A): sequências e pares comparam notas, passos e pares, não índices. */
const INDEXED = new Set(['scaleSequence', 'pathSequence', 'soundSequence', 'rhythmSequence', 'pairs', 'rhythmPairs', 'notePairs', 'keyPairs']);
export function valueAnswerKey(q: TrailQuestion): string | undefined {
  if (!INDEXED.has(q.kind)) return rightAnswerKey(q);
  if (q.kind === 'scaleSequence' && q.ask === 'melody') return undefined;
  const o = k2obj(q);
  return hash(canon(o.answer ?? o.pairs));
}

export interface Policy {
  tries: number;
  valueKey: boolean;
  distinctTied?: boolean;
  /** Assinatura musical → rodadas atrás (1 = a última). */
  history?: Map<string, number>;
  memory: number;
}
export interface Stats {
  draws: number;
  attempts: number;
  fallbacks?: number;
}

/** Cópia e restauração do estado de sorteio: cada candidata sorteia sobre o mesmo estado; fica o da escolhida. */
type Snap = { recent: string[]; lastFirst?: number; halves: [string, unknown[]][]; used: string[] };
const snap = (s: DrawState): Snap => ({ recent: [...s.recent], lastFirst: s.lastFirst, halves: [...s.halves].map(([k, v]) => [k, [...v]]), used: [...s.used] });
function restore(s: DrawState, v: Snap) {
  s.recent.splice(0, s.recent.length, ...v.recent);
  s.lastFirst = v.lastFirst;
  s.halves.clear();
  for (const [k, a] of v.halves) s.halves.set(k, [...a]);
  s.used.clear();
  for (const k of v.used) s.used.add(k);
}

export function drawLevelProto(spec: LevelSpec, seed: number, round: number, goodRounds: number, policy: Policy, stats: Stats): V2Question[] {
  const random = seededRandom(seed);
  const recipe = recipeOf(spec, goodRounds);
  for (let tries = 0; tries < 300; tries++) {
    stats.attempts++;
    if (tries === 100 && policy.history?.size) stats.fallbacks = (stats.fallbacks ?? 0) + 1;
    const slots = planRecipe(random, recipe, spec.allowLongRuns ? { allowLongRuns: true } : {});
    const wants = placesOfAnswers(random, slots, round, policy.distinctTied);
    const extras = spec.prepare?.(random, slots, round) ?? [];
    const state = newDrawState(random);
    const usedInRound = new Set<string>();
    const questions = slots.map((slot, index): V2Question => {
      state.index = index;
      let best: TrailQuestion | undefined;
      let bestCost = Infinity;
      let bestSig = '';
      let bestSnap: Snap | undefined;
      const before = policy.tries > 1 ? snap(state) : undefined;
      for (let t = 0; t < policy.tries; t++) {
        stats.draws++;
        if (before && t > 0) restore(state, before);
        let drawn: TrailQuestion;
        try {
          drawn = slot.family.draw({ state, want: wants[index] ?? 0, round, extra: extras[index] });
        } catch (e) {
          if (t === 0 || !best) throw e;
          break;
        }
        const q = slot.family.modality === 'auditory' ? needsSound(drawn) : drawn;
        if (policy.tries === 1) {
          best = q;
          break;
        }
        const sig = hash(k3(q));
        // recuo: depois de 100 rodadas recusadas pelas regras da ficha, a memória sai (vale a regra, não a preferência)
        const ago = tries < 100 ? policy.history?.get(sig) : undefined;
        const cost = (usedInRound.has(sig) ? 1000 : 0) + (ago !== undefined ? 100 * (policy.memory + 1 - ago) : 0);
        if (cost < bestCost) {
          best = q;
          bestCost = cost;
          bestSig = sig;
          bestSnap = snap(state);
        }
        if (cost === 0) break;
      }
      if (bestSnap) restore(state, bestSnap);
      if (policy.tries > 1) usedInRound.add(bestSig);
      const question = best!;
      const competencies = [...new Set([...spec.evidencedByAll, ...(slot.family.evidence?.(question) ?? [])])];
      const origin = slot.family.originOf?.(question) ?? slot.origin;
      return {
        question,
        objective: slot.family.objectiveOf?.(question) ?? spec.objective,
        family: slot.id,
        game: slot.family.game,
        ...(origin ? { origin } : {}),
        objectiveCompetencies: (origin && spec.originCompetencies?.[origin]) || spec.objectiveCompetencies,
        competencies,
        modality: slot.family.modality ?? 'visual',
        preparatory: origin ? (spec.preparatoryOrigins ?? []).includes(origin) : (spec.preparatory ?? false),
      };
    });
    const asked = questions.map((q) => q.question);
    const key = policy.valueKey ? valueAnswerKey : rightAnswerKey;
    if (
      longestRun(asked.map(key)) <= 3 &&
      (spec.fixedTargetName || longestRun(asked.map(noteAsked)) <= 2) &&
      (spec.check?.(questions) ?? true)
    )
      return questions;
  }
  throw new Error(`No round of ${spec.objective} keeps the rules of its sheet`);
}

// ---------- avaliação ----------
const pct = (x: number) => Math.round(x * 1000) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const distinct = (xs: string[]) => new Set(xs).size;
const csvCell = (v: unknown) => {
  const s = String(v ?? '');
  return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (rows: Record<string, unknown>[]) =>
  rows.length ? [Object.keys(rows[0]!).join(','), ...rows.map((r) => Object.values(r).map(csvCell).join(','))].join('\n') : '';

interface Unit { key: string; stage: string; part: string; level: number; gr: number; spec: LevelSpec }
const units: Unit[] = [];
for (const st of STAGES)
  for (const sub of st.substages)
    for (let l = 1; l <= levelsOf(sub.id); l++) {
      const spec = levelSpec(sub.id, l)!;
      const nv = spec.variants?.length ?? 0;
      if (!nv) units.push({ key: `${sub.id} N${l}`, stage: st.id, part: sub.id, level: l, gr: 0, spec });
      else for (let v = 0; v < nv; v++) units.push({ key: `${sub.id} N${l} ${'ABC'[v]}`, stage: st.id, part: sub.id, level: l, gr: v, spec });
    }
// Propostas em avaliação (NÃO aprovadas): mesma spec do nível, só as cotas mudam (DECISOES-PEDAGOGICAS.md)
const PROPOSALS: [string, number, Record<string, number>][] = [
  ['T8.1', 2, { EM04: 1, EM05: 4, EM06: 5 }],
  ['T8.1', 1, { EM01: 4, EM02: 2, EM03: 4 }],
  ['T6.2', 1, { A1: 4, A2: 5, A3: 1 }],
  ['T9.2', 2, { AC09: 2, AC10: 2, AC11: 1, AC12: 1, AC13: 1, AC14: 1, AC15: 2 }],
  ['T9.3', 2, { AC16: 2, AC17: 2, AC18: 1, AC19: 1, AC20: 1, AC21: 1, AC22: 2 }],
  ['T5.3', 1, { FV: 3, VF: 3, VC: 4 }],
  ['T5.7', 1, { AI: 3, AS: 4, AL: 3 }],
  ['T4.1', 1, { NOM: 4, REF: 1, CLV: 3, VIZ: 2 }],
  ['T3.4', 1, { NM: 5, SP: 3, PN: 2 }],
  ['T3.5', 1, { NM: 4, PN: 3, CP: 3 }],
  ['T9.5', 2, { AC31: 2, AC33: 2, AC35: 3, AC36: 3 }],
];
for (const [part, level, counts] of PROPOSALS) {
  const base = levelSpec(part, level)!;
  const byId = new Map(base.recipe.map((l) => [l.id, l.family]));
  const recipe = Object.entries(counts).map(([id, count]) => {
    const family = byId.get(id);
    if (!family) throw new Error(`${part} N${level} sem a família ${id}`);
    return { family, id, count };
  });
  if (recipe.reduce((a, l) => a + l.count, 0) !== 10) throw new Error(`${part} N${level}: a proposta não soma 10`);
  const label = Object.entries(counts).map(([id, c]) => `${id}x${c}`).join(' ');
  units.push({ key: `${part} N${level} proposta ${label}`, stage: part.split('.')[0]!, part, level, gr: 0, spec: { ...base, recipe } });
}

// 1) fidelidade: P0 == motor real
let checked = 0;
for (const u of units.filter((u) => !u.key.includes('proposta')))
  for (let s = 0; s < 5; s++) {
    const seed = seedFor('fid', u.key, s);
    const real = drawLevel(u.spec, seed, s, u.gr).map((q) => k1(q.question)).join('|');
    const proto = drawLevelProto(u.spec, seed, s, u.gr, { tries: 1, valueKey: false, memory: 0 }, { draws: 0, attempts: 0 }).map((q) => k1(q.question)).join('|');
    if (real !== proto) throw new Error(`protótipo diverge do motor em ${u.key} semente ${seed}`);
    checked++;
  }
console.log('fidelidade ok:', checked, 'rodadas idênticas ao motor real');

const POLICIES: Record<string, { tries: number; valueKey: boolean; memory: number; distinctTied?: boolean }> = {
  P0: { tries: 1, valueKey: false, memory: 0 },
  // P0 com outras sementes: referência de ruído para a deriva
  N: { tries: 1, valueKey: false, memory: 0 },
  A: { tries: TRIES, valueKey: true, memory: 0 },
  A2: { tries: TRIES, valueKey: true, memory: 0, distinctTied: true },
  B1: { tries: TRIES, valueKey: true, memory: 1 },
  B3: { tries: TRIES, valueKey: true, memory: 3 },
  B3t: { tries: TRIES, valueKey: true, memory: 3, distinctTied: true },
};

const rows: Record<string, unknown>[] = [];
const t0 = Date.now();
for (const u of units.filter((u) => ONLY.some((o) => u.key.startsWith(o)))) {
  const row: Record<string, unknown> = { unit: u.key, stage: u.stage, part: u.part };
  const contentDist: Record<string, Map<string, number>> = {};
  for (const [name, p] of Object.entries(POLICIES)) {
    const stats: Stats = { draws: 0, attempts: 0 };
    const rep: number[] = [];
    const r12: number[] = [];
    const ov1: number[] = [];
    const ov3: number[] = [];
    let failures = 0;
    let ms = 0;
    const cd = new Map<string, number>();
    for (let s = 0; s < SEQS; s++) {
      const past: string[][] = [];
      for (let r = 0; r < 10; r++) {
        const history = new Map<string, number>();
        for (let back = 1; back <= p.memory && back <= past.length; back++)
          for (const sg of past[past.length - back]!) if (!history.has(sg)) history.set(sg, back);
        const seed = seedFor(name === 'N' ? 'noise' : 'proto', u.key, s, r);
        const t = performance.now();
        let qs: V2Question[];
        try {
          qs = drawLevelProto(u.spec, seed, r, u.gr, { ...p, history }, stats);
        } catch (e) {
          if (!failures) console.error(name, u.key, String(e).slice(0, 200));
          failures++;
          continue;
        }
        ms += performance.now() - t;
        const h1 = qs.map((q) => hash(k1(q.question)));
        const h2 = qs.map((q) => hash(k2(q.question)));
        const h3 = qs.map((q) => hash(k3(q.question)));
        rep.push((10 - distinct(h3)) / 10);
        r12.push((10 - distinct(h2)) / 10);
        if (past.length) {
          const prev = new Set(past.at(-1));
          ov1.push(h3.filter((h) => prev.has(h)).length / 10);
          const prev3 = new Set(past.slice(-3).flat());
          ov3.push(h3.filter((h) => prev3.has(h)).length / 10);
        }
        past.push(h3);
        for (const q of qs) {
          const c = `${q.family}|${content(q.question)}`;
          cd.set(c, (cd.get(c) ?? 0) + 1);
        }
        void h1;
      }
    }
    const n = SEQS * 10 - failures;
    contentDist[name] = cd;
    Object.assign(row, {
      [`${name}_in_round_rep_pct`]: pct(mean(rep)),
      [`${name}_r1r2_pct`]: pct(mean(r12)),
      [`${name}_overlap_prev_pct`]: pct(mean(ov1)),
      [`${name}_overlap_prev3_pct`]: pct(mean(ov3)),
      [`${name}_family_draws_per_round`]: Math.round((stats.draws / Math.max(1, n)) * 10) / 10,
      [`${name}_round_attempts_per_round`]: Math.round((stats.attempts / Math.max(1, n)) * 100) / 100,
      [`${name}_ms_per_round`]: Math.round((ms / Math.max(1, n)) * 100) / 100,
      [`${name}_failures`]: failures,
      [`${name}_memory_fallbacks`]: stats.fallbacks ?? 0,
    });
  }
  // deriva: distância de variação total entre as distribuições (família|conteúdo); N = só ruído de amostra
  const tvOf = (a: Map<string, number>, b: Map<string, number>) => {
    const ta = [...a.values()].reduce((x, y) => x + y, 0);
    const tb = [...b.values()].reduce((x, y) => x + y, 0);
    let tv = 0;
    for (const k of new Set([...a.keys(), ...b.keys()])) tv += Math.abs((a.get(k) ?? 0) / ta - (b.get(k) ?? 0) / tb);
    return pct(tv / 2);
  };
  row.content_drift_noise_tv_pct = tvOf(contentDist.P0!, contentDist.N!);
  row.content_drift_A_tv_pct = tvOf(contentDist.P0!, contentDist.A!);
  row.content_drift_B3_tv_pct = tvOf(contentDist.P0!, contentDist.B3!);
  rows.push(row);
  console.log(u.key, JSON.stringify(row).slice(0, 400), `${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
writeFileSync(OUT, csv(rows));
console.log('ok');
