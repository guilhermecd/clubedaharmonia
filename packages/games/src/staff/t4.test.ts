/** T4, parts read with Relâmpago (T4.1 to T4.4): 1,000 rounds of every part and level. */
import {
  type Clef,
  diatonicShift,
  ledgerLineOf,
  parsePitchedNote,
  samePlaceInOtherClef,
  staffPosition,
  toScientificPitch as sci,
} from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { longestRun } from '../keyboard/rounds';
import {
  type SpotQuestion,
  type TrailQuestion,
  T4_TYPES,
  drawReviewRound,
  drawTrailRound,
  isYesNo,
  gradeAnswer,
  noteAsked,
  noteInClef,
  partSubject,
  publicQuestion,
  questionType,
  reviewTarget,
  rightAnswerKey,
} from '../index';

const LEVELS = Object.entries(T4_TYPES).flatMap(([id, levels]) => levels.map((_, i) => [id, i + 1] as const));
const SEEDS = Array.from({ length: 1000 }, (_, i) => i * 7919 + 1);
const drawn = new Map<string, TrailQuestion[][]>();
function rounds(part: string, level: number): TrailQuestion[][] {
  const key = `${part}:${level}`;
  if (!drawn.has(key)) {
    drawn.set(
      key,
      SEEDS.map((seed) => drawTrailRound(part, level, seed)),
    );
  }
  return drawn.get(key)!;
}

type StaffKind = Extract<TrailQuestion, { kind: 'staff' | 'staffText' | 'spot' }>;
const staffQuestions = (part: string, level: number) => rounds(part, level).flat() as StaffKind[];
const shown = (q: StaffKind) =>
  q.kind === 'staff' ? [q.note] : q.kind === 'spot' ? q.options.map((card) => card.note) : q.notes;
const isSpot = (q: TrailQuestion): q is SpotQuestion => q.kind === 'spot';
const isClefQuestion = (q: TrailQuestion) => q.kind === 'staffText' && q.ask === 'whichClef';

describe('T4: the limits of a round', () => {
  it.each(LEVELS)('%s level %i keeps the limits of the sheet', (part, level) => {
    const types = T4_TYPES[part]![level - 1]!.length;
    for (const round of rounds(part, level)) {
      expect(round).toHaveLength(10);
      expect(new Set(round.map(questionType)).size).toBe(types);
      expect(longestRun(round.map(questionType))).toBeLessThanOrEqual(3);
      expect(longestRun(round.map(rightAnswerKey))).toBeLessThanOrEqual(3);
      expect(longestRun(round.map(noteAsked))).toBeLessThanOrEqual(2);
      expect(round.filter(isYesNo).length).toBeLessThanOrEqual(2);
      expect(round.filter(isClefQuestion).length).toBeLessThanOrEqual(3);
      expect(round.filter(isSpot).length).toBeLessThanOrEqual(3);
    }
  });

  it.each(LEVELS)('%s level %i: the right answer changes place', (part, level) => {
    const places = new Map<string, number[]>();
    for (const q of staffQuestions(part, level)) {
      expect(new Set<unknown>(q.options).size).toBe(q.options.length);
      const key = `${questionType(q)}:${q.options.length}`;
      const counts = places.get(key) ?? q.options.map(() => 0);
      counts[q.correctIndex]!++;
      places.set(key, counts);
    }
    for (const [type, counts] of places) {
      const total = counts.reduce((a, b) => a + b, 0);
      for (const count of counts) expect(count / total, type).toBeLessThanOrEqual(counts.length > 2 ? 0.4 : 0.53);
    }
  });

  it.each([
    ['T4.1', 1, 'bass', 'D3 E3 F3 G3'],
    ['T4.2', 1, 'bass', 'A3 C3 D3 E3 F3 G3'],
    ['T4.2', 2, 'bass', 'A2 A3 B2 C3 D3 E3 F3 G2 G3'],
    ['T4.3', 1, 'treble', 'A3 A5 B3 B5 C4 C6 D4 G5'],
    ['T4.4', 1, 'bass', 'B3 C2 C4 D2 D4 E2 E4 F2'],
  ] as const)('%s level %i shows exactly the notes of the sheet, on its clef', (part, level, clef, notes) => {
    const questions = staffQuestions(part, level).filter((q) => !isClefQuestion(q));
    expect([...new Set(questions.flatMap(shown).map(sci))].sort().join(' ')).toBe(notes);
    for (const q of questions) expect(q.clefSign ?? 'treble').toBe(clef);
  });
});

