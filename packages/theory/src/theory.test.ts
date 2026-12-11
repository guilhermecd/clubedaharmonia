import { describe, expect, it } from 'vitest';
import {
  COMMON_ROOTS,
  TRIADS,
  type ChordType,
  areEnharmonic,
  buildChord,
  buildScale,
  degreeBetween,
  degreeQuality,
  findChordTone,
  formatChordSymbol,
  formatDegree,
  formatNote,
  formatNoteDual,
  harmonicField,
  hasUsualSpelling,
  keySignature,
  keysUpTo,
  noteToText,
  parseChordSymbol,
  parseNote,
  romanNumeral,
  sameNote,
  walkCircle,
} from './index';

const n = parseNote;
const chordNotes = (root: string, type: ChordType) =>
  buildChord(n(root), type)
    .tones.map((t) => noteToText(t.note))
    .join(' ');
const scale = (tonic: string, type: Parameters<typeof buildScale>[1]) =>
  buildScale(n(tonic), type)
    .map((s) => noteToText(s.note))
    .join(' ');

describe('notes', () => {
  it('parses notes in text and in unicode', () => {
    expect(n('F#')).toEqual({ letter: 'F', accidental: 1 });
    expect(n('B♭')).toEqual({ letter: 'B', accidental: -1 });
    expect(n('Ebb')).toEqual({ letter: 'E', accidental: -2 });
  });

  it('A♯ and B♭ sound the same but are not the same note', () => {
    expect(sameNote(n('A#'), n('Bb'))).toBe(false);
    expect(areEnharmonic(n('A#'), n('Bb'))).toBe(true);
  });

  it('rejects invalid notes', () => {
    expect(() => n('H')).toThrow();
    expect(() => n('C###')).toThrow();
  });
});

describe('intervals and degrees', () => {
  it('the minor third of C is E♭, not D♯', () => {
    expect(degreeBetween(n('C'), n('Eb'))).toBe('b3');
    expect(degreeBetween(n('C'), n('D#'))).toBe('#2');
  });

  it('the ♭7 of F♯7 is E', () => {
    expect(degreeBetween(n('F#'), n('E'))).toBe('b7');
  });

  it('perfect, diminished and augmented fifth', () => {
    expect(degreeBetween(n('B'), n('F'))).toBe('b5');
    expect(degreeBetween(n('C'), n('G#'))).toBe('#5');
    expect(degreeBetween(n('Bb'), n('F'))).toBe('5');
  });

  it('classifies the quality of degrees', () => {
    expect(degreeQuality('5')).toBe('perfect');
    expect(degreeQuality('b3')).toBe('minor');
    expect(degreeQuality('b5')).toBe('diminished');
    expect(degreeQuality('bb7')).toBe('diminished');
    expect(degreeQuality('#5')).toBe('augmented');
  });
});

describe('chords', () => {
  it('builds triads with the right spelling', () => {
    expect(chordNotes('Eb', 'major')).toBe('Eb G Bb');
    expect(chordNotes('D', 'aug')).toBe('D F# A#');
    expect(chordNotes('B', 'dim')).toBe('B D F');
    expect(chordNotes('C#', 'minor')).toBe('C# E G#');
  });

  it('builds four-note chords with the right spelling', () => {
    expect(chordNotes('F#', '7')).toBe('F# A# C# E');
    expect(chordNotes('C', '7M')).toBe('C E G B');
    expect(chordNotes('F#', 'm7b5')).toBe('F# A C E');
    expect(chordNotes('C', 'dim7')).toBe('C Eb Gb Bbb');
    expect(chordNotes('Gb', '7')).toBe('Gb Bb Db Fb');
    expect(chordNotes('C', '6')).toBe('C E G A');
  });

  it('E♭ major has B♭ as its fifth, not A♯', () => {
    const eb = buildChord(n('Eb'), 'major');
    expect(findChordTone(eb, n('Bb'))?.degree).toBe('5');
    expect(findChordTone(eb, n('A#'))).toBeUndefined();
  });

  it('tells usual spellings from odd ones', () => {
    expect(hasUsualSpelling(buildChord(n('Db'), '7'))).toBe(true); // C♭ as ♭7
    expect(hasUsualSpelling(buildChord(n('F#'), '7M'))).toBe(true); // E♯ as 7
    expect(hasUsualSpelling(buildChord(n('C'), 'dim7'))).toBe(true); // B𝄫 as 𝄫7
    expect(hasUsualSpelling(buildChord(n('Db'), 'minor'))).toBe(false); // would need F♭
    expect(hasUsualSpelling(buildChord(n('C#'), 'major'))).toBe(false); // would need E♯ as third
    expect(hasUsualSpelling(buildChord(n('Eb'), 'dim7'))).toBe(false); // would need B𝄫 as ♭5
  });

  it('keeps the same chord pool as the Acordei prototype', () => {
    const count = (types: readonly ChordType[]) =>
      COMMON_ROOTS.flatMap((root) => types.map((type) => buildChord(n(root), type))).filter(hasUsualSpelling).length;
    expect(count(['major', 'minor'])).toBe(25);
    expect(count(TRIADS)).toBe(45);
    expect(count(['7M', '7', 'm7', 'm7b5'])).toBe(49);
    expect(count(['7M', '7', 'm7', 'm7b5', '6', 'm6', 'dim7'])).toBe(84);
  });
});

