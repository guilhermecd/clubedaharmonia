import { describe, expect, it } from 'vitest';
import {
  type WrittenNote,
  accidentalOfSign,
  areEnharmonicPitches,
  distanceClass,
  naturalStep,
  pathKeys,
  pathStepsRight,
  semitoneKind,
  semitonesBetween,
  signOfAccidental,
  simpleSpellings,
  spellWithLetter,
} from './accidentals';
import { effectivePitches } from './key-signature';
import { LETTERS, type Letter } from './notes';
import { type PitchedNote, midiOf, parsePitchedNote as p, samePitchedNote, toScientificPitch } from './staff';

const names = (notes: readonly PitchedNote[]) => notes.map(toScientificPitch);

describe('signs printed before a note', () => {
  it('♯ raises, ♭ lowers, ♮ gives the natural, none gives nothing new', () => {
    expect(accidentalOfSign('sharp')).toBe(1);
    expect(accidentalOfSign('flat')).toBe(-1);
    expect(accidentalOfSign('natural')).toBe(0);
    expect(accidentalOfSign('none')).toBeUndefined();
    expect(signOfAccidental(1)).toBe('sharp');
    expect(signOfAccidental(-1)).toBe('flat');
    expect(signOfAccidental(0)).toBe('none');
    // no double signs in T7
    expect(() => signOfAccidental(2)).toThrow();
  });
});

describe('distance between pitches (12-TET)', () => {
  it('counts the steps from key to key, white and black, never the keys counted with both ends', () => {
    expect(semitonesBetween(p('E4'), p('F4'))).toBe(1);
    expect(semitonesBetween(p('B4'), p('C5'))).toBe(1);
    expect(semitonesBetween(p('C4'), p('D4'))).toBe(2);
    expect(semitonesBetween(p('D4'), p('C4'))).toBe(-2);
    // a tone is two steps whatever the colors in between
    expect(semitonesBetween(p('C#4'), p('D#4'))).toBe(2);
    expect(semitonesBetween(p('Eb4'), p('F4'))).toBe(2);
    expect(semitonesBetween(p('E4'), p('F#4'))).toBe(2);
  });

  it('the seven natural steps: Mi–Fá and Si–Dó are the semitones', () => {
    const steps = LETTERS.map((l) => naturalStep(l));
    expect(steps).toEqual([2, 2, 1, 2, 2, 2, 1]);
    // the same as measuring the natural notes going up, through the octave
    for (const letter of LETTERS) {
      const from = p(`${letter}4`);
      const index = LETTERS.indexOf(letter);
      const next = p(`${LETTERS[(index + 1) % 7]}${index === 6 ? 5 : 4}`);
      expect(semitonesBetween(from, next), letter).toBe(naturalStep(letter));
    }
  });

  it('classes 0, 1, 2 and more, the direction apart', () => {
    expect(distanceClass(0)).toBe('same');
    expect(distanceClass(1)).toBe('semitone');
    expect(distanceClass(-1)).toBe('semitone');
    expect(distanceClass(2)).toBe('tone');
    expect(distanceClass(-2)).toBe('tone');
    expect(distanceClass(3)).toBe('more');
    expect(distanceClass(-7)).toBe('more');
    // Fá♯–Sol♭ is the same pitch; Mi♯4–Fá♭4 is written going up and sounds one semitone down
    expect(distanceClass(semitonesBetween(p('F#4'), p('Gb4')))).toBe('same');
    expect(semitonesBetween(p('E#4'), p('Fb4'))).toBe(-1);
  });
});

