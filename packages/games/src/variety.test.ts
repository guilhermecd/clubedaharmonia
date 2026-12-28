/**
 * "Variedade na rodada", in many rounds of every part and level of the trail (content 2.0), and
 * in the rounds of several parts: Treino livre and Revisão dos erros.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { keyboard } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { longestRun } from './keyboard/rounds';
import { seededRandom } from './random';
import {
  type KeyboardView,
  type TrailQuestion,
  STAGES,
  TRAIL,
  answerFits,
  drawEvidencedRound,
  drawMixedRound,
  drawReviewRound,
  drawTrailRound,
  gameOf,
  gradeAnswer,
  hasOptions,
  isYesNo,
  levelSpec,
  levelsOf,
  partPracticeLevels,
  noteAsked,
  questionType,
  fillBalanced,
  reviewTarget,
  rightAnswerKey,
  rightAnswerOf,
} from './index';
import { questionSignatures } from './v2/signature';

const here = dirname(fileURLToPath(import.meta.url));

const ROUNDS = 200;
const LEVELS = TRAIL.flatMap((stage) => stage.substages).flatMap((s) =>
  Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const),
);
const drawn = new Map<string, TrailQuestion[][]>();
function rounds(substage: string, level: number): TrailQuestion[][] {
  const key = `${substage}:${level}`;
  if (!drawn.has(key)) {
    drawn.set(
      key,
      Array.from({ length: ROUNDS }, (_, i) => drawTrailRound(substage, level, i * 7919 + 1, i % 4)),
    );
  }
  return drawn.get(key)!;
}

describe('every part and level of the trail', () => {
  it('T1 to T4 have every level built, and T5 on are "em breve"', () => {
    for (const [substage, level] of LEVELS) expect(levelSpec(substage, level), `${substage}:${level}`).toBeDefined();
    expect(TRAIL.slice(4).every((stage) => stage.substages.length === 0)).toBe(true);
  });

  it.each(LEVELS)('%s level %i: 10 questions, no answer 4 times in a row, no note 3 times', (substage, level) => {
    const fixedName = levelSpec(substage, level)!.fixedTargetName;
    for (const round of rounds(substage, level)) {
      expect(round).toHaveLength(10);
      expect(longestRun(round.map(rightAnswerKey))).toBeLessThanOrEqual(3);
      if (!fixedName) expect(longestRun(round.map(noteAsked))).toBeLessThanOrEqual(2);
    }
  });

  it.each(LEVELS)('%s level %i: every question has one right answer of the right shape', (substage, level) => {
    for (const q of rounds(substage, level).slice(0, 50).flat()) {
      const right =
        q.kind === 'find'
          ? { keys: q.multiSelect || q.prompt.type === 'allNotes' ? [...q.targets] : q.targets.slice(0, q.taps) }
          : rightAnswerOf(q);
      expect(answerFits(q, right)).toBe(true);
      expect(gradeAnswer(q, right).result).toBe('correct');
      if (hasOptions(q)) expect(new Set(q.options.map((o) => JSON.stringify(o))).size).toBe(q.options.length);
    }
  });

  it.each(LEVELS)('%s level %i: the games of its families are the games of its part', (substage, level) => {
    const part = TRAIL.flatMap((stage) => stage.substages).find((s) => s.id === substage)!;
    const games = new Set([part.game, ...(part.extraGames ?? [])]);
    for (const line of levelSpec(substage, level)!.recipe) {
      if (part.game !== 'mixed') expect(games.has(line.family.game), `${line.id} in ${substage}`).toBe(true);
    }
  });
});

describe('questions to hear', () => {
  it.each(LEVELS)('%s level %i: a question of a family by ear asks for the sound to be on', (substage, level) => {
    for (const q of drawEvidencedRound(substage, level, 11)) {
      if (q.modality !== 'auditory') continue;
      const heard = q.question.kind === 'listen' || q.question.kind === 'soundSequence';
      const melody = q.question.kind === 'sequence' && 'heard' in q.question;
      if (heard || melody) expect((q.question as { soundRequired?: boolean }).soundRequired, q.family).toBe(true);
    }
  });
});

describe('keyboards of T2', () => {
  const viewOf = (q: TrailQuestion): KeyboardView | undefined =>
    q.kind === 'find' || q.kind === 'keyChoice'
      ? q.keyboard
      : q.kind === 'name' && q.stimulus.type === 'key'
        ? q.stimulus.keyboard
        : undefined;
  const t2 = LEVELS.filter(([id]) => id.startsWith('T2.'));

  it.each(t2)('%s level %i: no group of black keys is cut at the edge of the keyboard', (substage, level) => {
    for (const q of rounds(substage, level).flat()) {
      const view = viewOf(q);
      if (!view) continue;
      const blacks = keyboard(view.first, view.whiteKeys)
        .filter((k) => k.color === 'black')
        .map((k) => k.midi);
      const groups: number[][] = [];
      for (const key of blacks) {
        if (groups.length > 0 && key - groups.at(-1)!.at(-1)! === 2) groups.at(-1)!.push(key);
        else groups.push([key]);
      }
      // a group of 2 is Dó♯ Ré♯; a group of 3 is Fá♯ Sol♯ Lá♯
      for (const group of groups) expect(group.length).toBe(group[0]! % 12 === 1 ? 2 : 3);
    }
  });
});

describe('rounds of several parts', () => {
  it('Treino livre keeps the rules of a round and shares it between the parts', () => {
    const parts = [
      { substage: 'T2.1', level: 1 },
      { substage: 'T2.2', level: 1 },
      { substage: 'T2.3', level: 2 },
    ];
    for (let seed = 1; seed <= 100; seed++) {
      const round = drawMixedRound(parts, seed);
      const questions = round.map((q) => q.question);
      expect(questions).toHaveLength(10);
      expect(questions.map((q) => q.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      expect(questions.filter(isYesNo).length).toBeLessThanOrEqual(2);
      expect(longestRun(questions.map(rightAnswerKey))).toBeLessThanOrEqual(3);
      for (const part of parts) {
        expect(round.filter((q) => q.substage === part.substage).length).toBeGreaterThanOrEqual(3);
      }
      // each question keeps what it is evidence of, as on the trail
      for (const q of round) expect(q.evidence?.objective).toMatch(/^T2-O\d\d$/);
    }
  });

  // 15 Treino livre rounds (twice, for the same seed) of each plan of every part built. One test per
  // stage, so a new stage adds its own time instead of pushing one test past its limit (the slow
  // generators are T2.7, T5.6, T6.4–T6.6 and T6.8); a part of 1 or 2 levels has a single plan (done
  // and on level 2 are the same levels), drawn once
  it.each(STAGES.filter((s) => s.substages.some((p) => p.assetsReady && levelsOf(p.id) > 0)).map((s) => s.id))(
    'Treino livre of one part, for every part of %s (every game): only that part, every level reached',
    (stageId) => {
      for (const stage of STAGES.filter((s) => s.id === stageId)) {
        for (const part of stage.substages.filter((s) => s.assetsReady && levelsOf(s.id) > 0)) {
          const levels = levelsOf(part.id);
          // done: every level, each with its share; on level 2 (or 1): only the levels reached
          const cases = [
            [levels, true, levels],
            [Math.min(2, levels), false, Math.min(2, levels)],
          ] as const;
          const plans = new Map<string, { plan: ReturnType<typeof partPracticeLevels>; expected: number }>();
          for (const [reached, done, expected] of cases) {
            const plan = partPracticeLevels(part.id, reached, done);
            expect(plan.map((p) => p.level)).toEqual(Array.from({ length: expected }, (_, i) => i + 1));
            plans.set(JSON.stringify(plan), { plan, expected });
          }
          for (const { plan, expected } of plans.values()) {
            // the levels that got one more question (when 10 does not divide), seed after seed
            const favoured = new Set<number>();
            for (let seed = 1; seed <= 15; seed++) {
              const round = drawMixedRound(plan, seed);
              expect(round).toHaveLength(10);
              expect(round.every((q) => q.substage === part.id && q.level <= expected)).toBe(true);
              // each level gets 10 / levels questions, one more for some of them when it does not divide
              for (let level = 1; level <= expected; level++) {
                const count = round.filter((q) => q.level === level).length;
                expect(count).toBeGreaterThanOrEqual(Math.floor(10 / expected));
                expect(count).toBeLessThanOrEqual(Math.ceil(10 / expected));
                if (count > Math.floor(10 / expected)) favoured.add(level);
              }
              expect(round.map((q) => q.question.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
              expect(drawMixedRound(plan, seed)).toEqual(round);
            }
            // the extra question is not always the same level's (T6.3, T6.4, T6.8: 4 · 3 · 3 turning)
            if (10 % expected !== 0) expect(favoured.size, part.id).toBe(expected);
          }
        }
      }
    },
  );

  it('Treino livre of one game brings only that game, the same for the same seed', () => {
    const parts = [
      { substage: 'T4.2', level: 2 },
      { substage: 'T4.3', level: 1 },
    ];
    for (let seed = 1; seed <= 50; seed++) {
      const round = drawMixedRound(parts, seed, 'spot');
      expect(round).toHaveLength(10);
      expect(round.every((q) => gameOf(q.question) === 'spot')).toBe(true);
      expect(drawMixedRound(parts, seed, 'spot')).toEqual(round);
    }
  });

  it('the Revisão keeps the subject of each error and mixes the types', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const items = [
        ...drawTrailRound('T2.3', 3, seed).slice(0, 5),
        ...drawTrailRound('T3.5', 2, seed).slice(0, 5),
      ].map((question, i) => ({
        substage: i < 5 ? 'T2.3' : 'T3.5',
        target: reviewTarget(question, 1),
        question,
      }));
      const round = drawReviewRound(items, seed);
      expect(round.map((q) => reviewTarget(q.question, q.level))).toEqual(items.map((i) => i.target));
      expect(round.map((q) => q.question.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      expect(longestRun(round.map((q) => questionType(q.question)))).toBeLessThanOrEqual(3);
      expect(round.filter((q) => isYesNo(q.question)).length).toBeLessThanOrEqual(2);
    }
  });
});

describe('places of the right answer from round to round', () => {
  it('a question alone in its family goes through every place, in an order no one can foresee', () => {
    const k = 4;
    const places = Array.from({ length: 40 }, (_, round) => fillBalanced(seededRandom(round), 1, k, [], round)[0]!);
    // every turn of 4 rounds uses each place once (exact balance over the rounds)
    for (let turn = 0; turn < 10; turn++) {
      expect(new Set(places.slice(turn * k, turn * k + k)).size, `turn ${turn}`).toBe(k);
    }
    // never the plain sequence 0, 1, 2, 3 in every turn
    const sequential = places.filter((p, round) => p === round % k).length;
    expect(sequential).toBeLessThan(places.length);
    const plainTurns = Array.from({ length: 10 }, (_, t) => places.slice(t * k, t * k + k).join()).filter(
      (t) => t === '0,1,2,3',
    ).length;
    expect(plainTurns).toBeLessThan(4);
  });
});

/**
 * Fase 11.1: a question does not come twice in a round when its family has another to give.
 * Counted by the arranged signature (the same question, even with its cards or options in another
 * order); a family's questions are the ones drawn in all the rounds sampled.
 */
