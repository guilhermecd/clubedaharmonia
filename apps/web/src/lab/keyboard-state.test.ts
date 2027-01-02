import { toScientificPitch } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import {
  CLEAN,
  STARTS,
  type KeyboardState,
  isClean,
  noteOfKey,
  startFrom,
  startOf,
  toggleKey,
  writtenNotes,
} from './keyboard-state';

const marked = (...keys: number[]): KeyboardState => ({ ...CLEAN, keys });

describe('the state of the tab Teclado', () => {
  it('a tap marks a key, in order of height, and another tap takes the mark off', () => {
    const state = [67, 60, 64].reduce(toggleKey, CLEAN);
    expect(state.keys).toEqual([60, 64, 67]);
    expect(toggleKey(state, 64).keys).toEqual([60, 67]);
  });

  it('at most six: a seventh changes nothing, one of the six still comes off', () => {
    const six = marked(60, 62, 64, 65, 67, 69);
    expect(toggleKey(six, 71)).toBe(six);
    expect(toggleKey(six, 69).keys).toHaveLength(5);
  });

  it('clean only with no key and with sharps, the way it opens', () => {
    expect(isClean(CLEAN)).toBe(true);
    expect(isClean(marked(60))).toBe(false);
    expect(isClean({ ...CLEAN, blackKeys: 'flat' })).toBe(false);
  });

  it('the starts are white keys of the keyboard, keep the sign chosen, and are told when built by hand', () => {
    expect(STARTS).toEqual({ close: [60, 62, 64], chord: [60, 64, 67], spread: [60, 67, 72] });
    expect(startFrom({ keys: [61], blackKeys: 'flat' }, 'spread')).toEqual({ keys: [60, 67, 72], blackKeys: 'flat' });
    expect(startOf([64, 60, 67].reduce(toggleKey, CLEAN))).toBe('chord');
    expect(startOf(marked(60, 64))).toBeUndefined();
  });

  it('every key is written by its name, never by its sound', () => {
    const names = (sign: KeyboardState['blackKeys']) =>
      Array.from({ length: 13 }, (_, i) => toScientificPitch(noteOfKey(60 + i, sign))).join(' ');
    expect(names('sharp')).toBe('C4 C#4 D4 D#4 E4 F4 F#4 G4 G#4 A4 A#4 B4 C5');
    expect(names('flat')).toBe('C4 Db4 D4 Eb4 E4 F4 Gb4 G4 Ab4 A4 Bb4 B4 C5');
  });

  it('after Ré♭, Ré needs its bequadro; Dó before Dó♯ and the Dó above do not', () => {
    const signs = (state: KeyboardState) => writtenNotes(state).map(({ sign }) => sign);
    expect(signs({ keys: [61, 62], blackKeys: 'flat' })).toEqual([undefined, 'natural']);
    expect(signs({ keys: [60, 61, 62, 72], blackKeys: 'sharp' })).toEqual([undefined, undefined, undefined, undefined]);
    expect(signs({ keys: [61, 64], blackKeys: 'flat' })).toEqual([undefined, undefined]);
  });
});