describe('chord symbols', () => {
  it('writes in Brazilian and American style', () => {
    const chord = buildChord(n('F#'), 'm7b5');
    expect(formatChordSymbol(chord)).toBe('F♯m7(♭5)');
    expect(formatChordSymbol(chord, { symbols: 'text' })).toBe('F#m7(b5)');
    expect(formatChordSymbol(chord, { style: 'american', symbols: 'text' })).toBe('F#m7b5');
    expect(formatChordSymbol(buildChord(n('Bb'), '7M'), { style: 'american' })).toBe('B♭maj7');
    expect(formatChordSymbol(buildChord(n('Bb'), '7M'))).toBe('B♭7M');
  });

  it('reads chord symbols in many styles', () => {
    expect(parseChordSymbol('F#m7(b5)').type).toBe('m7b5');
    expect(parseChordSymbol('F♯m7♭5').type).toBe('m7b5');
    expect(parseChordSymbol('Gø').type).toBe('m7b5');
    expect(parseChordSymbol('Cmaj7').type).toBe('7M');
    expect(parseChordSymbol('Bb7M').type).toBe('7M');
    expect(parseChordSymbol('C°7').type).toBe('dim7');
    expect(parseChordSymbol('G7(4)').type).toBe('7sus4');
    expect(parseChordSymbol('A').type).toBe('major');
    expect(noteToText(parseChordSymbol('Ebm7').root)).toBe('Eb');
  });

  it('rejects unknown chord symbols', () => {
    expect(() => parseChordSymbol('Cxyz')).toThrow();
  });
});

describe('scales', () => {
  it('builds major scales with the right spelling', () => {
    expect(scale('Eb', 'major')).toBe('Eb F G Ab Bb C D');
    expect(scale('F#', 'major')).toBe('F# G# A# B C# D# E#');
  });

  it('builds the minor scales', () => {
    expect(scale('A', 'naturalMinor')).toBe('A B C D E F G');
    expect(scale('A', 'harmonicMinor')).toBe('A B C D E F G#');
    expect(scale('A', 'melodicMinor')).toBe('A B C D E F# G#');
  });

  it('builds modes', () => {
    expect(scale('D', 'dorian')).toBe('D E F G A B C');
    expect(scale('F', 'lydian')).toBe('F G A B C D E');
  });
});

describe('harmonic field', () => {
  const symbols = (tonic: string, type: Parameters<typeof harmonicField>[1], size: 3 | 4) =>
    harmonicField(n(tonic), type, size)
      .map((d) => formatChordSymbol(d.chord, { symbols: 'text' }))
      .join(' ');
  const numerals = (tonic: string, type: Parameters<typeof harmonicField>[1], size: 3 | 4) =>
    harmonicField(n(tonic), type, size)
      .map((d) => romanNumeral(d, { symbols: 'text' }))
      .join(' ');

  it('C major in four-note chords', () => {
    expect(symbols('C', 'major', 4)).toBe('C7M Dm7 Em7 F7M G7 Am7 Bm7(b5)');
    expect(numerals('C', 'major', 4)).toBe('I7M IIm7 IIIm7 IV7M V7 VIm7 VIIm7(b5)');
  });

  it('E♭ major in triads', () => {
    expect(symbols('Eb', 'major', 3)).toBe('Eb Fm Gm Ab Bb Cm D°');
    expect(numerals('Eb', 'major', 3)).toBe('I IIm IIIm IV V VIm VII°');
  });

  it('A harmonic minor in four-note chords', () => {
    expect(symbols('A', 'harmonicMinor', 4)).toBe('Am(7M) Bm7(b5) C7M(#5) Dm7 E7 F7M G#°7');
    expect(numerals('A', 'harmonicMinor', 4)).toBe('Im(7M) IIm7(b5) bIII7M(#5) IVm7 V7 bVI7M VII°7');
  });

  it('A natural minor uses ♭III, ♭VI and ♭VII', () => {
    expect(numerals('A', 'naturalMinor', 4)).toBe('Im7 IIm7(b5) bIII7M IVm7 Vm7 bVI7M bVII7');
  });
});

describe('circle of fifths', () => {
  it('walks fifths and fourths', () => {
    expect(walkCircle(n('C'), 7).map(noteToText).join(' ')).toBe('C G D A E B F#');
    expect(walkCircle(n('C'), 7, 'fourths').map(noteToText).join(' ')).toBe('C F Bb Eb Ab Db Gb');
  });

  it('key signatures in the right order', () => {
    expect(keySignature(3).map(noteToText).join(' ')).toBe('F# C# G#');
    expect(keySignature(-2).map(noteToText).join(' ')).toBe('Bb Eb');
  });

  it('allowed keys by number of accidentals', () => {
    expect(
      keysUpTo(2)
        .map((k) => noteToText(k.tonic))
        .join(' '),
    ).toBe('Bb F C G D');
  });
});

describe('note names on screen', () => {
  it('letters, solfège and German', () => {
    expect(formatNote(n('F#'))).toBe('F♯');
    expect(formatNote(n('F#'), { naming: 'solfege' })).toBe('Fá♯');
    expect(formatNote(n('C'), { naming: 'solfege' })).toBe('Dó');
    expect(formatNote(n('B'), { naming: 'german' })).toBe('H');
    expect(formatNote(n('Bb'), { naming: 'german' })).toBe('B');
    expect(formatNote(n('F#'), { naming: 'german' })).toBe('Fis');
    expect(formatNote(n('Eb'), { naming: 'german' })).toBe('Es');
    expect(formatNote(n('Ab'), { naming: 'german' })).toBe('As');
    expect(formatNote(n('Db'), { naming: 'german' })).toBe('Des');
  });

  it('both names together for the early levels', () => {
    expect(formatNoteDual(n('C'))).toBe('Dó (C)');
    expect(formatNoteDual(n('Bb'))).toBe('Si♭ (B♭)');
  });

  it('degrees with symbols', () => {
    expect(formatDegree('b7')).toBe('♭7');
    expect(formatDegree('#5')).toBe('♯5');
    expect(formatDegree('bb7')).toBe('𝄫7');
  });
});
