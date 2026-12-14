import { Note as TonalNote, Scale } from 'tonal';
import { describe, expect, it } from 'vitest';
import {
  LETTERS,
  blackKeyGroup,
  groupKeys,
  isBlackKey,
  keyboard,
  midiOf,
  nextLetter,
  parsePitchedNote,
  previousLetter,
  whiteKeyNote,
} from './index';

describe('circle of the seven names', () => {
  // Tonal.js (MIT), only in the tests: the C major scale gives the order of the white keys
  const tonalOrder = Scale.get('C major').notes;

  it('matches the order of Tonal.js, going round both ways', () => {
    expect(tonalOrder).toEqual([...LETTERS]);
    LETTERS.forEach((letter, i) => {
      expect(nextLetter(letter)).toBe(tonalOrder[(i + 1) % 7]);
      expect(previousLetter(letter)).toBe(tonalOrder[(i + 6) % 7]);
    });
  });

  it('after Si comes Dó again; before Dó comes Si', () => {
    expect(nextLetter('B')).toBe('C');
    expect(previousLetter('C')).toBe('B');
    expect(nextLetter('E', 2)).toBe('G');
    expect(nextLetter('D', -3)).toBe('A');
  });
});

describe('keyboard', () => {
  it('one octave from Dó: 7 white keys and 5 black ones, groups of 2 and 3', () => {
    const keys = keyboard(parsePitchedNote('C4'), 7);
    expect(keys.filter((k) => k.color === 'white').map((k) => k.note?.note.letter)).toEqual([...LETTERS]);
    expect(keys.filter((k) => k.color === 'black').map((k) => k.group?.size)).toEqual([2, 2, 3, 3, 3]);
    expect(keys[0]!.midi).toBe(60);
    expect(keys.at(-1)!.midi).toBe(71);
  });

  it('can start on any white key and never ends on a black key', () => {
    const keys = keyboard(parsePitchedNote('F3'), 7);
    expect(keys.filter((k) => k.color === 'white').map((k) => `${k.note?.note.letter}${k.note?.octave}`)).toEqual([
      'F3',
      'G3',
      'A3',
      'B3',
      'C4',
      'D4',
      'E4',
    ]);
    expect(keys.at(-1)!.color).toBe('white');
    expect(keys.filter((k) => k.color === 'black')).toHaveLength(5);
  });

  it('two octaves: 14 white keys', () => {
    const keys = keyboard(parsePitchedNote('C4'), 14);
    expect(keys.filter((k) => k.color === 'white')).toHaveLength(14);
    expect(keys.at(-1)!.note).toEqual(parsePitchedNote('B5'));
  });

  it('the sound of each white key matches Tonal.js', () => {
    for (const key of keyboard(parsePitchedNote('C3'), 21)) {
      if (key.color === 'black') continue;
      const name = `${key.note!.note.letter}${key.note!.octave}`;
      expect(key.midi).toBe(TonalNote.midi(name));
      expect(midiOf(key.note!)).toBe(key.midi);
    }
  });

  it('black keys have no name, only a group', () => {
    expect(isBlackKey(61)).toBe(true);
    expect(whiteKeyNote(61)).toBeUndefined();
    expect(blackKeyGroup(61)).toEqual({ size: 2, octave: 4 });
    expect(blackKeyGroup(66)).toEqual({ size: 3, octave: 4 });
    expect(blackKeyGroup(60)).toBeUndefined();
    expect(groupKeys({ size: 3, octave: 4 })).toEqual([66, 68, 70]);
  });
});
