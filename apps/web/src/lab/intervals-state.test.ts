import { LETTERS, type Note, WIDE_INTERVALS, staffPosition, toScientificPitch } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import {
  CLEAN_INTERVALS,
  INTERVAL_LISTS,
  arrivalFrom,
  canStartFrom,
  chooseFromLetter,
  findInterval,
  hintOf,
  isCleanIntervals,
  ledgerLinesAbove,
  notesOf,
} from './intervals-state';
import { keysFor } from './key-view';
import { writtenInOneBar } from './written-notes';

const NOTES: Note[] = LETTERS.flatMap((letter) => ([-1, 0, 1] as const).map((accidental) => ({ letter, accidental })));
const SHORT = { perfect: 'J', major: 'M', minor: 'm', augmented: 'A', diminished: 'd' };
const short = (list: keyof typeof INTERVAL_LISTS) =>
  INTERVAL_LISTS[list].map((i) => `${i.number}${SHORT[i.quality]}`).join(' ');

describe('the state of the tab Intervalos', () => {
  it('the three lists, as in the specification: 4A and 5d in two of them', () => {
    expect(short('main')).toBe('1J 2m 2M 3m 3M 4J 4A 5d 5J 6m 6M 7m 7M 8J');
    expect(short('altered')).toBe('1A 2d 2A 3d 3A 4d 4A 5d 5A 6d 6A 7d 7A 8d 8A');
    expect(short('compound')).toBe('9m 9M 9A 10m 10M 11J 11A 12d 12J 12A 13m 13M 14m 14M 15J');
  });

  it('another name keeps the sign when the interval can be written from it: some sign always can', () => {
    let changed = 0;
    for (const interval of WIDE_INTERVALS) {
      for (const from of NOTES.filter((n) => canStartFrom(n, interval))) {
        for (const letter of LETTERS) {
          const next = chooseFromLetter({ from, interval, list: 'main' }, letter);
          expect(arrivalFrom(next.from, interval)).toBeDefined();
          if (next.from.accidental !== from.accidental) changed++;
        }
      }
    }
    expect(changed).toBeGreaterThan(0);
    const missing = WIDE_INTERVALS.flatMap((i) => NOTES.filter((n) => !canStartFrom(n, i)));
    expect(missing).toHaveLength(33);
  });

  it('the staff has room for every note, the same up to the octave and the same past it', () => {
    for (const interval of WIDE_INTERVALS) {
      for (const from of NOTES.filter((n) => canStartFrom(n, interval))) {
        const state = { from, interval, list: 'main' } as const;
        const steps = notesOf(state).map((n) => staffPosition(n, 'treble').step);
        expect(ledgerLinesAbove(state)).toBe(interval.number > 8 ? 5 : 1);
        expect(Math.floor((Math.max(...steps) - 8) / 2)).toBeLessThanOrEqual(ledgerLinesAbove(state));
        expect(Math.min(...steps)).toBeGreaterThanOrEqual(-2);
      }
    }
  });

  it('on the staff, a bequadro only in the augmented uníssono from a note with a bemol: 7 cases', () => {
    const withSign = WIDE_INTERVALS.flatMap((interval) =>
      NOTES.filter((n) => canStartFrom(n, interval)).flatMap((from) => {
        const [departure, arrival] = writtenInOneBar(notesOf({ from, interval, list: 'main' }));
        expect(departure!.sign).toBeUndefined();
        if (!arrival!.sign) return [];
        return [`${interval.number}${SHORT[interval.quality]} ${from.letter}${from.accidental} ${arrival!.sign}`];
      }),
    );
    expect(withSign.sort()).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((letter) => `1A ${letter}-1 natural`));
  });

  it('the keyboard: up to the octave at most 9 white keys, past it at most 16, both notes on it', () => {
    const widest = { simple: 0, compound: 0 };
    for (const interval of WIDE_INTERVALS) {
      for (const from of NOTES.filter((n) => canStartFrom(n, interval))) {
        const { whiteKeys } = keysFor(notesOf({ from, interval, list: 'main' }));
        const kind = interval.number > 8 ? 'compound' : 'simple';
        widest[kind] = Math.max(widest[kind], whiteKeys);
      }
    }
    expect(widest).toEqual({ simple: 9, compound: 16 });
    const [low, high] = notesOf(CLEAN_INTERVALS);
    expect(keysFor([low, high])).toMatchObject({ whiteKeys: 8 });
    expect(toScientificPitch(keysFor([{ note: { letter: 'C', accidental: 1 }, octave: 4 }]).first)).toBe('C4');
  });

  it('what is said about an interval', () => {
    const hint = (number: number, quality: Parameters<typeof findInterval>[0]['quality']) =>
      hintOf(findInterval({ number, quality }));
    expect(hint(1, 'perfect')).toEqual({ kind: 'unison' });
    expect(hint(3, 'major')).toEqual({ kind: 'count' });
    expect(hint(4, 'augmented')).toEqual({ kind: 'tritone' });
    expect(hint(5, 'diminished')).toEqual({ kind: 'tritone' });
    expect(hint(2, 'augmented')).toMatchObject({
      than: 'major',
      wider: true,
      soundsLike: { number: 3, quality: 'minor' },
    });
    expect(hint(2, 'diminished')).toMatchObject({ than: 'minor', wider: false, soundsLike: { number: 1 } });
    expect(hint(8, 'augmented')).toMatchObject({ than: 'perfect', soundsLike: { number: 9, quality: 'minor' } });
    expect(hint(15, 'perfect')).toMatchObject({ kind: 'compound', simple: { number: 8, quality: 'perfect' } });
    expect(hint(12, 'diminished')).toMatchObject({ kind: 'compound', simple: { number: 5, quality: 'diminished' } });
    for (const interval of WIDE_INTERVALS) expect(hintOf(interval)).toBeDefined();
  });

  it('"Limpar" only when something was chosen, also another list', () => {
    expect(isCleanIntervals(CLEAN_INTERVALS)).toBe(true);
    expect(isCleanIntervals({ ...CLEAN_INTERVALS, list: 'compound' })).toBe(false);
  });
});
