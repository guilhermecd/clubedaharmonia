/**
 * T5 · Figuras e pausas, version 2.0: the code against the sheet (`CONFIGURACAO.yaml`), and every
 * question of many drawn rounds against the rules of music and of the sheet (T5-P01 to T5-P06).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  FIGURES,
  FIGURE_UNITS,
  type Figure,
  QUARTER_BEAT,
  figureOfUnits,
  figureRatio,
  groupUnits,
  rhythmSignature,
  stemDirection,
  stemSide,
  staffPosition,
  stemOf,
  totalUnits,
} from '@clube/theory';
import { describe, expect, it } from 'vitest';
import {
  AUTHORIZED_STAGES,
  availableStages,
  trailFor,
  type TrailQuestion,
  T5_OBJECTIVE_COMPETENCIES,
  type V2Question,
  drawEvidencedRound,
  drawLevel,
  findSubstage,
  levelSpec,
  longestRun,
  minimumRounds,
  rightAnswerKey,
} from '../index';
import type { ListenQuestion, Sound } from '../listen/questions';
import { type RhythmQuestion, cardsLine, fillSolutions, gradeFill } from './questions';
import { BEAT_SECONDS, COUNT_IN_BEATS, NOTE_GAP, isClick, rhythmSound } from './sounds';
import { O12_FILL, O13_FILL, O14_FILL, fillRequests } from './t5-fill';
import { oneWrongStem } from './t5-figures';
import { O15_BANK, O16_BANK, O16_DISTRACTORS, O17_BANK, lineSignature } from './t5-listen';
import { O08_BOARDS, O09_BOARDS } from './t5-proportions';
import { VARIANT_NAMES } from '../v2';
import { linesOfStage, playedCounts, playedLines } from '../v2/played-recipes';
import { T5 } from '../trail/t5';

/* eslint-disable @typescript-eslint/no-explicit-any -- the YAML is read as it is */
const sheet = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../../../../docs/trilha/T5-figuras-e-pausas/CONFIGURACAO.yaml', import.meta.url)),
    'utf8',
  ),
) as any;

const PARTS = T5.substages.map((s) => s.id);
const LEVELS = T5.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));
/** Rounds of each level drawn below: every family many times, every round of balance. */
const ROUNDS = 400;

const drawn = new Map<string, V2Question[][]>();
function rounds(part: string, level: number): V2Question[][] {
  const key = `${part}:${level}`;
  if (!drawn.has(key)) {
    drawn.set(
      key,
      Array.from({ length: ROUNDS }, (_, i) => drawEvidencedRound(part, level, i * 104729 + 7, i % 6, i % 3)),
    );
  }
  return drawn.get(key)!;
}
const allQuestions = () => LEVELS.flatMap(([p, l]) => rounds(p, l).flat());

