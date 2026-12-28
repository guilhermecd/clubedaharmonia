import { describe, expect, it } from 'vitest';
import { areEnharmonicPitches } from './accidentals';
import {
  MAJOR_STEPS_DOWN,
  MAJOR_STEPS_UP,
  belongsToMajor,
  isMajorRun,
  majorDegreeNote,
  majorDegreeOf,
  majorScale,
  majorScaleNotes,
  stepsOf,
} from './major-scale';
import { LETTERS, letterIndex, note, parseNote, sameNote } from './notes';
import { type PitchedNote, midiOf, parsePitchedNote as p, toScientificPitch } from './staff';

const names = (run: readonly PitchedNote[]) => run.map(toScientificPitch).join(' ');

/** The five scales of T8 from the tonics of the sheet's treble examples (Dó4, Sol4, Ré4, Fá4, Si♭3). */
const T8 = ['C4', 'G4', 'D4', 'F4', 'Bb3'] as const;

describe('the five major scales of T8', () => {
  it("spell the sheet's bank exactly, from the tonic to its octave", () => {
    expect(names(majorScale(p('C4')))).toBe('C4 D4 E4 F4 G4 A4 B4 C5');
    expect(names(majorScale(p('G4')))).toBe('G4 A4 B4 C5 D5 E5 F#5 G5');
    expect(names(majorScale(p('D4')))).toBe('D4 E4 F#4 G4 A4 B4 C#5 D5');
    expect(names(majorScale(p('F4')))).toBe('F4 G4 A4 Bb4 C5 D5 E5 F5');
    expect(names(majorScale(p('Bb3')))).toBe('Bb3 C4 D4 Eb4 F4 G4 A4 Bb4');
  });

  it('Ré maior has Fá♯ and Dó♯, never Sol♭ or Ré♭; Fá maior has Si♭, never Lá♯', () => {
    const re = majorScaleNotes(note('D'));
    expect(re.some((n) => sameNote(n, parseNote('F#')))).toBe(true);
    expect(re.some((n) => sameNote(n, parseNote('Gb')))).toBe(false);
    expect(re.some((n) => sameNote(n, parseNote('Db')))).toBe(false);
    const fa = majorScaleNotes(note('F'));
    expect(fa.some((n) => sameNote(n, parseNote('Bb')))).toBe(true);
    expect(fa.some((n) => sameNote(n, parseNote('A#')))).toBe(false);
  });

  it.each(T8)('%s: seven letters in a row, each once, then the tonic again', (tonic) => {
    const run = majorScale(p(tonic));
    const letters = run.slice(0, 7).map((n) => n.note.letter);
    expect(new Set(letters).size).toBe(7);
    letters.forEach((l, i) => expect(letterIndex(l)).toBe((letterIndex(letters[0]!) + i) % 7));
    expect(run).toHaveLength(8);
    expect(run[7]!.note).toEqual(run[0]!.note);
    expect(midiOf(run[7]!) - midiOf(run[0]!)).toBe(12);
  });

  it.each(T8)('%s: T–T–ST–T–T–T–ST going up, ST–T–T–T–ST–T–T going down', (tonic) => {
    const up = majorScale(p(tonic));
    expect(stepsOf(up)).toEqual([...MAJOR_STEPS_UP]);
    const top = up[7]!;
    const down = majorScale(top, 'down');
    expect(down).toEqual([...up].reverse());
    expect(stepsOf(down).map((s) => -s)).toEqual([...MAJOR_STEPS_DOWN]);
    expect(isMajorRun(up)).toBe(true);
    expect(isMajorRun(down)).toBe(true);
  });

  it('the descending steps are the ascending ones reversed and both add to an octave', () => {
    expect([...MAJOR_STEPS_DOWN]).toEqual([...MAJOR_STEPS_UP].reverse());
    expect(MAJOR_STEPS_UP.reduce<number>((a, b) => a + b, 0)).toBe(12);
  });

  it('works on the bass clef tonics of the sheet (Dó3, Sol2, Ré3, Fá2, Si♭2)', () => {
    expect(names(majorScale(p('G2')))).toBe('G2 A2 B2 C3 D3 E3 F#3 G3');
    expect(names(majorScale(p('Bb2')))).toBe('Bb2 C3 D3 Eb3 F3 G3 A3 Bb3');
  });

  it('a run with a step changed is not major (Dó Ré Mi Fá♯…; Dó Ré Mi♭…)', () => {
    const run = majorScale(p('C4'));
    expect(isMajorRun(run.map((n, i) => (i === 3 ? p('F#4') : n)))).toBe(false);
    expect(isMajorRun(run.map((n, i) => (i === 2 ? p('Eb4') : n)))).toBe(false);
    expect(isMajorRun(run.slice(0, 7))).toBe(false);
  });
});

describe('degrees and belonging go by the name, not by the sound', () => {
  it('Lá is degree 6 of Dó maior; Fá♯ degree 7 of Sol maior and 3 of Ré maior', () => {
    expect(majorDegreeOf(note('C'), note('A'))).toBe(6);
    expect(majorDegreeOf(note('G'), parseNote('F#'))).toBe(7);
    expect(majorDegreeOf(note('D'), parseNote('F#'))).toBe(3);
  });

  it('an enharmonic spelling is not a degree (Sol♭ in Ré maior; Lá♯ in Fá maior)', () => {
    expect(areEnharmonicPitches(p('F#4'), p('Gb4'))).toBe(true);
    expect(majorDegreeOf(note('D'), parseNote('Gb'))).toBeUndefined();
    expect(belongsToMajor(note('F'), parseNote('A#'))).toBe(false);
    expect(belongsToMajor(note('F'), parseNote('Bb'))).toBe(true);
  });

  it('a degree gives its name; 8 is the tonic again', () => {
    expect(majorDegreeNote(note('B', -1), 4)).toEqual(note('E', -1));
    expect(majorDegreeNote(note('D'), 7)).toEqual(note('C', 1));
    expect(majorDegreeNote(note('G'), 8)).toEqual(note('G'));
    expect(() => majorDegreeNote(note('C'), 0)).toThrow();
  });

  it('every degree of every scale of T8 comes back to its own name', () => {
    for (const tonic of T8.map((t) => p(t).note)) {
      for (let d = 1; d <= 7; d++) expect(majorDegreeOf(tonic, majorDegreeNote(tonic, d))).toBe(d);
    }
  });

  it('no scale of T8 needs a double sign or a white-key alteration', () => {
    for (const tonic of T8.map((t) => p(t).note)) {
      for (const n of majorScaleNotes(tonic)) {
        expect(Math.abs(n.accidental)).toBeLessThanOrEqual(1);
        const white = (n.letter === 'E' || n.letter === 'B') && n.accidental === 1;
        const whiteFlat = (n.letter === 'F' || n.letter === 'C') && n.accidental === -1;
        expect(white || whiteFlat).toBe(false);
      }
    }
    expect(LETTERS).toHaveLength(7);
  });
});