describe('the same question twice in a round (Fase 11.1)', () => {
  const SAMPLE = 100;
  /** Questions repeated though the family had others, over the questions of the level (%). */
  function avoidableRepetition(substage: string, level: number): number {
    const sampled = Array.from({ length: SAMPLE }, (_, i) =>
      drawEvidencedRound(substage, level, i * 104729 + 7, i % 4),
    );
    const bank = new Map<string, Set<string>>();
    for (const round of sampled)
      for (const q of round) {
        const own = bank.get(q.family) ?? new Set<string>();
        own.add(questionSignatures(q.question).arranged);
        bank.set(q.family, own);
      }
    let avoidable = 0;
    for (const round of sampled) {
      const byFamily = new Map<string, string[]>();
      for (const q of round)
        byFamily.set(q.family, [...(byFamily.get(q.family) ?? []), questionSignatures(q.question).arranged]);
      for (const [family, signatures] of byFamily) {
        const repeated = signatures.length - new Set(signatures).size;
        // only what the family could have avoided: it has as many questions as it gives in a round
        if (bank.get(family)!.size >= signatures.length) avoidable += repeated;
      }
    }
    return (100 * avoidable) / (SAMPLE * 10);
  }

  /**
   * Levels where a rule of the sheet narrows a family inside the round, so the bank of the
   * family overstates what it can give: SG in T3.3 asks its two ways in turn (2 and 1 a round),
   * and the way of the clef line has few questions. Provisional (approved 28/12/2026); the Frente C
   * kept the recipe of T3.3 N1 as fluency (T3-FC1), so the exception stays until the validation. The limit of 1% is a technical guard of the engine, not a validated
   * pedagogical criterion (docs/auditorias/repetitividade/COMPARATIVO-FASE-11-1.md, 3.2).
   */
  const NARROWED: Readonly<Record<string, number>> = { 'T3.3 N1': 3 };

  it('every level: at most 1 question in 100 repeats one the family could have avoided', () => {
    const over = LEVELS.map(([s, l]) => [`${s} N${l}`, avoidableRepetition(s, l)] as const).filter(
      ([unit, rate]) => rate > (NARROWED[unit] ?? 1),
    );
    expect(over).toEqual([]);
  });

  it('the same level, seed and round always give the same questions, with the candidates drawn', () => {
    for (const [substage, level] of LEVELS) {
      const seed = 31 * level + substage.length;
      expect(drawEvidencedRound(substage, level, seed, 2), `${substage}:${level}`).toEqual(
        drawEvidencedRound(substage, level, seed, 2),
      );
    }
  });

  it('the families keep the state of the round only in the DrawState (a draw not kept leaves no trace)', () => {
    const sources = readdirSync(here, { recursive: true, encoding: 'utf8' }).filter(
      (file) => file.endsWith('.ts') && !file.endsWith('.test.ts'),
    );
    const outside = sources.filter((file) =>
      /WeakMap<\s*DrawState|Map<\s*DrawState/.test(readFileSync(join(here, file), 'utf8')),
    );
    expect(outside).toEqual([]);
  });
});