describe('T4: each kind of question', () => {
  it.each(['T4.3', 'T4.4'])('%s: half above the staff, half below', (part) => {
    for (const round of rounds(part, 1)) {
      const above = (round as StaffKind[]).filter((q) => {
        return staffPosition(parsePitchedNote(noteAsked(q)!), q.clefSign).region === 'above';
      });
      expect(above).toHaveLength(5);
    }
  });

  it('"Em que linha suplementar…?" is only about notes on a ledger line', () => {
    const asked = ['T4.3', 'T4.4'].flatMap((part) =>
      staffQuestions(part, 1).filter((q) => q.kind === 'staffText' && q.ask === 'whichLedger'),
    );
    expect([...new Set(asked.flatMap(shown).map(sci))].sort()).toEqual(['A3', 'A5', 'C2', 'C4', 'C6', 'E2', 'E4']);
    for (const q of asked) {
      const { side, number } = ledgerLineOf(shown(q)[0]!, q.clefSign ?? 'treble')!;
      expect(q.options[q.correctIndex]).toBe(`${side}${number}`);
    }
  });

  it.each([
    ['T4.2', 1],
    ['T4.2', 2],
    ['T4.3', 1],
    ['T4.4', 1],
  ] as const)('Ache o erro, %s level %i: exactly 1 error, a likely one, and nothing to compare', (part, level) => {
    const questions = staffQuestions(part, level).filter(isSpot);
    expect(questions.length).toBeGreaterThan(1000);
    for (const q of questions) {
      const wrong = q.options.filter((card) => card.letter !== card.note.note.letter);
      expect(wrong).toEqual([q.options[q.correctIndex]]);
      const { note, letter } = wrong[0]!;
      const names = [-1, 1].map((steps) => diatonicShift(note, steps).note.letter);
      names.push(samePlaceInOtherClef(note, q.clefSign ?? 'treble').note.letter);
      expect(names).toContain(letter);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options.map((card) => sci(card.note))).size).toBe(4);
      expect(new Set(q.options.map((card) => card.letter)).size).toBe(4);
      expect(q.options.map((card) => card.letter)).not.toContain(note.note.letter);
      expect(publicQuestion(q)).not.toHaveProperty('correctIndex');
      expect(gradeAnswer(q, { optionIndex: q.correctIndex }).result).toBe('correct');
      expect(gradeAnswer(q, { optionIndex: (q.correctIndex + 1) % 4 }).result).toBe('wrong');
      // the Revisão asks about the note of the wrong card
      expect(reviewTarget(q, level)).toBe(`staff:${q.clefSign ? 'bass:' : ''}${sci(note)}`);
    }
  });

  it('bass clef names: the treble clef name is an option in most questions', () => {
    const names = staffQuestions('T4.2', 2).filter((q) => q.kind === 'staff');
    const withTreble = names.filter((q) => {
      const treble = samePlaceInOtherClef(q.note, 'bass').note.letter;
      return q.options.includes(treble);
    });
    expect(withTreble.length / names.length).toBeGreaterThan(0.7);
  });

  it('"Qual é a clave?": the name fits one clef only, and the device cannot read the answer', () => {
    const questions = staffQuestions('T4.1', 1).filter(isClefQuestion) as Extract<StaffKind, { kind: 'staffText' }>[];
    expect(new Set(questions.map((q) => q.options[q.correctIndex]))).toEqual(new Set(['treble', 'bass']));
    for (const q of questions) {
      const right = q.options[q.correctIndex] as Clef;
      expect(noteInClef(q, right).note.letter).toBe(q.letter);
      expect(noteInClef(q, right === 'bass' ? 'treble' : 'bass').note.letter).not.toBe(q.letter);
      const { step } = staffPosition(q.notes[0]!);
      expect(step >= 4 && step <= 7).toBe(true);
      // no clef, no bass octave: only the name
      expect(publicQuestion(q)).not.toHaveProperty('clefSign');
      expect(publicQuestion(q)).not.toHaveProperty('correctIndex');
      expect(q.notes[0]!.octave).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('T4: the Revisão', () => {
  it('the same name on the two clefs are two subjects, and the old ones stay treble', () => {
    const targets = (part: string) => new Set(staffQuestions(part, 1).map((q) => reviewTarget(q, 1)));
    expect(targets('T4.1')).toEqual(
      new Set(['staff:bass:D3', 'staff:bass:E3', 'staff:bass:F3', 'staff:bass:G3', 'staff:L1']),
    );
    expect(targets('T4.4').has('staff:bass:C4')).toBe(true);
    expect(targets('T4.3').has('staff:C4')).toBe(true);
    expect(partSubject('staff:bass:C4')).toBeUndefined();
  });

  it('asks again about the same subject', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const items = [
        ...drawTrailRound('T4.1', 1, seed).slice(0, 5),
        ...drawTrailRound('T4.4', 1, seed).slice(0, 5),
      ].map((question, i) => ({ substage: i < 5 ? 'T4.1' : 'T4.4', target: reviewTarget(question, 1), question }));
      const again = drawReviewRound(items, seed);
      expect(again.map((q) => reviewTarget(q.question, q.level))).toEqual(items.map((i) => i.target));
    }
  });
});
