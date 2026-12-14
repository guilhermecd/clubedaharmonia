import {
  diatonicDistance,
  diatonicIndex,
  midiOf,
  parsePitchedNote,
  staffPosition,
  toScientificPitch as sci,
} from '@clube/theory';
import { describe, expect, it } from 'vitest';
import {
  type TrailQuestion,
  drawReviewQuestion,
  drawTrailRound,
  gradeAnswer,
  partSubject,
  placeAnswer,
  publicQuestion,
  reviewTarget,
} from '../index';

const SEEDS = Array.from({ length: 150 }, (_, i) => i + 1);
const rounds = (part: string, level: number) => SEEDS.map((seed) => drawTrailRound(part, level, seed));
type Kind<K extends TrailQuestion['kind']> = Extract<TrailQuestion, { kind: K }>;
const of = <K extends TrailQuestion['kind']>(part: string, level: number, _kind: K) =>
  rounds(part, level) as unknown as Kind<K>[][];

const LEVELS = { 'T3.1': 3, 'T3.2': 2, 'T3.3': 2, 'T3.4': 2, 'T3.5': 2, 'T3.6': 3, 'T3.7': 2, 'T3.8': 2 };
const ALL = Object.entries(LEVELS).flatMap(([id, n]) => Array.from({ length: n }, (_, i) => [id, i + 1] as const));
const NOTE_PARTS = ALL.filter(([id]) => ['T3.3', 'T3.4', 'T3.5', 'T3.6'].includes(id));
const low = diatonicIndex(parsePitchedNote('C4'));
const high = diatonicIndex(parsePitchedNote('G5'));

/** Every note a question shows on a staff. */
function shown(q: TrailQuestion) {
  if (q.kind === 'staff') return [q.note];
  if (q.kind === 'staffText') return q.notes;
  if (q.kind === 'find' && q.prompt.type === 'staff') return [q.prompt.note];
  if (q.kind === 'listen') return q.options.flatMap((o) => (o.kind === 'staff' ? o.value : []));
  return [];
}
const staffValue = (o: Kind<'listen'>['options'][number]) => {
  if (o.kind !== 'staff') throw new Error('expected a staff option');
  return o.value;
};

