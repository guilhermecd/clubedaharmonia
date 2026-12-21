/**
 * The contracts of the questions: what goes to the device never tells the answer, and every
 * question the trail draws is read back from the database as it was stored.
 */
import { describe, expect, expectTypeOf, it } from 'vitest';
import { type z } from 'zod';
import {
  type PlannedQuestion,
  type StaffAnswer,
  type TrailAnswer,
  type TrailQuestion,
  QUESTION_KINDS,
  SECRET_FIELDS,
  STAFF_ANSWERS,
  STAGES_IN_PROGRESS,
  TRAIL,
  drawEvidencedRound,
  evidenceOf,
  publicQuestion,
} from '../index';
import {
  parsePlannedQuestions,
  parseTrailQuestion,
  type plannedQuestionSchema,
  readStoredQuestion,
  type trailAnswerSchema,
  type trailQuestionSchema,
} from './stored-question';

type DeepMutable<T> = T extends readonly (infer U)[]
  ? DeepMutable<U>[]
  : T extends object
    ? { -readonly [K in keyof T]: DeepMutable<T[K]> }
    : T;

/** 100 rounds of every level: every family of every part, in many draws (stages in preview too). */
const ROUNDS = 100;
const LEVELS = [...TRAIL, ...STAGES_IN_PROGRESS]
  .flatMap((stage) => stage.substages)
  .flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));
const drawn = new Map<string, PlannedQuestion[]>();
function planned(substage: string, level: number): PlannedQuestion[] {
  const key = `${substage}:${level}`;
  if (!drawn.has(key)) {
    const rounds = Array.from({ length: ROUNDS }, (_, i) =>
      drawEvidencedRound(substage, level, i * 7919 + 1, i % 4, i % 3),
    );
    drawn.set(
      key,
      rounds.flat().map((q) => ({ substage, level, question: q.question, evidence: evidenceOf(q) })),
    );
  }
  return drawn.get(key)!;
}
/** As the database gives it back: JSON. */
const stored = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

describe('the schema of stored questions is the type of the questions', () => {
  it('both ways, field by field', () => {
    expectTypeOf<DeepMutable<z.infer<typeof trailQuestionSchema>>>().toEqualTypeOf<DeepMutable<TrailQuestion>>();
    expectTypeOf<DeepMutable<z.infer<typeof plannedQuestionSchema>>>().toEqualTypeOf<DeepMutable<PlannedQuestion>>();
    expectTypeOf<DeepMutable<z.infer<typeof trailAnswerSchema>>>().toEqualTypeOf<DeepMutable<TrailAnswer>>();
  });

  it('every staff answer, each once', () => {
    const parts = {
      inside: ['line', 'space', 'line1', 'line5', 'space1', 'space4', 'above2', 'below1'],
      outside: ['aboveLine1', 'aboveSpace2', 'belowLine2', 'belowSpace1'],
      moves: ['upUp', 'downSame', 'sameDown', 'upSameDown', 'downDownDown'],
      others: ['ascending', 'note1Left', 'treble', 'bass', 'note2', 'same', 'yes', 'no'],
    };
    expect(new Set(STAFF_ANSWERS).size).toBe(STAFF_ANSWERS.length);
    // 2 + 5 + 4 + 4 ledger + 8 outside + 8 moves of 3 notes + 26 of 4 notes + 2 + 2 + 2 clefs + 7
    expect(STAFF_ANSWERS.length).toBe(70);
    for (const answer of Object.values(parts).flat()) expect(STAFF_ANSWERS).toContain(answer as StaffAnswer);
    expect(STAFF_ANSWERS).not.toContain('sameSame' as StaffAnswer);
    expect(STAFF_ANSWERS).not.toContain('sameSameSame' as StaffAnswer);
  });
});

describe('every question the trail draws is read back as it was stored', () => {
  it.each(LEVELS)('%s level %i', (substage, level) => {
    const questions = planned(substage, level);
    const back = parsePlannedQuestions(stored(questions));
    expect(back).toEqual({ ok: true, value: stored(questions) });
  });
});

