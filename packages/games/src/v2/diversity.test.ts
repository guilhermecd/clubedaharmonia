/**
 * Diversity of the questions inside a round, for every level and review variant the engine has
 * (`STAGES`, so a new stage or level enters by itself): docs/arquitetura.md, section 4,
 * "Diversidade das questões". Each question that repeats one before it in the round (by its
 * musical signature) is classified:
 *
 * - forced: the family gave, in all the rounds sampled, fewer different questions than its places
 *   in the round, so that many repetitions are forced wherever they fall. They are proven
 *   unavoidable only when the universe is declared in `PROVEN_UNIVERSES` with the decision that
 *   fixes it and the sample met all of it; otherwise undetermined;
 * - avoidable: every other repetition: the family has questions enough (they were drawn), so the
 *   round could have had them.
 *
 * A question not met in the sample never makes a repetition unavoidable.
 */
import { describe, expect, it } from 'vitest';
import type { TrailQuestion } from '../keyboard/questions';
import { STAGES } from '../trail/stages';
import { drawLevel, levelSpec, levelsOf } from './index';
import type { Family, LevelSpec } from './rounds';
import { questionSignatures } from './signature';

/** Rounds sampled per unit: the universe of each family is what all their candidates gave. */
const SAMPLE = 100;
/** The general limit of avoidable and of undetermined repetition (% of the questions of a unit). */
const LIMIT = 1;

/**
 * Stricter limits a sheet sets (% of the questions), for a unit or a whole stage ("T1"); the
 * general limit never loosens them. T6.8 N1 and N2 ("10 itens distintos") enter with the
 * correction of their generator (T6-CS1), which gives them by construction.
 */
const STRICTER: Readonly<Record<string, { readonly limit: number; readonly sheet: string }>> = {
  T1: { limit: 0, sheet: 'T1 FICHA, Regras de variedade: "não repetir item idêntico na rodada"' },
  T10: { limit: 0, sheet: 'T10 CONFIGURACAO.yaml, generation: noDuplicateSemanticStimulus' },
  T11: { limit: 0, sheet: 'T11 FICHA.md, receitas: não repetir assinatura musical e operação na rodada' },
  T12: { limit: 0, sheet: 'T12 FICHA.md, generation: rejeitar duplicatas semânticas e assinatura repetida' },
};

/**
 * Units allowed over the limit of avoidable repetition, each with the decision that accepts it
 * and why. None today: a unit over the limit is a defect to correct or a decision to record.
 */
const ACCEPTED: Readonly<
  Record<string, { readonly limit: number; readonly decision: string; readonly reason: string }>
> = {};

/**
 * Universes fixed by the curriculum: how many different questions a family can give in a unit,
 * with the decision that records it and why. The sample must meet exactly that many.
 */
const PROVEN_UNIVERSES: Readonly<
  Record<
    string,
    { readonly families: Readonly<Record<string, number>>; readonly decision: string; readonly reason: string }
  >
> = {
  'T5.3 N1': {
    families: { FV: 3 },
    decision: 'T5-FC2',
    reason: 'FV asks the value of a figure, and T5.3 N1 has three figures: FV ×4 repeats one',
  },
  'T5.7 N1': {
    families: { AI: 3 },
    decision: 'T5-FC5',
    reason: 'AI asks which figure was heard, and T5.7 N1 has three figures: AI ×4 repeats one',
  },
};

const VARIANTS = ['A', 'B', 'C'];

interface Unit {
  readonly name: string;
  readonly spec: LevelSpec;
  readonly variant: number;
}
const units: Unit[] = STAGES.flatMap((stage) =>
  stage.substages.flatMap((part) =>
    Array.from({ length: levelsOf(part.id) }, (_, i) => {
      const spec = levelSpec(part.id, i + 1)!;
      const variants = spec.variants?.length ?? 0;
      return Array.from({ length: Math.max(1, variants) }, (__, variant) => ({
        name: `${part.id} N${i + 1}${variants ? ` ${VARIANTS[variant]}` : ''}`,
        spec,
        variant,
      }));
    }).flat(),
  ),
);

interface Classified {
  readonly avoidable: number;
  readonly unavoidable: number;
  readonly undetermined: number;
  readonly questions: number;
  readonly overUniverse: readonly string[];
}

