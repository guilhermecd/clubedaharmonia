import { describe, expect, it } from 'vitest';
import {
  type Clef,
  SIMPLE_CLASSES,
  arrivalOf,
  classOf,
  classSemitones,
  crosses,
  diatonicIndex,
  diatonicShift,
  intervalNumber,
  intervalOf,
  invertClass,
  isIntervalClass,
  midiOf,
  parsePitchedNote,
  writableAndPlayable,
  sameClass,
  writtenDirection,
} from './index';
import type { Accidental, IntervalClass, PitchedNote } from './index';

const p = parsePitchedNote;
const SHORT = { perfect: 'J', major: 'M', minor: 'm', augmented: 'A', diminished: 'd' };
const short = (c: IntervalClass | undefined) => (c ? `${c.number}${SHORT[c.quality]}` : undefined);
const of = (a: string, b: string) => short(intervalOf(p(a), p(b)));

/** Every note a clef may write in T10, with none or one sign. */
function written(clef: Clef): PitchedNote[] {
  const low = p(clef === 'treble' ? 'A3' : 'C2');
  return Array.from({ length: 24 }, (_, step) => diatonicShift(low, step))
    .flatMap((note) =>
      ([-1, 0, 1] as Accidental[]).map((accidental) => ({ ...note, note: { ...note.note, accidental } })),
    )
    .filter((note) => writableAndPlayable(note, clef));
}

describe('interval classes', () => {
  it('has the 26 classes of the T10 sheet, with their semitones', () => {
    const table = SIMPLE_CLASSES.map((c) => `${short(c)}=${classSemitones(c)}`).join(' ');
    expect(table).toBe(
      '1J=0 1A=1 2d=0 2m=1 2M=2 2A=3 3d=2 3m=3 3M=4 3A=5 4d=4 4J=5 4A=6 5d=6 5J=7 5A=8 6d=7 6m=8 6M=9 6A=10 7d=9 7m=10 7M=11 7A=12 8d=11 8J=12',
    );
  });

  it('refuses families that do not exist', () => {
    expect(isIntervalClass({ number: 2, quality: 'perfect' })).toBe(false);
    expect(isIntervalClass({ number: 5, quality: 'major' })).toBe(false);
    expect(isIntervalClass({ number: 1, quality: 'diminished' })).toBe(false);
    expect(classOf(2, 5)).toBeUndefined();
  });

  it('inverts every class: 9 in numbers, 12 in semitones', () => {
    for (const c of SIMPLE_CLASSES) {
      const inverted = invertClass(c);
      expect(c.number + inverted.number).toBe(9);
      // The diminished second inverts to the augmented seventh, inside the 26.
      expect(classSemitones(c) + classSemitones(inverted)).toBe(12);
      expect(sameClass(invertClass(inverted), c)).toBe(true);
    }
  });
});

describe('intervals between written pitches', () => {
  it('classifies by the names, never by the sound', () => {
    expect(of('C4', 'D#4')).toBe('2A');
    expect(of('C4', 'Eb4')).toBe('3m');
    expect(of('F4', 'B4')).toBe('4A');
    expect(of('B3', 'F4')).toBe('5d');
    expect(of('C#4', 'Db4')).toBe('2d');
    expect(of('C4', 'C4')).toBe('1J');
    expect(of('E4', 'D#5')).toBe('7M');
  });

  it('keeps the class in both directions', () => {
    expect(of('G4', 'C4')).toBe('5J');
    expect(writtenDirection(p('G4'), p('C4'))).toBe('down');
    expect(writtenDirection(p('C4'), p('C#4'))).toBe('up');
    expect(writtenDirection(p('C4'), p('C4'))).toBeUndefined();
  });

  it('refuses the pair whose names and sound go opposite ways', () => {
    expect(crosses(p('E#4'), p('Fb4'))).toBe(true);
    expect(of('E#4', 'Fb4')).toBeUndefined();
    expect(of('C4', 'C#5')).toBeUndefined();
  });

  it('finds the arrival, only with a simple sign', () => {
    expect(arrivalOf(p('F3'), { number: 3, quality: 'minor' }, 'up')).toEqual(p('Ab3'));
    expect(arrivalOf(p('D4'), { number: 3, quality: 'diminished' }, 'down')).toEqual(p('B#3'));
    expect(arrivalOf(p('G4'), { number: 5, quality: 'diminished' }, 'down')).toEqual(p('C#4'));
    expect(arrivalOf(p('B4'), { number: 3, quality: 'augmented' }, 'up')).toBeUndefined();
  });

  it.each([
    ['treble', 733],
    ['bass', 738],
  ] as const)('agrees with the independent count of the T10 sheet in %s: %i pairs, 26 classes', (clef, pairs) => {
    const notes = written(clef);
    expect(notes).toHaveLength(50);
    const found = notes.flatMap((a) =>
      notes.flatMap((b) => {
        const up =
          diatonicIndex(b) > diatonicIndex(a) || (diatonicIndex(b) === diatonicIndex(a) && midiOf(b) >= midiOf(a));
        const c = up ? intervalOf(a, b) : undefined;
        return c ? [{ a, b, c }] : [];
      }),
    );
    expect(found).toHaveLength(pairs);
    expect(new Set(found.map(({ c }) => short(c))).size).toBe(26);
    for (const { a, b, c } of found) {
      expect(intervalNumber(a, b)).toBe(c.number);
      expect(arrivalOf(a, c, 'up')).toEqual(b);
      expect(arrivalOf(b, c, 'down')).toEqual(a);
    }
  });
});