describe('T5 follows its sheet', () => {
  it('8 parts with their games, levels and closing review', () => {
    expect(PARTS).toEqual(sheet.substages.map((s: any) => s.id));
    for (const part of sheet.substages) {
      const ours = T5.substages.find((s) => s.id === part.id)!;
      expect(ours.game, part.id).toBe(part.game);
      expect(ours.extraGames ?? [], part.id).toEqual(part.extraGames);
      expect(ours.finalRoundsToPass, part.id).toBe(part.finalRoundsToPass);
      expect(ours.levels, part.id).toBe(sheet.levels.filter((l: any) => l.part === part.id).length);
    }
    expect(LEVELS).toHaveLength(19);
  });

  it('each level has the objective, competencies and recipe of the sheet', () => {
    for (const level of sheet.levels) {
      const spec = levelSpec(level.part, level.level)!;
      expect(spec.objective, level.objective).toBe(level.objective);
      if (level.objective === 'T5-O18' || level.objective === 'T5-O19') continue;
      expect(T5_OBJECTIVE_COMPETENCIES[level.objective], level.objective).toEqual(level.competencies);
      expect(playedCounts(level.part, level.level), level.objective).toEqual(level.recipe);
    }
  });

  it('34 families in all, 6 mechanics', () => {
    const lines = linesOfStage('T5');
    expect(new Set(lines.map((l) => l.id)).size).toBe(34);
    const games = new Set(lines.map((l) => l.family.game));
    expect([...games].sort()).toEqual(['fill', 'lightning', 'listen', 'pairs', 'sequence', 'spot']);
  });

  it('the reviews take the sources of the sheet, and O19 its variants in order', () => {
    const review = sheet.details.review;
    const sources = (level: number, variant = 0) =>
      playedLines('T5.8', level, variant).map((l) => `${l.origin!.slice(3)}/${l.id}`);
    expect(sources(1)).toEqual(review.O18.sources);
    VARIANT_NAMES.forEach((v, i) => expect(sources(2, i), v).toEqual(review.O19.variants[v].sources));
    expect(sheet.rules.finalReviewOrderD11).toEqual(['A', 'B', 'C']);
    expect(sheet.rules.pilot.finalReviewOrder).toEqual(['A', 'B']);
    // the good rounds choose the variant: the pending one comes again after a round under 8
    VARIANT_NAMES.forEach((v, good) => {
      for (const seed of [1, 2, 3]) {
        const round = drawEvidencedRound('T5.8', 2, seed, seed, good);
        expect(round.map((q) => `${q.origin!.slice(3)}/${q.family}`).sort(), v).toEqual(sources(2, good).sort());
      }
    });
  });

  it('D11 takes at least 28 rounds and the hybrid pilot 20', () => {
    const total = (model: 'd11' | 'pilot') => T5.substages.reduce((sum, s) => sum + minimumRounds(s, model), 0);
    expect(total('d11')).toBe(sheet.rules.d11TotalRounds);
    expect(total('pilot')).toBe(sheet.rules.pilot.totalRounds);
    for (const level of sheet.levels) {
      const part = T5.substages.find((s) => s.id === level.part)!;
      if (level.level === part.levels)
        expect(minimumRounds(part) - (part.levels - 1), level.objective).toBe(level.roundsD11);
    }
  });

  it('built and open where every built stage is (homologação), closed in production (not authorized)', () => {
    expect(findSubstage('T5.1')?.stage.id).toBe('T5');
    expect(T5.substages.every((s) => s.assetsReady)).toBe(true);
    expect(availableStages('implemented')).toContain('T5');
    expect(trailFor(availableStages('implemented')).find((s) => s.id === 'T5')).toBe(T5);
    // production: "em breve", with no part to release, assign, play or report
    expect(AUTHORIZED_STAGES).not.toContain('T5');
    expect(availableStages('authorized')).not.toContain('T5');
    expect(trailFor(availableStages('authorized')).find((s) => s.id === 'T5')?.substages).toEqual([]);
    expect(findSubstage('T5.1', trailFor(availableStages('authorized')))).toBeUndefined();
    // the pedagogical state does not change with it
    expect(sheet.active).toBe(false);
    expect(sheet.rules.pilot.deployed).toBe(false);
  });

  it('the catalogues of Complete os tempos have 27, 44 and 223 ordered solutions', () => {
    const count = (level: typeof O12_FILL) => fillRequests(level).reduce((n, r) => n + fillSolutions(r).length, 0);
    expect([O12_FILL, O13_FILL, O14_FILL].map(count)).toEqual([27, 44, 223]);
    expect(O12_FILL.requests).toEqual(sheet.details.fill.O12.requests);
    expect(O13_FILL.requests).toEqual(sheet.details.fill.O13.requests);
    expect(O14_FILL.requests).toEqual(sheet.details.fill.O14.requests);
    for (const [ours, theirs] of [
      [O12_FILL, sheet.details.fill.O12],
      [O13_FILL, sheet.details.fill.O13],
      [O14_FILL, sheet.details.fill.O14],
    ] as const) {
      expect(ours.figures.map((f) => FIGURE_UNITS[f])).toEqual(theirs.units);
      expect(ours.rests).toBe(theirs.rests);
      expect(ours.beats).toEqual(theirs.sumBeats);
    }
  });

  it('the banks of T5.7 and the boards of Pares are those of the sheet', () => {
    const code = { half: 'M', quarter: 'S', eighthPair: 'B', quarterRest: 'R' } as const;
    const lines = (bank: readonly (readonly (keyof typeof code)[])[]) =>
      bank.map((l) => l.map((c) => code[c]).join(''));
    const written = (bank: string[][]) => bank.map((l) => l.join(''));
    expect(lines(O15_BANK)).toEqual(written(sheet.details.O15.bank));
    expect(lines(O16_BANK)).toEqual(written(sheet.details.O16.bank));
    expect(lines(O16_DISTRACTORS)).toEqual(written(sheet.details.O16.distractorBank));
    expect(lines(O17_BANK)).toEqual(written(sheet.details.O17.bank));
    expect([O15_BANK, O16_BANK, O17_BANK].map((b) => b.length)).toEqual([5, 24, 20]);
    // every line lasts 4 beats, and no two of a bank sound the same
    for (const bank of [O15_BANK, O16_DISTRACTORS, O17_BANK]) {
      for (const line of bank) expect(totalUnits(cardsLine(line))).toBe(4 * QUARTER_BEAT);
      expect(new Set(bank.map(lineSignature)).size).toBe(bank.length);
    }
    expect(O08_BOARDS).toEqual(sheet.details.O08.pairBoards);
    expect(O09_BOARDS).toEqual(sheet.details.O09.pairBoards);
  });
});

