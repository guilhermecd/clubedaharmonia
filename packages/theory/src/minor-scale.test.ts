import { describe, expect, it } from 'vitest';
import {
  belongsToMode,
  classOf,
  classSemitones,
  degreeNoteOf,
  intervalOf,
  midiOf,
  MINOR_FORMS,
  minorKeySignature,
  minorSteps,
  type Note,
  parsePitchedNote,
  type PitchedNote,
  relativeMajorOf,
  relativeMinorOf,
  scaleNotesOf,
  scaleOfMode,
  stepsOf,
} from './index';

const text = (n: Note) => `${n.letter}${n.accidental > 0 ? '#'.repeat(n.accidental) : 'b'.repeat(-n.accidental)}`;
const names = (run: readonly PitchedNote[]) => run.map((p) => text(p.note)).join(' ');

/** The sheet's nominal catalog, written by hand (never from the code that is being checked). */
const CATALOG: Readonly<Record<string, { relative: string; key: string; forms: readonly [string, string, string] }>> = {
  A3: { relative: 'C', key: '', forms: ['A B C D E F G A', 'A B C D E F G# A', 'A B C D E F# G# A'] },
  E4: { relative: 'G', key: 'F#', forms: ['E F# G A B C D E', 'E F# G A B C D# E', 'E F# G A B C# D# E'] },
  B3: {
    relative: 'D',
    key: 'F# C#',
    forms: ['B C# D E F# G A B', 'B C# D E F# G A# B', 'B C# D E F# G# A# B'],
  },
  D4: { relative: 'F', key: 'Bb', forms: ['D E F G A Bb C D', 'D E F G A Bb C# D', 'D E F G A B C# D'] },
  G4: { relative: 'Bb', key: 'Bb Eb', forms: ['G A Bb C D Eb F G', 'G A Bb C D Eb F# G', 'G A Bb C D E F# G'] },
  'F#4': {
    relative: 'A',
    key: 'F# C# G#',
    forms: ['F# G# A B C# D E F#', 'F# G# A B C# D E# F#', 'F# G# A B C# D# E# F#'],
  },
  C4: { relative: 'Eb', key: 'Bb Eb Ab', forms: ['C D Eb F G Ab Bb C', 'C D Eb F G Ab B C', 'C D Eb F G A B C'] },
};

describe('minor scales', () => {
  it.each(Object.entries(CATALOG))('%s: the three forms of the sheet, going up and down', (tonic, { forms }) => {
    const low = parsePitchedNote(tonic);
    const high = { ...low, octave: low.octave + 1 };
    MINOR_FORMS.forEach((form, i) => {
      expect(names(scaleOfMode(low, form))).toBe(forms[i]);
      // the classical melodic scale goes down as the natural one
      const down = form === 'melodic' ? forms[0] : forms[i]!;
      expect(names(scaleOfMode(high, form, 'down'))).toBe(down.split(' ').reverse().join(' '));
      expect(stepsOf(scaleOfMode(low, form))).toEqual([...minorSteps(form)]);
      expect(stepsOf(scaleOfMode(high, form, 'down')).map((s) => -s)).toEqual([...minorSteps(form, 'down')]);
    });
  });

  it('the steps are the ones of the sheet', () => {
    expect(minorSteps('natural')).toEqual([2, 1, 2, 2, 1, 2, 2]);
    expect(minorSteps('natural', 'down')).toEqual([2, 2, 1, 2, 2, 1, 2]);
    expect(minorSteps('harmonic')).toEqual([2, 1, 2, 2, 1, 3, 1]);
    expect(minorSteps('harmonic', 'down')).toEqual([1, 3, 1, 2, 2, 1, 2]);
    expect(minorSteps('melodic')).toEqual([2, 1, 2, 2, 2, 2, 1]);
    expect(minorSteps('melodic', 'down')).toEqual(minorSteps('natural', 'down'));
  });

  it.each(Object.entries(CATALOG))('%s: its relative and its key signature', (tonic, { relative, key }) => {
    const minor = parsePitchedNote(tonic).note;
    expect(text(relativeMajorOf(minor))).toBe(relative);
    expect(text(relativeMinorOf(relativeMajorOf(minor)))).toBe(text(minor));
    expect(minorKeySignature(minor).map(text).join(' ')).toBe(key);
  });

  it('the intervals from the tonic are the ones of the sheet', () => {
    const wanted = {
      natural: ['perfect', 'major', 'minor', 'perfect', 'perfect', 'minor', 'minor', 'perfect'],
      harmonic: ['perfect', 'major', 'minor', 'perfect', 'perfect', 'minor', 'major', 'perfect'],
      melodic: ['perfect', 'major', 'minor', 'perfect', 'perfect', 'major', 'major', 'perfect'],
      major: ['perfect', 'major', 'major', 'perfect', 'perfect', 'major', 'major', 'perfect'],
    } as const;
    for (const tonic of Object.keys(CATALOG).map(parsePitchedNote)) {
      for (const [mode, qualities] of Object.entries(wanted)) {
        const run = scaleOfMode(tonic, mode as keyof typeof wanted);
        expect(run.map((n) => intervalOf(tonic, n)?.quality)).toEqual(qualities);
      }
    }
  });

  it('6 to 7 of the harmonic form is an augmented second, never a minor third', () => {
    for (const tonic of Object.keys(CATALOG).map(parsePitchedNote)) {
      const run = scaleOfMode(tonic, 'harmonic');
      const wide = intervalOf(run[5]!, run[6]!)!;
      expect(wide).toEqual(classOf(2, 3));
      expect(classSemitones(wide)).toBe(3);
      expect(midiOf(run[7]!) - midiOf(run[6]!)).toBe(1);
    }
  });

  it('belonging and degrees go by the name and the direction', () => {
    const d = parsePitchedNote('D4').note;
    const b = parsePitchedNote('B4').note;
    const bFlat = parsePitchedNote('Bb4').note;
    expect(belongsToMode(d, 'melodic', b)).toBe(true);
    expect(belongsToMode(d, 'melodic', b, 'down')).toBe(false);
    expect(belongsToMode(d, 'melodic', bFlat, 'down')).toBe(true);
    expect(belongsToMode(d, 'harmonic', parsePitchedNote('Db4').note)).toBe(false);
    expect(text(degreeNoteOf(d, 'harmonic', 7))).toBe('C#');
    expect(text(degreeNoteOf(d, 'harmonic', 8))).toBe('D');
    expect(scaleNotesOf(d, 'minor')).toEqual(scaleNotesOf(d, 'natural'));
    expect(() => degreeNoteOf(d, 'natural', 9)).toThrow();
  });
});