/**
 * Fase 11.3 (Frente C): the recipes changed because a family asked for more questions than it has
 * (REGISTRO-DE-DECISOES.md of T6, T8 and T9: T6-FC1, T8-FC1, T8-FC2, T9-FC1, T9-FC2). In them no
 * question may come twice in a round any more, not even rearranged or with other distractors.
 */
describe('the recipes changed so that no question repeats in the round (Fase 11.3)', () => {
  const CHANGED: readonly (readonly [string, number, Readonly<Record<string, number>>])[] = [
    ['T6.2', 1, { A1: 4, A2: 5, A3: 1 }],
    ['T8.1', 1, { EM01: 4, EM02: 2, EM03: 4 }],
    ['T8.1', 2, { EM04: 1, EM05: 4, EM06: 5 }],
    ['T9.2', 2, { AC09: 2, AC10: 2, AC11: 1, AC12: 1, AC13: 1, AC14: 1, AC15: 2 }],
    ['T9.3', 2, { AC16: 2, AC17: 2, AC18: 1, AC19: 1, AC20: 1, AC21: 1, AC22: 2 }],
  ];

  it.each(CHANGED)(
    '%s N%i: the quotas of the sheet and 1,000 rounds without a repeated question',
    (part, level, quotas) => {
      for (let i = 0; i < 1000; i++) {
        const round = drawEvidencedRound(part, level, i * 7919 + 3, i % 5);
        const count: Record<string, number> = {};
        for (const q of round) count[q.family] = (count[q.family] ?? 0) + 1;
        expect(count, `${part} N${level} seed ${i}`).toEqual(quotas);
        const musical = round.map((q) => questionSignatures(q.question).musical);
        expect(new Set(musical).size, `${part} N${level} seed ${i}`).toBe(10);
      }
    },
  );
});