describe('every round of T5 keeps the rules of the round', () => {
  it.each(LEVELS)('%s level %i', (part, level) => {
    const spec = levelSpec(part, level)!;
    for (const [i, round] of rounds(part, level).entries()) {
      expect(round).toHaveLength(10);
      const recipe = spec.variants?.[Math.min(i % 3, spec.variants.length - 1)] ?? spec.recipe;
      const wanted = recipe.reduce<Record<string, number>>((m, l) => ({ ...m, [l.id]: (m[l.id] ?? 0) + l.count }), {});
      const got = round.reduce<Record<string, number>>((m, q) => ({ ...m, [q.family]: (m[q.family] ?? 0) + 1 }), {});
      expect(got).toEqual(wanted);
      expect(longestRun(round.map((q) => `${q.origin ?? ''}${q.family}`))).toBeLessThanOrEqual(3);
      expect(longestRun(round.map((q) => rightAnswerKey(q.question)))).toBeLessThanOrEqual(3);
      // no question of yes or no in T5 (maxYesNo 0)
      expect(round.every((q) => !('yesNo' in q.question))).toBe(true);
      if (part === 'T5.8') {
        expect(round.filter((q) => q.modality === 'auditory').length).toBeLessThanOrEqual(
          sheet.details.review.auditItems,
        );
        const games = new Set(round.map((q) => q.game));
        expect(games.size).toBeGreaterThanOrEqual(sheet.details.review.minGames);
        for (const game of games)
          expect(round.filter((q) => q.game === game && game !== 'lightning').length).toBeLessThanOrEqual(3);
      }
    }
  });

  it('no figure comes 3 times in a row', () => {
    for (const [part, level] of LEVELS) {
      for (const round of rounds(part, level)) {
        const asked = round.map((q) => figureOf(q.question));
        let run = 1;
        for (let i = 1; i < asked.length; i++) {
          run = asked[i] !== undefined && asked[i] === asked[i - 1] ? run + 1 : 1;
          expect(run, `${part} ${level}`).toBeLessThanOrEqual(2);
        }
      }
    }
  });

  it('pieces of Pares and Complete os tempos never repeat in a round', () => {
    for (const [part, level] of LEVELS) {
      for (const round of rounds(part, level)) {
        const keys = round.flatMap(({ question: q }) =>
          q.kind === 'rhythmPairs'
            ? [
                `pairs:${q.cards
                  .map((c, i) => `${JSON.stringify(c)}=${JSON.stringify(q.partners[q.matches[i]!])}`)
                  .sort()
                  .join()}`,
              ]
            : q.kind === 'fill'
              ? [`fill:${q.units}:${q.pieces}`]
              : q.kind === 'rhythmSequence'
                ? [`rs:${q.answer.join()}`]
                : [],
        );
        expect(new Set(keys).size, `${part} ${level}`).toBe(keys.length);
      }
    }
  });

  it('the right answers spread over the places: a difference of at most 1 in each group of options', () => {
    // the sheet's rule (`positionBalance`): in a round, the questions with the same number of
    // options share the places, each place floor or ceil of their share. FG's names keep their
    // order, so its answer is 3rd or 4th: the other families of its group make up for it.
    for (const [part, level] of LEVELS) {
      for (const round of rounds(part, level)) {
        const groups = new Map<number, number[]>();
        for (const { question: q, family } of round) {
          if (!('correctIndex' in q) || !('options' in q)) continue;
          if (family === 'FG') expect(q.correctIndex).toBeGreaterThanOrEqual(2);
          const k = q.options.length;
          groups.set(k, [...(groups.get(k) ?? []), q.correctIndex]);
        }
        for (const [k, places] of groups) {
          const counts = Array.from({ length: k }, (_, p) => places.filter((x) => x === p).length);
          const spread = Math.max(...counts) - Math.min(...counts);
          expect(spread, `${part} ${level} ${k} options: ${counts.join()}`).toBeLessThanOrEqual(1);
        }
      }
    }
  });
});

describe('EQ asks the ratios of the sheet (T5-P03)', () => {
  it('O08: one question of each ratio, 2, 4 and 8, in every round, whatever the round number', () => {
    const spec = levelSpec('T5.4', 1)!;
    for (let i = 0; i < 300; i++) {
      const ratios = drawLevel(spec, i * 7919 + 3, i % 12)
        .filter((q) => q.family === 'EQ')
        .map((q) => {
          const question = q.question as RhythmQuestion;
          const right = question.options[question.correctIndex]!;
          return right.kind === 'count' ? right.value : undefined;
        });
      expect(
        ratios.sort((a, b) => a! - b!),
        `round ${i % 12}`,
      ).toEqual([2, 4, 8]);
    }
  });
});

