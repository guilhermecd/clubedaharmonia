import { Note as TonalNote, Scale } from 'tonal';
import { describe, expect, it } from 'vitest';
import {
  type Accidental,
  type Letter,
  diatonicDistance,
  diatonicShift,
  ledgerLineOf,
  midiOf,
  nearestPitchedNote,
  nextInRegister,
  note,
  noteAtStep,
  parsePitchedNote,
  pitchedNote,
  samePitchedNote,
  samePlaceInOtherClef,
  staffPosition,
  stemDirection,
  stemOf,
  stemSide,
  toScientificPitch,
} from './index';

const p = parsePitchedNote;

describe('pitched notes', () => {
  it('parses scientific pitch, with text or unicode accidentals', () => {
    expect(p('C4')).toEqual({ note: { letter: 'C', accidental: 0 }, octave: 4 });
    expect(p('F#5')).toEqual(p('F♯5'));
    expect(p('Bb3').note.accidental).toBe(-1);
    expect(() => p('H4')).toThrow();
  });

  it('keeps the spelling: A♯4 and B♭4 are different notes with the same sound', () => {
    expect(samePitchedNote(p('A#4'), p('Bb4'))).toBe(false);
    expect(midiOf(p('A#4'))).toBe(midiOf(p('Bb4')));
  });

  it('counts diatonic steps by letter, not by sound', () => {
    expect(diatonicDistance(p('E4'), p('A4'))).toBe(3);
    expect(diatonicDistance(p('A4'), p('G4'))).toBe(-1);
    expect(diatonicDistance(p('B3'), p('C4'))).toBe(1);
    expect(diatonicDistance(p('E4'), p('F#4'))).toBe(1);
  });

  it('moves by diatonic steps across octaves', () => {
    expect(diatonicShift(p('E4'), 1)).toEqual(p('F4'));
    expect(diatonicShift(p('C4'), -1)).toEqual(p('B3'));
    expect(diatonicShift(p('G5'), 2)).toEqual(p('B5'));
    expect(diatonicShift(p('B4'), 1)).toEqual(p('C5'));
  });

  it('finds the octave of a name closest to a reference note', () => {
    expect(nearestPitchedNote(note('G'), p('A4'))).toEqual(p('G4'));
    expect(nearestPitchedNote(note('B'), p('C4'))).toEqual(p('B3'));
    expect(nearestPitchedNote(note('C'), p('A4'))).toEqual(p('C5'));
  });

  it('gives MIDI numbers and names for audio', () => {
    expect(midiOf(p('C4'))).toBe(60);
    expect(midiOf(p('A4'))).toBe(69);
    expect(toScientificPitch(p('F♯5'))).toBe('F#5');
    expect(toScientificPitch(p('Bb3'))).toBe('Bb3');
  });
});

describe('treble clef staff positions', () => {
  it('numbers lines and spaces from the bottom, as taught in Brazil', () => {
    expect(staffPosition(p('E4'))).toMatchObject({ kind: 'line', region: 'inside', number: 1 });
    expect(staffPosition(p('F4'))).toMatchObject({ kind: 'space', region: 'inside', number: 1 });
    expect(staffPosition(p('G4'))).toMatchObject({ kind: 'line', region: 'inside', number: 2 });
    expect(staffPosition(p('A4'))).toMatchObject({ kind: 'space', region: 'inside', number: 2 });
    expect(staffPosition(p('B4'))).toMatchObject({ kind: 'line', region: 'inside', number: 3 });
    expect(staffPosition(p('C5'))).toMatchObject({ kind: 'space', region: 'inside', number: 3 });
    expect(staffPosition(p('D5'))).toMatchObject({ kind: 'line', region: 'inside', number: 4 });
    expect(staffPosition(p('E5'))).toMatchObject({ kind: 'space', region: 'inside', number: 4 });
    expect(staffPosition(p('F5'))).toMatchObject({ kind: 'line', region: 'inside', number: 5 });
  });

  it('places notes outside the staff, with ledger lines', () => {
    expect(staffPosition(p('D4'))).toMatchObject({ kind: 'space', region: 'below', number: 0, ledgerLines: 0 });
    expect(staffPosition(p('C4'))).toMatchObject({ kind: 'line', region: 'below', number: 1, ledgerLines: 1 });
    expect(staffPosition(p('B3'))).toMatchObject({ kind: 'space', region: 'below', number: 1, ledgerLines: 1 });
    expect(staffPosition(p('A3'))).toMatchObject({ kind: 'line', region: 'below', number: 2, ledgerLines: 2 });
    expect(staffPosition(p('G5'))).toMatchObject({ kind: 'space', region: 'above', number: 0, ledgerLines: 0 });
    expect(staffPosition(p('A5'))).toMatchObject({ kind: 'line', region: 'above', number: 1, ledgerLines: 1 });
    expect(staffPosition(p('B5'))).toMatchObject({ kind: 'space', region: 'above', number: 1, ledgerLines: 1 });
  });

  it('agrees with Tonal.js from Dó4 to Sol5: one place per scale note, counted from the 1st line', () => {
    const names = Scale.rangeOf('C major')('C4', 'G5') as string[];
    expect(names).toHaveLength(12);
    const places = names.map((name, i) => {
      const position = staffPosition(p(name));
      expect(midiOf(p(name))).toBe(TonalNote.midi(name));
      expect(position.step).toBe(i - names.indexOf('E4'));
      return position.region === 'inside' ? `${position.kind} ${position.number}` : position.region;
    });
    expect(places).toEqual([
      ...['below', 'below', 'line 1', 'space 1', 'line 2', 'space 2', 'line 3'],
      ...['space 3', 'line 4', 'space 4', 'line 5', 'above'],
    ]);
  });

  it('ignores the accidental: C♯4 sits where C4 sits', () => {
    expect(staffPosition(p('C#4'))).toEqual(staffPosition(p('C4')));
  });

  it('uses G2 as the bottom line of the bass clef', () => {
    expect(staffPosition(p('G2'), 'bass')).toMatchObject({ kind: 'line', number: 1 });
    expect(staffPosition(p('C4'), 'bass')).toMatchObject({ kind: 'line', region: 'above', number: 1 });
  });
});