/** Fase 11.2: the questions of the student's last rounds at the level, avoided when the level has others. */
describe('memory of the last rounds (Fase 11.2)', () => {
  const musical = (round: readonly TrailQuestion[]) => round.map((q) => questionSignatures(q).musical);
  /**
   * Share of the questions of a round already in the round before it (%), over `seqs` sequences
   * of 5 rounds, each drawn with the 3 before it in memory or with none.
   */
  function overlapWithLast(substage: string, level: number, memory: boolean, seqs = 8): number {
    let repeated = 0;
    let asked = 0;
    for (let s = 0; s < seqs; s++) {
      const played: TrailQuestion[][] = [];
      for (let r = 0; r < 5; r++) {
        const recent = played.slice(-3).reverse();
        const round = drawEvidencedRound(substage, level, s * 7919 + r * 104729 + 3, r, 0, memory ? recent : []).map(
          (q) => q.question,
        );
        if (r >= 1) {
          const last = new Set(musical(recent[0]!));
          repeated += musical(round).filter((m) => last.has(m)).length;
          asked += round.length;
        }
        played.push(round);
      }
    }
    return (100 * repeated) / asked;
  }

  it('the same level, seed, round and history always give the same round', () => {
    const history = [drawTrailRound('T8.4', 1, 11), drawTrailRound('T8.4', 1, 12)];
    expect(drawEvidencedRound('T8.4', 1, 99, 2, 0, history)).toEqual(drawEvidencedRound('T8.4', 1, 99, 2, 0, history));
  });

  it('a history with nothing of the level changes nothing', () => {
    const history = [drawTrailRound('T1.2', 1, 5)];
    expect(drawEvidencedRound('T8.4', 1, 99, 2, 0, history)).toEqual(drawEvidencedRound('T8.4', 1, 99, 2));
  });

  it('every level: with all its questions in memory, the round is still drawn and keeps the rules', () => {
    for (const [substage, level] of LEVELS) {
      const everything = Array.from({ length: 30 }, (_, i) => drawTrailRound(substage, level, i * 31 + 1, i % 4));
      const round = drawEvidencedRound(substage, level, 7, 1, 0, [everything.flat()]).map((q) => q.question);
      expect(round, `${substage}:${level}`).toHaveLength(10);
      expect(longestRun(round.map(rightAnswerKey))).toBeLessThanOrEqual(3);
    }
  });

  it('every level: on average, the memory never brings back more of the last round than the draw without it', () => {
    // the 3 rounds before are another matter: in a small bank, rounds that avoid each other cover
    // more of it together, and the next one meets that union more (the audit measures it by level)
    const worse = LEVELS.map(
      ([s, l]) => [`${s} N${l}`, overlapWithLast(s, l, true), overlapWithLast(s, l, false)] as const,
    ).filter(([, withMemory, without]) => withMemory > without + 1);
    expect(worse).toEqual([]);
  });
});