describe('FG gives no answer away by its place', () => {
  it('colcheia and semicolcheia are always both offered, each as often, and the long figure left out varies', () => {
    const outs = new Map<string, number>();
    for (const [part, level] of LEVELS) {
      for (const round of rounds(part, level)) {
        const fg = round.filter((q) => q.family === 'FG').map((q) => q.question);
        const places = fg.map((q) => ('correctIndex' in q ? q.correctIndex : -1));
        // in a round, the 3rd and the 4th place differ by at most one
        expect(
          Math.abs(places.filter((p) => p === 2).length - places.filter((p) => p === 3).length),
        ).toBeLessThanOrEqual(1);
        for (const q of fg) {
          if (q.kind !== 'rhythm') throw new Error('FG is a Relâmpago');
          const figures = q.options.map((o) => (o.kind === 'name' ? o.figure : ''));
          // never "the only one with flags": telling 1 flag from 2 is always the task
          expect(figures).toEqual(expect.arrayContaining(['eighth', 'sixteenth']));
          const out = ['whole', 'half', 'quarter'].find((f) => !figures.includes(f as never))!;
          outs.set(out, (outs.get(out) ?? 0) + 1);
        }
      }
    }
    const counts = [...outs.values()];
    expect(outs.size).toBe(3);
    expect(Math.max(...counts) / Math.min(...counts)).toBeLessThan(1.5);
  });
});