describe('enharmonic spellings', () => {
  it('the same pitch with another spelling, including the white keys and the octave crossing', () => {
    expect(areEnharmonicPitches(p('C#4'), p('Db4'))).toBe(true);
    expect(areEnharmonicPitches(p('E#4'), p('F4'))).toBe(true);
    expect(areEnharmonicPitches(p('Fb4'), p('E4'))).toBe(true);
    // Si♯4 is Dó5, Dó♭4 is Si3: the octave of the sound changes, the written one does not
    expect(midiOf(p('B#4'))).toBe(72);
    expect(midiOf(p('Cb4'))).toBe(59);
    expect(areEnharmonicPitches(p('B#4'), p('C5'))).toBe(true);
    expect(areEnharmonicPitches(p('Cb4'), p('B3'))).toBe(true);
    // the same spelling is not a pair; the same class in another octave is not the same pitch
    expect(areEnharmonicPitches(p('C4'), p('C4'))).toBe(false);
    expect(areEnharmonicPitches(p('B#4'), p('C4'))).toBe(false);
    expect(areEnharmonicPitches(p('Cb4'), p('B4'))).toBe(false);
  });

  it('every key has its simple spellings, the natural first, never a double sign', () => {
    expect(names(simpleSpellings(60))).toEqual(['C4', 'B#3']);
    expect(names(simpleSpellings(61))).toEqual(['C#4', 'Db4']);
    expect(names(simpleSpellings(64))).toEqual(['E4', 'Fb4']);
    expect(names(simpleSpellings(65))).toEqual(['F4', 'E#4']);
    expect(names(simpleSpellings(59))).toEqual(['B3', 'Cb4']);
    expect(names(simpleSpellings(62))).toEqual(['D4']);
    for (let midi = 36; midi <= 84; midi++) {
      const spellings = simpleSpellings(midi);
      expect(spellings.length, String(midi)).toBeGreaterThanOrEqual(1);
      for (const s of spellings) {
        expect(midiOf(s)).toBe(midi);
        expect(Math.abs(s.note.accidental)).toBeLessThanOrEqual(1);
      }
    }
    expect(spellWithLetter(61, 'D')).toEqual(p('Db4'));
    expect(spellWithLetter(60, 'B')).toEqual(p('B#3'));
    expect(spellWithLetter(62, 'F' as Letter)).toBeUndefined();
  });
});

describe('chromatic and diatonic semitones (spelling, not sound)', () => {
  it('the letter stays: chromatic; it changes: diatonic; only when the distance is one semitone', () => {
    expect(semitoneKind(p('C4'), p('C#4'))).toBe('chromatic');
    expect(semitoneKind(p('Gb4'), p('G4'))).toBe('chromatic');
    expect(semitoneKind(p('A4'), p('Ab4'))).toBe('chromatic');
    expect(semitoneKind(p('C4'), p('Db4'))).toBe('diatonic');
    expect(semitoneKind(p('B4'), p('C5'))).toBe('diatonic');
    expect(semitoneKind(p('E4'), p('F4'))).toBe('diatonic');
    // the same pitch is never a semitone; a tone is not one either
    expect(semitoneKind(p('A#4'), p('Bb4'))).toBeUndefined();
    expect(semitoneKind(p('C#4'), p('Db4'))).toBeUndefined();
    expect(semitoneKind(p('C4'), p('D4'))).toBeUndefined();
  });
});

/** A bar of the catalog: "F4#" is Fá4 with ♯ printed, "F4" with no sign, "F4n" with ♮, "~F4" tied from the previous. */
const bar = (...notes: string[]): WrittenNote[] =>
  notes.map((text) => {
    const tied = text.startsWith('~');
    const body = tied ? text.slice(1) : text;
    const sign = body.endsWith('#')
      ? 'sharp'
      : body.endsWith('b') && body.length > 2
        ? 'flat'
        : body.endsWith('n')
          ? 'natural'
          : 'none';
    const place = sign === 'none' ? body : body.slice(0, -1);
    return {
      letter: place[0] as Letter,
      octave: Number(place.slice(1)),
      sign,
      ...(tied ? { tiedFromPrevious: true } : {}),
    };
  });
const sounds = (...bars: WrittenNote[][]) => names(effectivePitches(bars));

