import { Interval as TonalInterval, Note as TonalNote } from 'tonal';
import { describe, expect, it } from 'vitest';
import {
  type Quality,
  SIMPLE_CLASSES,
  WIDE_INTERVALS,
  type WideInterval,
  classSemitones,
  parsePitchedNote,
  sameClass,
  toScientificPitch,
  unavailableInterval,
  wideArrival,
} from './index';

const TONAL: Record<Quality, string> = { perfect: 'P', major: 'M', minor: 'm', augmented: 'A', diminished: 'd' };
const tonalName = ({ number, quality }: WideInterval) => `${number}${TONAL[quality]}`;
const ROOTS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'].flatMap((letter) => [`${letter}b4`, `${letter}4`, `${letter}#4`]);

describe('the 42 intervals of the Laboratório', () => {
  it('are the ones of the specification, with their semitones', () => {
    expect(WIDE_INTERVALS.map((i) => `${tonalName(i)}=${i.semitones}`).join(' ')).toBe(
      '1P=0 1A=1 2d=0 2m=1 2M=2 2A=3 3d=2 3m=3 3M=4 3A=5 4d=4 4P=5 4A=6 5d=6 5P=7 5A=8 6d=7 6m=8 6M=9 6A=10 ' +
        '7d=9 7m=10 7M=11 7A=12 8d=11 8P=12 8A=13 9m=13 9M=14 9A=15 10m=15 10M=16 11P=17 11A=18 12d=18 12P=19 ' +
        '12A=20 13m=20 13M=21 14m=22 14M=23 15P=24',
    );
    expect(WIDE_INTERVALS).toHaveLength(42);
    for (const i of WIDE_INTERVALS) expect(i.semitones, tonalName(i)).toBe(TonalInterval.semitones(tonalName(i)));
  });

  it('agree with the 26 classes of T10', () => {
    expect(SIMPLE_CLASSES).toHaveLength(26);
    for (const simple of SIMPLE_CLASSES) {
      const same = WIDE_INTERVALS.filter((wide) => sameClass(wide, simple));
      expect(
        same.map((wide) => wide.semitones),
        `${simple.number} ${simple.quality}`,
      ).toEqual([classSemitones(simple)]);
    }
  });

  it('arrive where they should from the 21 notes, or are out when three signs are needed', () => {
    let out = 0;
    for (const root of ROOTS) {
      for (const interval of WIDE_INTERVALS) {
        const from = parsePitchedNote(root);
        const expected = TonalNote.transpose(root, tonalName(interval));
        const arrival = wideArrival(from, interval);
        const id = `${root} ${tonalName(interval)}`;
        if (/###|bbb/.test(expected)) {
          out++;
          expect(arrival, id).toBeUndefined();
          expect(unavailableInterval(from, interval), id).toEqual({ code: 'tooManySigns' });
        } else {
          expect(arrival && toScientificPitch(arrival), id).toBe(expected);
          expect(unavailableInterval(from, interval), id).toBeUndefined();
        }
      }
    }
    expect(out).toBe(33);
  });
});