describe('every question of T5 is right in music', () => {
  it('names, symbols, values and comparisons', () => {
    for (const { question: q, family } of allQuestions()) {
      if (q.kind !== 'rhythm') continue;
      const right = q.options[q.correctIndex]!;
      const p = q.prompt;
      const keys = q.options.map((o) => JSON.stringify(o));
      expect(new Set(keys).size, family).toBe(keys.length);
      // options of durations keep their order, from the longest (or the smallest number)
      // (values of figures follow the figures; totals and counts are numbers, smallest first)
      const order = q.options.map((o) =>
        o.kind === 'name' || o.kind === 'symbol'
          ? FIGURES.indexOf(o.figure)
          : o.kind === 'units'
            ? p.type === 'sum'
              ? o.value
              : -o.value
            : o.kind === 'count'
              ? o.value
              : 0,
      );
      if (p.type !== 'compareGroups') expect(order, family).toEqual([...order].sort((a, b) => a - b));
      switch (p.type) {
        case 'name':
          expect(right).toEqual({ kind: 'name', figure: p.shown.figure, rest: p.shown.rest });
          break;
        case 'symbol':
          expect(right).toEqual({ kind: 'symbol', figure: p.figure, rest: p.rest });
          break;
        case 'trait':
          expect(right.kind === 'symbol' && traitOf(right.figure)).toBe(p.trait);
          expect(q.options.filter((o) => o.kind === 'symbol' && traitOf(o.figure) === p.trait)).toHaveLength(1);
          break;
        case 'stemDirection': {
          const way = stemDirection(p.note, p.clefSign);
          expect(right).toEqual({ kind: 'word', value: way === 'either' ? 'both' : way });
          expect(staffPosition(p.note, p.clefSign).region).toBe('inside');
          expect(p.figure).not.toBe('whole');
          break;
        }
        case 'stemSide': {
          expect(right).toEqual({ kind: 'word', value: stemSide(p.direction) });
          expect(['either', p.direction]).toContain(stemDirection(p.note, p.clefSign));
          break;
        }
        case 'value':
          expect(right).toEqual({ kind: 'units', value: FIGURE_UNITS[p.shown.figure] });
          break;
        case 'valueSymbol':
          expect(right.kind === 'symbol' && FIGURE_UNITS[right.figure]).toBe(p.units);
          break;
        case 'compare': {
          const [a, b] = q.options.map((o) => (o.kind === 'symbol' ? FIGURE_UNITS[o.figure] : 0));
          expect(a!).toBeGreaterThan(b!);
          expect(q.correctIndex).toBe(p.which === 'longer' ? 0 : 1);
          expect(q.options.every((o) => o.kind === 'symbol' && o.rest === p.rest)).toBe(true);
          break;
        }
        case 'ratio':
          expect(right).toEqual({ kind: 'count', value: figureRatio(p.big, p.small) });
          break;
        case 'doubleHalf': {
          const units = right.kind === 'symbol' ? FIGURE_UNITS[right.figure] : 0;
          expect(units).toBe(p.relation === 'double' ? 2 * FIGURE_UNITS[p.figure] : FIGURE_UNITS[p.figure] / 2);
          break;
        }
        case 'compareGroups': {
          const a = groupUnits(p.first);
          const b = groupUnits(p.second);
          expect(right).toEqual({ kind: 'word', value: a > b ? 'first' : a === b ? 'same' : 'second' });
          expect(p.first.figure).not.toBe(p.second.figure);
          // never "more symbols, so it lasts more"
          if (a !== b) {
            const [longer, shorter] = a > b ? [p.first, p.second] : [p.second, p.first];
            expect(longer.count).toBeLessThanOrEqual(shorter.count);
          }
          expect(Math.max(p.first.count, p.second.count)).toBeLessThanOrEqual(4);
          break;
        }
        case 'sum':
          expect(right).toEqual({ kind: 'units', value: totalUnits(p.line) });
          expect(totalUnits(p.line) % QUARTER_BEAT).toBe(0);
          expect(p.line.length).toBeGreaterThanOrEqual(3);
          expect(p.line.length).toBeLessThanOrEqual(5);
          expect(q.options.every((o) => o.kind === 'units' && o.value > 0 && o.value % QUARTER_BEAT === 0)).toBe(true);
          break;
        case 'gap': {
          const filled = right.kind === 'symbol' ? FIGURE_UNITS[right.figure] : 0;
          expect(totalUnits(p.line) + filled).toBe(p.units);
          expect(q.options.every((o) => o.kind === 'symbol' && o.rest === p.rest)).toBe(true);
          expect(p.line.length + 1).toBeGreaterThanOrEqual(3);
          expect(p.gapAt).toBeLessThanOrEqual(p.line.length);
          // only one option fills the gap
          expect(
            q.options.filter((o) => o.kind === 'symbol' && totalUnits(p.line) + FIGURE_UNITS[o.figure] === p.units),
          ).toHaveLength(1);
          break;
        }
      }
    }
  });

  it('Ache o erro: four different cards, exactly one wrong', () => {
    for (const { question: q, family } of allQuestions()) {
      if (q.kind !== 'rhythmSpot') continue;
      expect(q.options, family).toHaveLength(4);
      const first = q.options[0]!;
      if (first.type === 'stem') {
        expect(oneWrongStem(q), family).toBe(true);
        const wrong = q.options[q.correctIndex]!;
        expect(wrong.type === 'stem' && staffPosition(wrong.note, q.clefSign ?? 'treble').step).not.toBe(4);
        continue;
      }
      const figures = q.options.map((c) => (c.type === 'stem' ? '' : c.figure));
      expect(new Set(figures).size).toBe(4);
      const wrong = q.options.map((c, i) =>
        c.type === 'named' ? c.name !== c.figure : c.type === 'valued' ? c.units !== FIGURE_UNITS[c.figure] : i < 0,
      );
      expect(wrong.filter(Boolean)).toHaveLength(1);
      expect(wrong[q.correctIndex]).toBe(true);
      // the wrong label is the fifth one, absent, and a neighbour of the card's own
      const card = q.options[q.correctIndex]!;
      const label = card.type === 'named' ? card.name : card.type === 'valued' ? figureOfUnits(card.units)! : undefined;
      expect(figures).not.toContain(label);
      if (card.type !== 'stem') expect(Math.abs(FIGURES.indexOf(label!) - FIGURES.indexOf(card.figure))).toBe(1);
    }
  });

  it('HE: errors of way and of side, up and down, on both clefs; the 3rd line always there and always right', () => {
    const seen = new Set<string>();
    for (const { question: q } of allQuestions()) {
      if (q.kind !== 'rhythmSpot' || q.options[0]?.type !== 'stem') continue;
      const clef = q.clefSign ?? 'treble';
      const cards = q.options.flatMap((c) => (c.type === 'stem' ? [c] : []));
      // a note on the 3rd line in every question, never the wrong one
      expect(cards.some((c, i) => i !== q.correctIndex && staffPosition(c.note, clef).step === 4)).toBe(true);
      const wrong = cards[q.correctIndex]!;
      const right = stemOf(wrong.note, clef);
      const kind = wrong.stem.direction !== right.direction ? 'way' : 'side';
      // a wrong side only on a mínima or semínima (no flag to show on a stem put by hand)
      if (kind === 'side') expect(['half', 'quarter']).toContain(wrong.figure);
      seen.add(`${kind}:${wrong.stem.direction}`).add(`clef:${clef}`);
      for (const c of cards) seen.add(`shown:${c.stem.direction}:${c.stem.side}`);
    }
    for (const key of ['way:up', 'way:down', 'side:up', 'side:down', 'clef:treble', 'clef:bass']) {
      expect(seen, key).toContain(key);
    }
    for (const key of ['up:right', 'down:left', 'up:left', 'down:right']) expect(seen, key).toContain(`shown:${key}`);
  });

  it('FILL: every possible answer to every request graded as T5-P04 says, every valid one accepted', () => {
    const levels = [O12_FILL, O13_FILL, O14_FILL];
    let seenPartialExactSum = 0;
    for (const request of levels.flatMap(fillRequests)) {
      const q = { ...request, kind: 'fill' as const, index: 0 };
      const solutions = new Set(fillSolutions(q).map((s) => s.join()));
      // every sequence of the asked number of pieces from the bank (each piece usable many times)
      let all: number[][] = [[]];
      for (let i = 0; i < q.pieces; i++) all = all.flatMap((seq) => q.bank.map((_, piece) => [...seq, piece]));
      for (const order of all) {
        const pieces = order.map((i) => q.bank[i]!);
        const units = pieces.reduce((sum, p) => sum + FIGURE_UNITS[p.figure], 0);
        const rests = pieces.filter((p) => p.rest).length;
        const off = Math.abs(units - q.units);
        // the sheet: ✓ sum and composition exact; ~ up to 1 beat off, or the sum exact with the
        // composition wrong; ✗ more than 1 beat off, even with the composition right
        const expected = off === 0 && rests === q.rests ? 'correct' : off <= QUARTER_BEAT ? 'partial' : 'wrong';
        expect(gradeFill(q, order), `${q.units}/${q.pieces}: ${order.join()}`).toBe(expected);
        // all the valid ones, in any order, are the solutions offered as an example
        expect(solutions.has(order.join())).toBe(expected === 'correct');
        if (off === 0 && rests !== q.rests) seenPartialExactSum += 1;
      }
    }
    // the case of the sheet (the sum right, the rest missing or one too many) does happen
    expect(seenPartialExactSum).toBeGreaterThan(0);
    // the examples of the sheet: 4 beats with 3 pieces accepts mínima + 2 semínimas in any order;
    // 3 beats with 4 pieces and one rest: semínima + 2 colcheias + pausa de semínima in any order
    const sheet = (level: typeof O12_FILL, beats: number, pieces: number) => {
      const r = fillRequests(level).find((x) => x.units === beats * QUARTER_BEAT && x.pieces === pieces);
      return r && { ...r, kind: 'fill' as const, index: 0 };
    };
    const four = sheet(O12_FILL, 4, 3)!;
    const figure = (name: string) => four.bank.findIndex((p) => p.figure === name && !p.rest);
    const [half, quarter] = [figure('half'), figure('quarter')];
    for (const order of [
      [half, quarter, quarter],
      [quarter, half, quarter],
      [quarter, quarter, half],
    ]) {
      expect(gradeFill(four, order)).toBe('correct');
    }
    const three = sheet(O14_FILL, 3, 4);
    expect(three).toBeDefined();
    const at = (figure: string, rest = false) => three!.bank.findIndex((p) => p.figure === figure && p.rest === rest);
    const right = [at('quarter'), at('eighth'), at('eighth'), at('quarter', true)];
    expect(gradeFill(three!, right)).toBe('correct');
    expect(gradeFill(three!, [...right].reverse())).toBe('correct');
    // the sum right without the rest: ~; 5 beats asked 3: ✗
    expect(gradeFill(three!, [at('quarter'), at('eighth'), at('eighth'), at('quarter')])).toBe('partial');
    expect(gradeFill(three!, [at('half'), at('half'), at('eighth'), at('eighth')])).toBe('wrong');
  });

  it('Pares: 3 different lengths, each card with one partner of the same length', () => {
    for (const { question: q, family } of allQuestions()) {
      if (q.kind !== 'rhythmPairs') continue;
      expect(q.cards, family).toHaveLength(3);
      expect([...q.matches].sort()).toEqual([0, 1, 2]);
      q.cards.forEach((card, i) => {
        const partner = q.partners[q.matches[i]!]!;
        expect(groupUnits(partner)).toBe(groupUnits(card));
        if (family === 'RP') expect([card.rest, partner.rest, partner.figure]).toEqual([false, true, card.figure]);
      });
      expect(new Set(q.cards.map(groupUnits)).size).toBe(3);
    }
  });

  it('Complete os tempos: an approved request that has a way to fill', () => {
    for (const { question: q } of allQuestions()) {
      if (q.kind !== 'fill') continue;
      expect(fillSolutions(q).length).toBeGreaterThan(0);
      expect(q.units % QUARTER_BEAT).toBe(0);
    }
  });

  it('by ear: what is heard is what is written, in a window that tells no length', () => {
    for (const { question: q, family } of allQuestions()) {
      if (q.kind === 'rhythmSequence') {
        expect(q.soundRequired && q.mustHear).toBe(true);
        expect(heardSignature(q.heard)).toBe(rhythmSignature(cardsLine(q.answer.map((i) => q.cards[i]!))));
        expect(O17_BANK.some((l) => l.join() === q.answer.map((i) => q.cards[i]).join())).toBe(true);
        continue;
      }
      if (q.kind !== 'listen' || !q.prompt.startsWith('t5')) continue;
      expect(q.soundRequired && q.mustHear && q.evenTiming, family).toBe(true);
      const ends = q.sounds.map(soundEnd);
      expect(new Set(ends).size, family).toBe(1);
      checkHeard(q);
    }
  });

  it('a note loses a short breath only when another attack follows at once, never more than 1/4 of it', () => {
    const sixteenth = BEAT_SECONDS / QUARTER_BEAT;
    const notesOf = (line: Parameters<typeof rhythmSound>[0]) => rhythmSound(line, 5).events.filter((e) => !isClick(e));
    // alone, and before a rest: the whole value
    expect(notesOf([{ figure: 'eighth', rest: false, count: 1 }])[0]!.duration).toBeCloseTo(2 * sixteenth);
    const beforeRest = notesOf([
      { figure: 'quarter', rest: false, count: 1 },
      { figure: 'quarter', rest: true, count: 1 },
      { figure: 'quarter', rest: false, count: 1 },
    ]);
    expect(beforeRest[0]!.duration).toBeCloseTo(4 * sixteenth);
    // four semicolcheias: a breath of 1/4 of each, the last one whole
    const sixteenths = notesOf([{ figure: 'sixteenth', rest: false, count: 4 }]).map((n) => n.duration!);
    expect(sixteenths.slice(0, 3).every((d) => Math.abs(d - 0.75 * sixteenth) < 0.002)).toBe(true);
    expect(sixteenths[3]).toBeCloseTo(sixteenth);
    // two semínimas: 60 ms
    expect(notesOf([{ figure: 'quarter', rest: false, count: 2 }])[0]!.duration).toBeCloseTo(4 * sixteenth - NOTE_GAP);
  });

  it('REG: the two patterns differ only in when the clicks come (same count, length, sound and level)', () => {
    for (const { question: q } of allQuestions()) {
      if (q.kind !== 'listen' || q.prompt !== 't5Regular') continue;
      const [a, b] = q.sounds.map((s) => s.events);
      expect(a!.length).toBe(b!.length);
      expect(a!.at(-1)!.at).toBeCloseTo(b!.at(-1)!.at);
      const looks = (e: Sound['events'][number]) => JSON.stringify({ ...e, at: 0 });
      expect(new Set([...a!, ...b!].map(looks)).size).toBe(1);
      // the irregular one is clearly so: some gap at least 30% off the beat
      const gaps = (events: Sound['events'] | undefined) => events!.slice(1).map((e, i) => e.at - events![i]!.at);
      const offs = [a, b].map((events) => Math.max(...gaps(events).map((g) => Math.abs(g - BEAT_SECONDS))));
      expect(Math.min(...offs)).toBeCloseTo(0);
      expect(Math.max(...offs)).toBeGreaterThanOrEqual(0.3 * BEAT_SECONDS - 0.001);
    }
  });

  it('every sound starts after 4 neutral clicks at 80 BPM (REG judges the clicks alone)', () => {
    for (const { question: q, family } of allQuestions()) {
      if (q.kind !== 'listen' || !q.prompt.startsWith('t5')) continue;
      for (const sound of q.sounds) {
        const clicks = sound.events.filter(isClick).map((e) => e.at);
        const notes = sound.events.filter((e) => !isClick(e));
        if (q.prompt === 't5Regular') {
          expect(notes, family).toHaveLength(0);
          continue;
        }
        expect(clicks.slice(0, COUNT_IN_BEATS)).toEqual([0, 0.75, 1.5, 2.25]);
        expect(Math.min(...notes.map((n) => n.at))).toBeCloseTo(COUNT_IN_BEATS * BEAT_SECONDS);
        // clicks only on beats
        for (const at of clicks) expect((at / BEAT_SECONDS) % 1).toBeCloseTo(0);
        expect(new Set(notes.map((n) => n.pitch))).toEqual(new Set(['A4']));
      }
    }
  });
});