describe('a stored question that does not fit is not used, with the reason', () => {
  const staff = LEVELS.flatMap(([substage, level]) => planned(substage, level)).find(
    (p) => p.question.kind === 'staff',
  )!.question;

  it('a missing field', () => {
    const { correctIndex: _, ...broken } = staff as Extract<TrailQuestion, { kind: 'staff' }>;
    expect(parseTrailQuestion(broken)).toEqual({ ok: false, problem: expect.stringContaining('correctIndex') });
  });

  it('a kind that no longer exists (a retired game is never played again)', () => {
    expect(parseTrailQuestion({ ...staff, kind: 'interval' })).toMatchObject({ ok: false });
  });

  it('a value outside the list', () => {
    expect(parseTrailQuestion({ ...staff, options: ['C', 'H', 'E', 'F'] })).toEqual({
      ok: false,
      problem: expect.stringContaining('options.1'),
    });
  });

  it('a question of version 1.0 that left the app is retired, not invalid', () => {
    expect(readStoredQuestion({ kind: 'staffText', ask: 'stemDirection', index: 0 })).toEqual({ status: 'retired' });
    expect(readStoredQuestion({ kind: 'listen', prompt: 'whichMelody', index: 0 })).toEqual({ status: 'retired' });
    expect(readStoredQuestion({ kind: 'interval', index: 0 })).toEqual({ status: 'retired' });
    expect(readStoredQuestion(staff)).toEqual({ status: 'current', question: staff });
    expect(readStoredQuestion({ ...staff, options: 3 })).toMatchObject({ status: 'invalid' });
    expect(readStoredQuestion(null)).toMatchObject({ status: 'invalid' });
  });

  it('a sequence with a given name but no way and no melody is invalid, never a staff sequence', () => {
    const base = { kind: 'sequence', index: 0, notes: [], cards: ['C'], answer: ['C'] };
    expect(parseTrailQuestion({ ...base, given: 'C', direction: 'up' }).ok).toBe(true);
    expect(parseTrailQuestion({ ...base, clefSign: 'bass' }).ok).toBe(true);
    expect(parseTrailQuestion({ ...base, given: 'C' }).ok).toBe(false);
  });

  it('not a question at all', () => {
    for (const value of [null, 3, 'staff', [], {}]) expect(parseTrailQuestion(value)).toMatchObject({ ok: false });
  });

  it('an unknown field is left out: it could be an old secret', () => {
    const back = parseTrailQuestion({ ...staff, rightName: 'E' });
    expect(back.ok && 'rightName' in back.value).toBe(false);
  });
});

describe('what goes to the device never tells the answer', () => {
  it('every kind has its secrets named', () => {
    expect(Object.keys(SECRET_FIELDS).sort()).toEqual([...QUESTION_KINDS].sort());
  });

  it.each(LEVELS)('%s level %i', (substage, level) => {
    for (const { question } of planned(substage, level)) {
      const sent = stored(publicQuestion(question)) as Record<string, unknown>;
      for (const secret of SECRET_FIELDS[question.kind])
        expect(sent, `${question.kind}.${secret}`).not.toHaveProperty(secret);
      expect(sent.kind).toBe(question.kind);
      expect(sent.index).toBe(question.index);
      // T2 v2.0 (V5, A4): the notes of a sequence without a staff are its answer
      if (question.kind === 'sequence' && 'given' in question) {
        expect(sent).not.toHaveProperty('notes');
        expect(sent.places).toBe(question.notes.length);
      }
    }
  });

  it('keeps everything else as it was drawn (the stimulus is never cut)', () => {
    for (const [substage, level] of LEVELS) {
      for (const { question } of planned(substage, level)) {
        if (question.kind === 'sequence' && 'given' in question) continue;
        const kept: Record<string, unknown> = { ...question };
        for (const secret of SECRET_FIELDS[question.kind]) delete kept[secret];
        expect(publicQuestion(question), `${substage}:${level}`).toEqual(kept);
      }
    }
  });
});