/** Draws the sample of a unit, every candidate recorded, and classifies each repetition. */
function classify({ name, spec, variant }: Unit): Classified {
  const universe = new Map<string, Set<string>>();
  const record = (id: string, family: Family): Family => ({
    ...family,
    draw: (input) => {
      const question = family.draw(input);
      const own = universe.get(id) ?? new Set<string>();
      own.add(questionSignatures(question).musical);
      universe.set(id, own);
      return question;
    },
  });
  const recorded: LevelSpec = {
    ...spec,
    recipe: spec.recipe.map((line) => ({ ...line, family: record(line.id, line.family) })),
    ...(spec.variants
      ? { variants: spec.variants.map((v) => v.map((line) => ({ ...line, family: record(line.id, line.family) }))) }
      : {}),
  };
  const rounds = Array.from({ length: SAMPLE }, (_, i) =>
    drawLevel(recorded, i * 104729 + 7 + name.length, i % 10, variant).map((q) => ({
      family: q.family,
      musical: questionSignatures(q.question as TrailQuestion).musical,
    })),
  );
  const proven = PROVEN_UNIVERSES[name];
  const overUniverse = Object.entries(proven?.families ?? {})
    .filter(([family, size]) => (universe.get(family)?.size ?? 0) > size)
    .map(([family]) => family);
  let avoidable = 0;
  let unavoidable = 0;
  let undetermined = 0;
  for (const round of rounds) {
    const before = new Set<string>();
    const places = new Map<string, number>();
    const repeated = new Map<string, number>();
    for (const { family, musical } of round) {
      places.set(family, (places.get(family) ?? 0) + 1);
      if (before.has(musical)) repeated.set(family, (repeated.get(family) ?? 0) + 1);
      before.add(musical);
    }
    // judged by family over the whole round: a family that gave fewer different questions than
    // its places must repeat that many times, wherever they fall; the rest it could have avoided
    for (const [family, count] of repeated) {
      const met = universe.get(family)!.size;
      const forced = Math.min(count, Math.max(0, places.get(family)! - met));
      avoidable += count - forced;
      if (proven?.families[family] === met) unavoidable += forced;
      else undetermined += forced;
    }
  }
  return { avoidable, unavoidable, undetermined, questions: SAMPLE * 10, overUniverse };
}

const pct = (n: number, of: number) => (100 * n) / of;

describe('diversity inside the round, every level and review variant of the engine', () => {
  it('covers every stage built, by itself', () => {
    expect(new Set(units.map((u) => u.name.split('.')[0])).size).toBe(STAGES.filter((s) => s.substages.length).length);
    expect(units.length).toBeGreaterThan(0);
  });

  it('every exception names a unit that exists and the decision or sheet behind it', () => {
    const names = new Set(units.map((u) => u.name));
    for (const [unit, { decision, reason }] of Object.entries({ ...ACCEPTED, ...PROVEN_UNIVERSES })) {
      expect(names.has(unit), unit).toBe(true);
      expect(decision, unit).toMatch(/^T\d+-[A-Z0-9]+$/);
      expect(reason.length, unit).toBeGreaterThan(20);
    }
    for (const [scope, { sheet }] of Object.entries(STRICTER)) {
      expect(names.has(scope) || [...names].some((n) => n.startsWith(`${scope}.`)), scope).toBe(true);
      expect(sheet.length, scope).toBeGreaterThan(0);
    }
  });

  it('the same entries, the history included, always give the same round, in every unit', () => {
    for (const { name, spec, variant } of units) {
      const seed = 31 * name.length + variant;
      const recent = [drawLevel(spec, seed + 1, 0, variant).map((q) => q.question)];
      expect(drawLevel(spec, seed, 2, variant, recent), name).toEqual(drawLevel(spec, seed, 2, variant, recent));
    }
  });

  const stages = [...new Set(units.map((u) => u.name.split('.')[0]!))];
  it.each(stages)('%s: avoidable and undetermined repetition within the limits', (stage) => {
    const over: string[] = [];
    for (const unit of units.filter((u) => u.name.startsWith(`${stage}.`))) {
      const c = classify(unit);
      const avoidable = pct(c.avoidable, c.questions);
      const undetermined = pct(c.undetermined, c.questions);
      const stricter = STRICTER[unit.name] ?? STRICTER[stage];
      const limit = stricter ? Math.min(stricter.limit, LIMIT) : (ACCEPTED[unit.name]?.limit ?? LIMIT);
      if (avoidable > limit) over.push(`${unit.name}: ${avoidable.toFixed(1)}% avoidable`);
      if (undetermined > LIMIT) over.push(`${unit.name}: ${undetermined.toFixed(1)}% undetermined`);
      if (c.overUniverse.length) over.push(`${unit.name}: universe declared too small (${c.overUniverse.join(', ')})`);
    }
    expect(over).toEqual([]);
  });
});