// ---- helpers

const traitOf = (figure: Figure) =>
  ({ whole: 'openNoStem', half: 'openStem', quarter: 'filledNoFlag', eighth: 'oneFlag', sixteenth: undefined })[figure];

function figureOf(q: TrailQuestion): string | undefined {
  if (q.kind !== 'rhythm') return undefined;
  const p = q.prompt;
  if (p.type === 'name' || p.type === 'value') return `${p.shown.rest}:${p.shown.figure}`;
  if (p.type === 'symbol') return `${p.rest}:${p.figure}`;
  if (p.type === 'valueSymbol') return `${p.rest}:${figureOfUnits(p.units)}`;
  return undefined;
}

const soundEnd = (sound: Sound) => Math.max(...sound.events.map((e) => e.at + (e.duration ?? 0)));

/**
 * What a sound plays after the clicks, in the form of `rhythmSignature`: each attack with its
 * start and length in whole sixteenths, and the end of the last note (the lines of T5 never end
 * on a rest, so the end heard is the end written).
 */
function heardSignature(sound: Sound): string {
  const sixteenth = BEAT_SECONDS / QUARTER_BEAT;
  const start = COUNT_IN_BEATS * BEAT_SECONDS;
  const events = sound.events
    .filter((e) => !isClick(e))
    .map((n) => ({
      start: Math.round((n.at - start) / sixteenth),
      // a note before another keeps at least 3/4 of its value; the others keep all of it
      length: Math.round(n.duration! / sixteenth + 0.25),
    }));
  const end = Math.max(...events.map((e) => e.start + e.length));
  return `${events.map((e) => `${e.start}+${e.length}`).join(',')}|${end}`;
}

