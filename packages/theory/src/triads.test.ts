import { describe, expect, it } from 'vitest';
import {
  buildChord,
  CHORD_MARKS,
  closedTriad,
  formatChordSymbol,
  formatTriadSymbol,
  inCatalog,
  type Inversion,
  invertedNotes,
  isAmbiguousMark,
  midiOf,
  noteToText,
  openTriad,
  OTHER_MARKS,
  parseNote,
  qualityOfMark,
  toScientificPitch,
  TRIAD_CATALOG,
  TRIAD_QUALITIES,
  triadNotes,
  triadOf,
  type TriadQuality,
  triadSemitones,
  triadSymbol,
} from './index';

/** The catalog of the sheet (`docs/trilha/T12-triades-e-cifras/FICHA.md`), written by hand. */
const SHEET: Readonly<Record<string, string>> = {
  C: 'C E G',
  Cm: 'C Eb G',
  'Cm(b5)': 'C Eb Gb',
  'C(#5)': 'C E G#',
  D: 'D F# A',
  Dm: 'D F A',
  'Dm(b5)': 'D F Ab',
  'D(#5)': 'D F# A#',
  E: 'E G# B',
  Em: 'E G B',
  'Em(b5)': 'E G Bb',
  'E(#5)': 'E G# B#',
  F: 'F A C',
  Fm: 'F Ab C',
  'Fm(b5)': 'F Ab Cb',
  'F(#5)': 'F A C#',
  G: 'G B D',
  Gm: 'G Bb D',
  'Gm(b5)': 'G Bb Db',
  'G(#5)': 'G B D#',
  A: 'A C# E',
  Am: 'A C E',
  'Am(b5)': 'A C Eb',
  'A(#5)': 'A C# E#',
  B: 'B D# F#',
  Bm: 'B D F#',
  'Bm(b5)': 'B D F',
  Bb: 'Bb D F',
  Bbm: 'Bb Db F',
  'Bbm(b5)': 'Bb Db Fb',
  'Bb(#5)': 'Bb D F#',
  Eb: 'Eb G Bb',
  Ebm: 'Eb Gb Bb',
  'Eb(#5)': 'Eb G B',
};
const text = (triad: { root: ReturnType<typeof parseNote>; quality: TriadQuality }) =>
  triadNotes(triad).map(noteToText).join(' ');

describe('triads', () => {
  it('has the 34 triads of the sheet, with its symbols and spellings', () => {
    const catalog = Object.fromEntries(TRIAD_CATALOG.map((t) => [formatTriadSymbol(triadSymbol(t), 'text'), text(t)]));
    expect(catalog).toEqual(SHEET);
    expect(inCatalog({ root: parseNote('B'), quality: 'aug' })).toBe(false);
    expect(inCatalog({ root: parseNote('Eb'), quality: 'dim' })).toBe(false);
  });

  it('keeps the distances of each quality', () => {
    const distances = { major: [4, 7], minor: [3, 7], dim: [3, 6], aug: [4, 8] };
    for (const quality of TRIAD_QUALITIES) expect(triadSemitones(quality)).toEqual(distances[quality]);
    for (const t of TRIAD_CATALOG) {
      const [root, third, fifth] = closedTriad(t, 0, 4).map(midiOf) as [number, number, number];
      expect([third - root, fifth - root]).toEqual(distances[t.quality]);
    }
  });

  it('puts each note above the one before, whatever the bass', () => {
    const c = { root: parseNote('C'), quality: 'major' } as const;
    const names = (inversion: Inversion) => closedTriad(c, inversion, 4).map(toScientificPitch).join(' ');
    expect([names(0), names(1), names(2)]).toEqual(['C4 E4 G4', 'E4 G4 C5', 'G4 C5 E5']);
    expect(openTriad(c, 0, 4).map(toScientificPitch)).toEqual(['C4', 'G4', 'E5']);
    // Si♯ is above Sol♯, although its key is the Dó of the next octave
    const e = { root: parseNote('E'), quality: 'aug' } as const;
    expect(closedTriad(e, 0, 4).map(toScientificPitch)).toEqual(['E4', 'G#4', 'B#4']);
    for (const t of TRIAD_CATALOG)
      for (const inversion of [0, 1, 2] as const) {
        for (const notes of [closedTriad(t, inversion, 3), openTriad(t, inversion, 3)]) {
          const keys = notes.map(midiOf);
          expect(keys).toEqual([...keys].sort((a, b) => a - b));
          expect(notes[0]!.note).toEqual(invertedNotes(t, inversion)[0]);
        }
        const keys = closedTriad(t, inversion, 3).map(midiOf);
        expect(keys[2]! - keys[0]!).toBeLessThan(12);
      }
  });

  it('reads the root from the spelling, never from the lowest note', () => {
    const read = (names: string) => triadOf(names.split(' ').map(parseNote));
    expect(read('G C E')).toEqual({ root: parseNote('C'), quality: 'major', inversion: 2 });
    expect(read('F Ab D')).toEqual({ root: parseNote('D'), quality: 'dim', inversion: 1 });
    // one sound, three roots: the spelling alone tells them apart
    expect(read('C E G#')).toMatchObject({ root: parseNote('C'), quality: 'aug', inversion: 0 });
    expect(read('C E Ab')).toMatchObject({ root: parseNote('Ab'), quality: 'aug', inversion: 1 });
    expect(read('C D G')).toBeUndefined();
    expect(read('C D# G')).toBeUndefined();
    for (const t of TRIAD_CATALOG)
      for (const inversion of [0, 1, 2] as const) {
        const [bass, a, b] = invertedNotes(t, inversion);
        expect(triadOf([bass, a, b])).toEqual({ ...t, inversion });
        expect(triadOf([bass, b, a])).toEqual({ ...t, inversion });
      }
  });

  it('writes the symbols of the trail, and the others only when asked', () => {
    const c = parseNote('C');
    expect(formatTriadSymbol(triadSymbol({ root: c, quality: 'major' }, 1))).toBe('C/E');
    expect(formatTriadSymbol(triadSymbol({ root: c, quality: 'major' }, 0))).toBe('C');
    expect(formatTriadSymbol(triadSymbol({ root: parseNote('Bb'), quality: 'dim' }))).toBe('B♭m(♭5)');
    const others = CHORD_MARKS.slice(4).map((mark) => formatTriadSymbol({ root: c, mark }));
    expect(others).toEqual(['Cmaj', 'CM', 'Cmin', 'C−', 'C°', 'Cdim', 'C+', 'Caug', 'Caum']);
    expect(CHORD_MARKS.filter(isAmbiguousMark)).toEqual(['degree', 'dim']);
    for (const q of TRIAD_QUALITIES) for (const mark of OTHER_MARKS[q]) expect(qualityOfMark(mark)).toBe(q);
    // the symbols of the other games stay as they were
    expect(formatChordSymbol(buildChord(c, 'dim'))).toBe('C°');
    expect(formatChordSymbol(buildChord(c, 'aug'))).toBe('C+');
  });
});