describe('T3 rounds', () => {
  it.each(ALL)('%s level %i: 10 gradable questions, natural notes from Dó4 to Sol5', (part, level) => {
    for (const round of rounds(part, level)) {
      expect(round).toHaveLength(10);
      for (const q of round) {
        const notes = shown(q);
        expect(notes.length).toBeGreaterThan(0);
        for (const n of notes) {
          expect(n.note.accidental).toBe(0);
          expect(diatonicIndex(n)).toBeGreaterThanOrEqual(low);
          expect(diatonicIndex(n)).toBeLessThanOrEqual(high);
        }
        const right = q.kind === 'find' ? { keys: q.targets } : { optionIndex: q.correctIndex };
        expect(gradeAnswer(q, right).result).toBe('correct');
        if (q.kind !== 'find') {
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(new Set(q.options.map((o) => JSON.stringify(o))).size).toBe(q.options.length);
        }
        expect(Object.keys(publicQuestion(q))).not.toContain(q.kind === 'find' ? 'targets' : 'correctIndex');
      }
    }
  });

  it.each([...ALL.filter(([id]) => id === 'T3.1'), ...NOTE_PARTS])(
    '%s level %i: the same note at most 2 times in a row',
    (part, level) => {
      for (const round of rounds(part, level)) {
        const names = round.map((q) => sci(shown(q)[0]!));
        names.slice(2).forEach((n, i) => expect(n === names[i] && n === names[i + 1]).toBe(false));
      }
    },
  );

  it('T3.1: no clef; line and space half and half; the options are 4 neighbours, from the bottom up', () => {
    for (const round of of('T3.1', 1, 'staffText')) {
      expect(round.every((q) => !q.clef)).toBe(true);
      expect(round.filter((q) => q.options[q.correctIndex] === 'line')).toHaveLength(5);
      for (const q of round) expect(q.options[q.correctIndex]).toBe(staffPosition(q.notes[0]!).kind);
    }
    for (const q of of('T3.1', 2, 'staffText').flat()) {
      expect(staffPosition(q.notes[0]!).kind).toBe('line');
      expect(q.options).toHaveLength(4);
      expect(q.options[q.correctIndex]).toBe(placeAnswer(q.notes[0]!));
    }
    const places = ['line1', 'space1', 'line2', 'space2', 'line3', 'space3', 'line4', 'space4', 'line5'];
    for (const round of of('T3.1', 3, 'staffText')) {
      expect(round.filter((q) => q.options[q.correctIndex]!.startsWith('line'))).toHaveLength(5);
      for (const q of round) {
        const start = places.indexOf(q.options[0]!);
        expect(q.options).toEqual(places.slice(start, start + 4));
      }
    }
  });

  it('T3.2: far apart, then neighbours; "mais aguda" and "mais grave" half and half', () => {
    for (const level of [1, 2]) {
      for (const round of of('T3.2', level, 'staffText')) {
        expect(round.filter((q) => q.ask === 'higher')).toHaveLength(5);
        for (const q of round) {
          const steps = diatonicDistance(q.notes[0]!, q.notes[1]!);
          if (level === 1) expect(Math.abs(steps)).toBeGreaterThanOrEqual(4);
          else expect(Math.abs(steps)).toBe(1);
          const higher = steps > 0 ? 'note2' : 'note1';
          expect(q.options[q.correctIndex] === higher).toBe(q.ask === 'higher');
        }
      }
    }
  });

  it('T3.3: half of level 1 is the Sol, the others its neighbours; level 2 always Fá Sol Lá Si', () => {
    for (const round of of('T3.3', 1, 'staffText')) {
      expect(round.filter((q) => sci(q.notes[0]!) === 'G4')).toHaveLength(5);
      for (const q of round) {
        const note = sci(q.notes[0]!);
        expect(['F4', 'G4', 'A4']).toContain(note);
        expect(q.options[q.correctIndex]).toBe(note === 'G4' ? 'yes' : 'no');
      }
    }
    for (const q of of('T3.3', 2, 'staff').flat()) expect(q.options).toEqual(['F', 'G', 'A', 'B']);
  });

  it.each([
    ['T3.4', 1, 'E4', 'D5'],
    ['T3.4', 2, 'E4', 'F5'],
    ['T3.5', 1, 'C4', 'G4'],
    ['T3.5', 2, 'C4', 'G5'],
    ['T3.6', 1, 'E4', 'C5'],
    ['T3.6', 2, 'E4', 'F5'],
    ['T3.6', 3, 'C4', 'G5'],
  ] as const)('%s level %i uses every note from %s to %s, and no other', (part, level, from, to) => {
    const used = new Set(rounds(part, level).flat().flatMap(shown).map(diatonicIndex));
    const first = diatonicIndex(parsePitchedNote(from));
    const last = diatonicIndex(parsePitchedNote(to));
    expect([...used].sort((a, b) => a - b)).toEqual(Array.from({ length: last - first + 1 }, (_, i) => first + i));
  });

  it('T3.5: half of the questions are on the new notes', () => {
    for (const round of of('T3.5', 2, 'staff')) {
      expect(round.filter((q) => ['C4', 'D4', 'G5'].includes(sci(q.note)))).toHaveLength(5);
    }
  });

  it('T3.6: 8 white keys, then 12; the octave counts', () => {
    for (const level of [1, 2, 3]) {
      for (const q of of('T3.6', level, 'find').flat()) {
        expect(q.keyboard.whiteKeys).toBe(level === 1 ? 8 : 12);
        const midi = midiOf(shown(q)[0]!);
        expect(q.targets).toEqual([midi]);
        expect(gradeAnswer(q, { keys: [midi + 12] }).result).toBe('wrong');
      }
    }
  });

  it('T3.7 level 1: one staff goes up and one goes down, from the same note', () => {
    for (const q of of('T3.7', 1, 'listen').flat()) {
      const [a, b] = q.options.map(staffValue);
      expect(sci(a![0]!)).toBe(sci(b![0]!));
      expect(a!.length).toBe(b!.length);
      expect([3, 4]).toContain(a!.length);
      expect(diatonicDistance(a![0]!, a![1]!)).toBe(-diatonicDistance(b![0]!, b![1]!));
      expect(staffValue(q.options[q.correctIndex]!).map(sci)).toEqual(q.sounds[0]!.events.map((e) => e.pitch));
    }
  });

  it('T3.7 level 2: Dó central, then the note; the two staves are a 5th or more apart, with other names', () => {
    for (const round of of('T3.7', 2, 'listen')) {
      expect(round.filter((q) => q.correctIndex === 0)).toHaveLength(5);
      for (const q of round) {
        const [a, b] = q.options.map((o) => staffValue(o)[0]!);
        expect(Math.abs(diatonicDistance(a!, b!))).toBeGreaterThanOrEqual(4);
        expect(a!.note.letter).not.toBe(b!.note.letter);
        const right = staffValue(q.options[q.correctIndex]!)[0]!;
        expect(q.sounds[0]!.events.map((e) => e.pitch)).toEqual(['C4', sci(right)]);
      }
    }
  });

  it('T3.8 mixes the three games', () => {
    for (const level of [1, 2]) {
      const kinds = new Set(rounds('T3.8', level).flatMap((r) => r.map((q) => q.kind)));
      expect([...kinds]).toEqual(expect.arrayContaining(['staff', 'find', 'listen']));
    }
  });
});

describe('T3 in the Revisão', () => {
  it.each([
    ['T3.1', 2, 'staff:L2'],
    ['T3.2', 1, 'staff:L1'],
    ['T3.7', 2, 'listen:L2'],
  ] as const)('%s: the subject is the part and level, drawn again', (part, level, target) => {
    const q = drawTrailRound(part, level, 5)[0]!;
    expect(reviewTarget(q, level)).toBe(target);
    expect(partSubject(target)).toEqual({ level });
    expect(drawReviewQuestion(part, target, 9)).toMatchObject({ kind: q.kind });
  });

  it.each(NOTE_PARTS)('%s level %i: the subject is the note', (part, level) => {
    for (const q of drawTrailRound(part, level, 3)) {
      expect(reviewTarget(q, level)).toBe(`staff:${sci(shown(q)[0]!)}`);
      expect(partSubject(reviewTarget(q, level))).toBeUndefined();
    }
  });

  it('a sound missed in a review part is asked again as a sound', () => {
    for (const part of ['T2.8', 'T3.8']) {
      for (const seed of SEEDS) expect(drawReviewQuestion(part, 'listen:L1', seed)!.kind).toBe('listen');
    }
  });
});