describe('bass clef, ledger lines and stems (T4)', () => {
  it('names every place from Dó2 to Mi4 as Tonal does', () => {
    const scale = Scale.rangeOf('C major')('C2', 'E4');
    expect(scale).toHaveLength(17);
    scale.forEach((name, i) => {
      // Dó2 sits 4 steps under the bottom line
      expect(toScientificPitch(noteAtStep(i - 4, 'bass'))).toBe(name);
      expect(staffPosition(p(name!), 'bass').step).toBe(i - 4);
      expect(midiOf(p(name!))).toBe(TonalNote.midi(name!));
    });
  });

  it('Sol2 is the 1st line, Fá3 the 4th and Lá3 the 5th', () => {
    const line = (name: string) => staffPosition(p(name), 'bass');
    expect(line('G2')).toMatchObject({ kind: 'line', region: 'inside', number: 1 });
    expect(line('F3')).toMatchObject({ kind: 'line', region: 'inside', number: 4 });
    expect(line('A3')).toMatchObject({ kind: 'line', region: 'inside', number: 5 });
  });

  it('counts ledger lines from the staff, in both clefs', () => {
    const at = (name: string, clef: 'treble' | 'bass') => ledgerLineOf(p(name), clef);
    expect(at('C4', 'treble')).toEqual({ side: 'below', number: 1 });
    expect(at('A3', 'treble')).toEqual({ side: 'below', number: 2 });
    expect(at('A5', 'treble')).toEqual({ side: 'above', number: 1 });
    expect(at('C6', 'treble')).toEqual({ side: 'above', number: 2 });
    expect(at('C4', 'bass')).toEqual({ side: 'above', number: 1 });
    expect(at('E4', 'bass')).toEqual({ side: 'above', number: 2 });
    expect(at('E2', 'bass')).toEqual({ side: 'below', number: 1 });
    expect(at('C2', 'bass')).toEqual({ side: 'below', number: 2 });
    for (const none of ['B5', 'G5', 'B4', 'D4', 'B3']) expect(at(none, 'treble')).toBeUndefined();
  });

  it('the same place has another name in the other clef', () => {
    expect(samePlaceInOtherClef(p('D3'), 'bass')).toEqual(p('B4'));
    expect(samePlaceInOtherClef(p('B4'), 'treble')).toEqual(p('D3'));
  });

  it('the stem goes up below the 3rd line, down above it, either way on it', () => {
    expect(['C4', 'A4', 'B4', 'C5', 'A5'].map((n) => stemDirection(p(n), 'treble'))).toEqual([
      'up',
      'up',
      'either',
      'down',
      'down',
    ]);
    expect(stemDirection(p('D3'), 'bass')).toBe('either');
    expect([stemSide('up'), stemSide('down')]).toEqual(['right', 'left']);
    expect(stemOf(p('E4'), 'treble')).toEqual({ direction: 'up', side: 'right' });
    expect(stemOf(p('F5'), 'treble')).toEqual({ direction: 'down', side: 'left' });
  });
});

describe('nextInRegister: a name put in the register of a line, by the letters', () => {
  const at = (letter: Letter, octave: number, accidental: Accidental = 0) => pitchedNote(letter, octave, accidental);
  const n = (letter: Letter, accidental: Accidental = 0) => ({ letter, accidental });

  it('going up, the nearest note with that letter above: after Si4, Dó is Dó5 (never Dó4)', () => {
    expect(nextInRegister(at('B', 4), n('C'), 'up')).toEqual(at('C', 5));
    expect(nextInRegister(at('G', 4), n('A'), 'up')).toEqual(at('A', 4));
    expect(nextInRegister(at('E', 5), n('F', 1), 'up')).toEqual(at('F', 5, 1));
  });

  it('going down, the nearest below: after Dó5, Si is Si4; after Fá4, Mi♭ is Mi♭4', () => {
    expect(nextInRegister(at('C', 5), n('B'), 'down')).toEqual(at('B', 4));
    expect(nextInRegister(at('F', 4), n('E', -1), 'down')).toEqual(at('E', 4, -1));
    expect(nextInRegister(at('D', 4), n('C', 1), 'down')).toEqual(at('C', 4, 1));
  });

  it('the octave follows the spelling, not the sound: Si♯ after Si4 is Si♯5; Dó♭ after Si4 is Dó♭5', () => {
    expect(nextInRegister(at('B', 4), n('B', 1), 'up')).toEqual(at('B', 5, 1));
    expect(nextInRegister(at('B', 4), n('C', -1), 'up')).toEqual(at('C', 5, -1));
    expect(nextInRegister(at('C', 5), n('C', -1), 'down')).toEqual(at('C', 4, -1));
  });
});
