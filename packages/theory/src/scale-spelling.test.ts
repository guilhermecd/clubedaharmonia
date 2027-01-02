import { Note as TonalNote, Scale } from 'tonal';
import { describe, expect, it } from 'vitest';
import {
  type ScaleType,
  buildScale,
  isMode,
  modeInfo,
  noteToText,
  parseNote,
  parsePitchedNote,
  sameNote,
  scaleRun,
  scaleSpelling,
  toScientificPitch,
} from './index';

const TONICS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'].flatMap((letter) => [`${letter}b`, letter, `${letter}#`]);
const TONAL: Record<ScaleType, string> = {
  major: 'major',
  naturalMinor: 'minor',
  harmonicMinor: 'harmonic minor',
  melodicMinor: 'melodic minor',
  ionian: 'ionian',
  dorian: 'dorian',
  phrygian: 'phrygian',
  lydian: 'lydian',
  mixolydian: 'mixolydian',
  aeolian: 'aeolian',
  locrian: 'locrian',
};
const TYPES = Object.keys(TONAL) as ScaleType[];
const run = (tonic: string, type: ScaleType, direction?: 'up' | 'down') =>
  scaleRun(parsePitchedNote(tonic), type, direction).map(toScientificPitch).join(' ');
/** The eight notes going up by `tonal`, with octaves. */
const tonalRun = (tonic: string, type: string) => [
  ...Scale.get(`${tonic}4 ${type}`).notes,
  TonalNote.transpose(`${tonic}4`, '8P'),
];

describe('scales of the Laboratório', () => {
  it.each(TYPES)('%s: the eight notes going up and down, on the 21 tonics', (type) => {
    for (const tonic of TONICS) {
      expect(run(`${tonic}4`, type), tonic).toBe(tonalRun(tonic, TONAL[type]).join(' '));
      // going down the melodic minor is the natural one
      const down = type === 'melodicMinor' ? 'minor' : TONAL[type];
      expect(run(`${tonic}5`, type, 'down'), tonic).toBe(tonalRun(tonic, down).reverse().join(' '));
    }
  });

  it('the melodic minor, written by hand', () => {
    expect(run('A4', 'melodicMinor')).toBe('A4 B4 C5 D5 E5 F#5 G#5 A5');
    expect(run('A5', 'melodicMinor', 'down')).toBe('A5 G5 F5 E5 D5 C5 B4 A4');
    expect(run('G#4', 'harmonicMinor')).toBe('G#4 A#4 B4 C#5 D#5 E5 F##5 G#5');
    expect(run('G#5', 'harmonicMinor', 'down')).toBe('G#5 F##5 E5 D#5 C#5 B4 A#4 G#4');
  });
});

describe('spelling', () => {
  /** Less usual tonics and the one with the same keys, by hand. */
  const MINOR = 'Cb>B Db>C# E#>F Fb>E Gb>F# B#>C';
  it.each<[ScaleType, string]>([
    ['major', 'D#>Eb E#>F Fb>E G#>Ab A#>Bb B#>C'],
    ['naturalMinor', MINOR],
    ['harmonicMinor', MINOR],
    ['melodicMinor', MINOR],
    ['ionian', 'D#>Eb E#>F Fb>E G#>Ab A#>Bb B#>C'],
    ['dorian', 'Cb>B E#>F Fb>E Gb>F# A#>Bb B#>C'],
    ['phrygian', 'Cb>B Db>C# Fb>E Gb>F# Ab>G# B#>C'],
    ['lydian', 'C#>Db D#>Eb E#>F G#>Ab A#>Bb B#>C'],
    ['mixolydian', 'Cb>B D#>Eb E#>F Fb>E A#>Bb B#>C'],
    ['aeolian', MINOR],
    ['locrian', 'Cb>B Db>C# Eb>D# Fb>E Gb>F# Ab>G#'],
  ])('%s: 15 usual tonics, and where the other 6 go', (type, table) => {
    const found = TONICS.flatMap((tonic) => {
      const spelling = scaleSpelling(parseNote(tonic), type);
      return spelling.usual ? [] : [`${tonic}>${noteToText(spelling.equivalent)}`];
    });
    expect(found.sort()).toEqual(table.split(' ').sort());
  });

  const doubled = (tonic: string, type: ScaleType) => {
    const spelling = scaleSpelling(parseNote(tonic), type);
    return spelling.usual ? [] : spelling.doubled.map(noteToText);
  };

  it('tells the notes with a double sign', () => {
    expect(doubled('D#', 'major')).toEqual(['F##', 'C##']);
    expect(doubled('Db', 'harmonicMinor')).toEqual(['Bbb']);
    // only going down, as the natural
    expect(doubled('Db', 'melodicMinor')).toEqual(['Bbb']);
    expect(doubled('Cb', 'melodicMinor')).toEqual(['Ebb', 'Abb', 'Bbb']);
  });

  it('a harmonic or melodic minor with a double sharp of its own is usual: Sol♯, Ré♯ and Lá♯', () => {
    for (const tonic of ['G#', 'D#', 'A#']) {
      for (const type of ['harmonicMinor', 'melodicMinor'] as const) {
        expect(scaleSpelling(parseNote(tonic), type), `${tonic} ${type}`).toEqual({ usual: true });
      }
    }
  });

  it('a less usual scale always has a double sign to tell, and the same keys as its equivalent', () => {
    for (const type of TYPES) {
      for (const tonic of TONICS) {
        const spelling = scaleSpelling(parseNote(tonic), type);
        if (spelling.usual) continue;
        expect(spelling.doubled.length, `${tonic} ${type}`).toBeGreaterThan(0);
        const keys = (name: string) => Scale.get(`${name} ${TONAL[type]}`).notes.map((n) => TonalNote.chroma(n));
        expect(keys(noteToText(spelling.equivalent)), `${tonic} ${type}`).toEqual(keys(tonic));
      }
    }
  });
});

describe('modes', () => {
  it.each([
    ['ionian', [], 'D'],
    ['dorian', [6], 'C'],
    ['phrygian', [2], 'Bb'],
    ['lydian', [4], 'A'],
    ['mixolydian', [7], 'G'],
    ['aeolian', [], 'F'],
    ['locrian', [2, 5], 'Eb'],
  ] as const)('Ré %s: characteristic degrees %j, the notes of %s maior', (mode, characteristic, major) => {
    expect(modeInfo(parseNote('D'), mode)).toEqual({ characteristic, relativeMajor: parseNote(major) });
  });

  it('have the notes of the major scale told, on every usual tonic', () => {
    for (const mode of TYPES.filter(isMode)) {
      for (const tonic of TONICS.map(parseNote).filter((n) => scaleSpelling(n, mode).usual)) {
        const { relativeMajor } = modeInfo(tonic, mode);
        const major = Scale.get(`${noteToText(relativeMajor)} major`).notes;
        const notes = buildScale(tonic, mode).map(({ note }) => note);
        expect(notes.every((n) => major.some((m) => sameNote(parseNote(m), n)))).toBe(true);
        expect(notes).toHaveLength(major.length);
      }
    }
  });

  it('are seven of the eleven scales', () => {
    expect(TYPES.filter(isMode)).toHaveLength(7);
    expect(isMode('major')).toBe(false);
  });
});