function checkHeard(q: ListenQuestion): void {
  const right = q.options[q.correctIndex]!;
  switch (q.prompt) {
    case 't5CountBeats': {
      const notes = q.sounds[0]!.events.filter((e) => !isClick(e));
      const end = Math.max(...notes.map((n) => n.at + n.duration!)) - COUNT_IN_BEATS * BEAT_SECONDS;
      expect(right).toEqual({ kind: 'beats', value: Math.round(end / BEAT_SECONDS) });
      break;
    }
    case 't5WhichLasts': {
      const lengths = q.sounds.map(noteSpan);
      expect(lengths[q.correctIndex]).toBe(q.beats);
      expect(lengths.filter((l) => l === q.beats)).toHaveLength(1);
      break;
    }
    case 't5CompareLength': {
      const [a, b] = q.sounds.map(noteSpan);
      expect(right).toEqual({ kind: 'text', value: b! < a! ? 'lastedLess' : b === a ? 'equal' : 'lastedMore' });
      if (a === b) expect(q.sounds[0]!.events.length).not.toBe(q.sounds[1]!.events.length);
      break;
    }
    case 't5Regular': {
      const gaps = q.sounds.map((s) => s.events.slice(1).map((e, i) => Math.round((e.at - s.events[i]!.at) * 1000)));
      const regular = gaps.map((g) => new Set(g).size === 1);
      expect(regular.filter(Boolean)).toHaveLength(1);
      expect(regular[q.correctIndex]).toBe(true);
      expect(q.sounds[0]!.events.length).toBe(q.sounds[1]!.events.length);
      expect(soundEnd(q.sounds[0]!)).toBeCloseTo(soundEnd(q.sounds[1]!));
      break;
    }
    case 't5WhichFigure':
      expect(right.kind === 'figure' && heardSignature(q.sounds[0]!)).toBe(
        right.kind === 'figure' && rhythmSignature([{ figure: right.value, rest: false, count: 1 }]),
      );
      break;
    case 't5WhichSound':
    case 't5SoundOfLine': {
      const heard = q.sounds.map(heardSignature);
      expect(heard[q.correctIndex]).toBe(rhythmSignature(q.rhythm!));
      expect(heard[1 - q.correctIndex]).not.toBe(heard[q.correctIndex]);
      break;
    }
    case 't5WhichLine': {
      const lines = q.options.map((o) => (o.kind === 'rhythm' ? rhythmSignature(o.value) : ''));
      expect(new Set(lines).size).toBe(lines.length);
      expect(lines[q.correctIndex]).toBe(heardSignature(q.sounds[0]!));
      break;
    }
  }
}

/** Beats from the first attack to the end of the last note. */
function noteSpan(sound: Sound): number {
  const notes = sound.events.filter((e) => !isClick(e));
  const end = Math.max(...notes.map((n) => n.at + n.duration!));
  return Math.round((end - Math.min(...notes.map((n) => n.at))) / BEAT_SECONDS);
}