describe('accidentals in the bar (catalog K01–K10 of the sheet)', () => {
  it('K01: the sign holds for the same place in the bar; the bar line ends it', () => {
    expect(sounds(bar('F4#', 'F4'), bar('F4', 'F4'))).toEqual(['F#4', 'F#4', 'F4', 'F4']);
  });
  it('K02: the same name after another note still has it', () => {
    expect(sounds(bar('B4b', 'A4', 'B4', 'A4'), bar('B4', 'A4'))).toEqual(['Bb4', 'A4', 'Bb4', 'A4', 'B4', 'A4']);
  });
  it('K03: ♮ cancels, and the natural holds after it', () => {
    expect(sounds(bar('G4#', 'G4n', 'G4', 'A4'))).toEqual(['G#4', 'G4', 'G4', 'A4']);
  });
  it('K04: a new sign replaces the old one, never adds to it', () => {
    expect(sounds(bar('D4b', 'D4#', 'D4', 'E4'))).toEqual(['Db4', 'D#4', 'D#4', 'E4']);
  });
  it('K05: another octave is not touched', () => {
    expect(sounds(bar('F4#', 'F5', 'F4', 'F5'))).toEqual(['F#4', 'F5', 'F#4', 'F5']);
  });
  it('K06: bass clef, another octave and ♮', () => {
    expect(sounds(bar('E3b', 'E2', 'E3n', 'E3'))).toEqual(['Eb3', 'E2', 'E3', 'E3']);
  });
  it('K07: the tie keeps the sound across the bar; a new attack after it is natural', () => {
    expect(sounds(bar('F4#'), bar('~F4', 'F4'))).toEqual(['F#4', 'F#4', 'F4']);
  });
  it('K08: a new altered attack needs its sign again', () => {
    expect(sounds(bar('B3b'), bar('~B3', 'B3b'))).toEqual(['Bb3', 'Bb3', 'Bb3']);
  });
  it('K09: without a tie, the bar line ends the sign', () => {
    expect(sounds(bar('D4#'), bar('D4', 'D4'))).toEqual(['D#4', 'D4', 'D4']);
  });
  it('K10: a tie from a note that took the sign from the bar', () => {
    expect(sounds(bar('G3b', 'G3'), bar('~G3'))).toEqual(['Gb3', 'Gb3', 'Gb3']);
  });
  it('a tie joins only the same place, and the bank never prints a sign on a continuation', () => {
    expect(() => effectivePitches([bar('F4#'), bar('~G4')])).toThrow();
    expect(() => effectivePitches([bar('F4#'), bar('~F4n')])).toThrow();
    // an isolated card starts with no state
    expect(sounds(bar('A4'))).toEqual(['A4']);
  });
});

describe('paths of tones and semitones (Caminho das notas)', () => {
  /** Q01–Q16 of the sheet: start, steps, reference solution. */
  const CATALOG: [string, number[], string[]][] = [
    ['C4', [2, 1], ['D4', 'Eb4']],
    ['E4', [1, 2], ['F4', 'G4']],
    ['G4', [2, 2], ['A4', 'B4']],
    ['D4', [1, 1], ['Eb4', 'E4']],
    ['F4', [-1, -2], ['E4', 'D4']],
    ['B4', [-2, -1], ['A4', 'Ab4']],
    ['G4', [-2, -2], ['F4', 'Eb4']],
    ['Eb4', [-1, -1], ['D4', 'Db4']],
    ['C4', [2, 1, -1], ['D4', 'Eb4', 'D4']],
    ['G4', [-2, 1, -2], ['F4', 'F#4', 'E4']],
    ['E4', [1, 2, -1], ['F4', 'G4', 'F#4']],
    ['B4', [1, -2, -1], ['C5', 'Bb4', 'A4']],
    ['F4', [-1, 2, 1], ['E4', 'F#4', 'G4']],
    ['A4', [-2, -1, 2], ['G4', 'F#4', 'Ab4']],
    ['D4', [1, -2, 2], ['Eb4', 'Db4', 'Eb4']],
    ['C5', [-1, 2, -1], ['B4', 'C#5', 'C5']],
  ];
  it('each arrival is the next start: the solutions of Q01–Q16 are pitches', () => {
    for (const [start, steps, solution] of CATALOG) {
      expect(pathKeys(midiOf(p(start)), steps), start).toEqual(solution.map((s) => midiOf(p(s))));
    }
    expect(() => pathKeys(60, [2, 0])).toThrow();
  });

  it('a step is measured from the key chosen before, so one mistake does not hide the next right steps', () => {
    // Dó, T↑ ST↑ ST↓: Ré, Mi♭, Ré
    expect(pathStepsRight(60, [2, 1, -1], [62, 63, 62])).toEqual([true, true, true]);
    // started on a wrong key (Mi♭ instead of Ré), then the right steps from it
    expect(pathStepsRight(60, [2, 1, -1], [63, 64, 63])).toEqual([false, true, true]);
    // a key may come back (Q4), and an empty answer has no right step
    expect(pathStepsRight(60, [2, -2], [62, 60])).toEqual([true, true]);
    expect(pathStepsRight(60, [2, 1], [])).toEqual([false, false]);
  });

  it('the spelling of a pitch is not changed by the octave', () => {
    // Si♯4 written in octave 4, heard in octave 5: the spelling keeps its written octave
    const sharpB = p('B#4');
    expect(samePitchedNote(sharpB, p('C5'))).toBe(false);
    expect(midiOf(sharpB)).toBe(midiOf(p('C5')));
  });
});
