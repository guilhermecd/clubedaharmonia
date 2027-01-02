/**
 * The chords of the Laboratório. What is expected comes from the tables of
 * `docs/laboratorio/ESPECIFICACAO.md`, written by hand here, and from `tonal`; never from the code tested.
 */
import { Note as TonalNote } from 'tonal';
import { describe, expect, it } from 'vitest';
import {
  type BuiltChord,
  type ChordBase,
  type ChordDegree,
  type ChordOption,
  type ChordSelection,
  type ChordType,
  CHORD_TYPES,
  bassRole,
  buildChord,
  builtChordDegrees,
  builtChordName,
  builtChordSuffix,
  builtChordTones,
  builtChordVoicing,
  formatBuiltChordSymbol,
  formatChordSymbol,
  isBuiltChord,
  midiOf,
  noteToText,
  parseNote,
  tidyBass,
  tidyChord,
  toScientificPitch,
  toggleOption,
  unavailableChord,
  unavailableOption,
} from './index';

const C = parseNote('C');
const ROOTS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'].flatMap((letter) => [`${letter}b`, letter, `${letter}#`]);

const chord = (base: ChordBase, ...options: ChordOption[]): BuiltChord =>
  options.reduce<BuiltChord>(toggleOption, {
    base,
    seventh: null,
    ninth: null,
    eleventh: null,
    thirteenth: null,
  });

/** The interval of each degree in the names of `tonal`. */
const TONAL: Record<ChordDegree, string> = {
  '1': '1P',
  '2': '2M',
  b3: '3m',
  '3': '3M',
  '4': '4P',
  b5: '5d',
  '5': '5P',
  '#5': '5A',
  '6': '6M',
  bb7: '7d',
  b7: '7m',
  '7': '7M',
  b9: '9m',
  '9': '9M',
  '#9': '9A',
  '11': '11P',
  '#11': '11A',
  b13: '13m',
  '13': '13M',
};

/** What is out, from the table of the specification ("Indisponível na V1"). */
const OUT: [ChordBase, ChordOption][] = [
  ['diminished', '6'],
  ['sus2', '9'],
  ['minor', '#9'],
  ['diminished', '#9'],
  ['sus4', '11'],
  ['diminished', '#11'],
  ['augmented', 'b13'],
];
const BASES: Record<ChordBase, ChordDegree[]> = {
  major: ['1', '3', '5'],
  minor: ['1', 'b3', '5'],
  diminished: ['1', 'b3', 'b5'],
  augmented: ['1', '3', '#5'],
  sus4: ['1', '4', '5'],
  sus2: ['1', '2', '5'],
};
const BASE_NAMES = Object.keys(BASES) as ChordBase[];
const OPTIONS: ChordOption[] = ['6', 'bb7', 'b7', '7', 'b9', '9', '#9', '11', '#11', 'b13', '13'];

const SELECTIONS: ChordSelection[] = BASE_NAMES.flatMap((base) =>
  ([null, '6', 'bb7', 'b7', '7'] as const).flatMap((seventh) =>
    ([null, 'b9', '9', '#9', 'b9#9'] as const).flatMap((ninth) =>
      ([null, '11', '#11'] as const).flatMap((eleventh) =>
        ([null, 'b13', '13'] as const).map((thirteenth) => ({ base, seventh, ninth, eleventh, thirteenth })),
      ),
    ),
  ),
);
const ninths = ({ ninth }: ChordSelection): ChordOption[] =>
  ninth === 'b9#9' ? ['b9', '#9'] : ninth === null ? [] : [ninth];
const optionsOf = (s: ChordSelection) => [s.seventh, ...ninths(s), s.eleventh, s.thirteenth].filter((o) => o !== null);
/** The rules again, read from the specification. */
const allowed = (s: ChordSelection) =>
  optionsOf(s).every((o) => !OUT.some(([base, option]) => base === s.base && option === o)) &&
  (s.seventh !== 'bb7' || s.base === 'diminished') &&
  !(s.thirteenth === '13' && (s.seventh === '6' || s.seventh === 'bb7'));
const CHORDS = SELECTIONS.filter(isBuiltChord);

/** Every chord on every root with the notes `tonal` gives; undefined when one needs three signs. */
const heard = new Map(
  ROOTS.flatMap((root) =>
    (Object.keys(TONAL) as ChordDegree[]).map((d) => [`${root} ${d}`, TonalNote.transpose(`${root}4`, TONAL[d])]),
  ),
);
const tonalNotes = (root: string, c: BuiltChord): string[] | undefined => {
  const notes = [...BASES[c.base], ...optionsOf(c)].map((d) => heard.get(`${root} ${d}`)!);
  return notes.some((n) => /###|bbb/.test(n)) ? undefined : notes;
};

describe('what goes together', () => {
  it('has the 677 chords of the specification, of up to 8 notes', () => {
    expect(SELECTIONS.filter((s) => isBuiltChord(s) !== allowed(s))).toEqual([]);
    expect(CHORDS).toHaveLength(677);
    expect(Math.max(...CHORDS.map((c) => builtChordDegrees(c).length))).toBe(8);
  });

  it('says why an option is out with a code, line by line of the table', () => {
    const why = (base: ChordBase, option: ChordOption, ...others: ChordOption[]) =>
      unavailableOption(C, chord(base, ...others), option);
    expect(why('diminished', '6')).toEqual({ code: 'sameSound', tone: 'bb7' });
    expect(why('sus2', '9')).toEqual({ code: 'sameNote', tone: '2' });
    expect(why('minor', '#9')).toEqual({ code: 'sameSound', tone: 'b3' });
    expect(why('diminished', '#9')).toEqual({ code: 'sameSound', tone: 'b3' });
    expect(why('sus4', '11')).toEqual({ code: 'sameNote', tone: '4' });
    expect(why('diminished', '#11')).toEqual({ code: 'sameSound', tone: 'b5' });
    expect(why('augmented', 'b13')).toEqual({ code: 'sameSound', tone: '#5' });
    expect(why('major', '13', '6')).toEqual({ code: 'sameNote', tone: '6' });
    expect(why('diminished', '13', 'bb7')).toEqual({ code: 'sameSound', tone: 'bb7' });
    for (const base of BASE_NAMES.filter((b) => b !== 'diminished')) {
      expect(why(base, 'bb7')).toEqual({ code: 'diminishedOnly' });
    }
    expect(why('diminished', 'bb7')).toBeUndefined();
    expect(why('major', '13')).toBeUndefined();
  });

  it('leaves every other option open on Dó', () => {
    const out = BASE_NAMES.flatMap((base) =>
      OPTIONS.filter((option) => unavailableOption(C, chord(base), option)).map((option) => [base, option]),
    );
    const expected = BASE_NAMES.flatMap((base) =>
      OPTIONS.filter(
        (option) => OUT.some(([b, o]) => b === base && o === option) || (option === 'bb7' && base !== 'diminished'),
      ).map((option) => [base, option]),
    );
    expect(out).toEqual(expected);
  });

  it('is out when a note would need three signs', () => {
    expect(unavailableOption(parseNote('B#'), chord('major'), '#9')).toEqual({ code: 'tooManySigns' });
    expect(unavailableChord(parseNote('Fb'), chord('diminished', 'bb7'))).toEqual({ code: 'tooManySigns' });
    expect(unavailableChord(C, chord('diminished', 'bb7'))).toBeUndefined();
  });

  it('tidies any selection into a chord, and leaves a good one alone', () => {
    expect(SELECTIONS.filter((s) => !allowed(tidyChord(s)))).toEqual([]);
    expect(CHORDS.filter((c) => JSON.stringify(tidyChord(c)) !== JSON.stringify(c))).toEqual([]);
  });

  it('a new base or seventh takes out only what no longer fits', () => {
    const full = chord('major', 'b7', 'b9', '#9', '#11', '13');
    expect(builtChordDegrees(tidyChord({ ...full, base: 'minor' }))).toEqual(['1', 'b3', '5', 'b7', 'b9', '#11', '13']);
    expect(builtChordDegrees(toggleOption(full, '6'))).toEqual(['1', '3', '5', '6', 'b9', '#9', '#11']);
    expect(builtChordDegrees(tidyChord({ ...chord('diminished', 'bb7'), base: 'major' }))).toEqual(['1', '3', '5']);
  });

  it('a tension takes the place of its own kind, except ♭9 and ♯9, which may be together', () => {
    const after = (...taps: ChordOption[]) => builtChordDegrees(chord('major', ...taps)).slice(3);
    expect(after('11', '#11')).toEqual(['#11']);
    expect(after('13', 'b13')).toEqual(['b13']);
    expect(after('b7', '7')).toEqual(['7']);
    expect(after('7', '7')).toEqual([]);
    expect(after('b9', '#9')).toEqual(['b9', '#9']);
    expect(after('b9', '#9', '9')).toEqual(['9']);
    expect(after('9', 'b9')).toEqual(['b9']);
    expect(after('b9', '#9', 'b9')).toEqual(['#9']);
    expect(after('b9', '#9', '#9')).toEqual(['b9']);
    expect(after('9', '9')).toEqual([]);
  });
});

describe('notes', () => {
  it('spells every chord on the 21 roots, with no sound twice', () => {
    const wrong: string[] = [];
    let writable = 0;
    for (const root of ROOTS) {
      for (const c of CHORDS) {
        const expected = tonalNotes(root, c);
        const tones = builtChordTones(parseNote(root), c);
        if (expected) writable++;
        const names = tones?.map((t) => toScientificPitch(t.pitch));
        if (names?.join() !== expected?.join()) wrong.push(`${root} ${builtChordSuffix(c)}`);
        else if (tones) {
          const midis = tones.map((t) => midiOf(t.pitch));
          if (midis.some((m, i) => m !== TonalNote.midi(expected![i]!)))
            wrong.push(`${root} ${builtChordSuffix(c)} midi`);
          if (new Set(midis.map((m) => m % 12)).size < midis.length) wrong.push(`${root} ${builtChordSuffix(c)} twice`);
        }
      }
    }
    expect(wrong).toEqual([]);
    expect(writable).toBe(13694);
  });

  it('has the same notes as the 14 types of the games', () => {
    const SAME: Record<ChordType, BuiltChord> = {
      major: chord('major'),
      minor: chord('minor'),
      dim: chord('diminished'),
      aug: chord('augmented'),
      '7M': chord('major', '7'),
      '7': chord('major', 'b7'),
      m7: chord('minor', 'b7'),
      m7b5: chord('diminished', 'b7'),
      '6': chord('major', '6'),
      m6: chord('minor', '6'),
      dim7: chord('diminished', 'bb7'),
      m7M: chord('minor', '7'),
      '7M#5': chord('augmented', '7'),
      '7sus4': chord('sus4', 'b7'),
    };
    for (const type of Object.keys(CHORD_TYPES) as ChordType[]) {
      const notes = builtChordTones(C, SAME[type])!.map((t) => noteToText(t.pitch.note));
      expect(notes, type).toEqual(buildChord(C, type).tones.map((t) => noteToText(t.note)));
    }
    // the symbols are the same too, but for the three the Laboratório writes its own way
    const different = (Object.keys(SAME) as ChordType[])
      .map((type) => [formatChordSymbol(buildChord(C, type)), formatBuiltChordSymbol(C, SAME[type])])
      .filter(([games, lab]) => games !== lab);
    expect(different).toEqual([
      ['C°', 'Cm(♭5)'],
      ['C+', 'C(♯5)'],
      ['C°7', 'C°'],
    ]);
  });
});

describe('symbol and name', () => {
  it.each<[string, BuiltChord, string | undefined, ChordDegree[]]>([
    ['C', chord('major'), 'major', []],
    ['Cm', chord('minor'), 'minor', []],
    ['Cm(♭5)', chord('diminished'), 'minor', ['b5']],
    ['Cm7(♭5)', chord('diminished', 'b7'), 'halfDiminished', []],
    ['C°', chord('diminished', 'bb7'), 'diminished', []],
    ['C(♯5)', chord('augmented'), undefined, ['#5']],
    ['C7(4)', chord('sus4', 'b7'), undefined, ['4', 'b7']],
    ['C7M', chord('major', '7'), undefined, ['7']],
    ['Cm(7M)', chord('minor', '7'), 'minor', ['7']],
    ['C(add9)', chord('major', '9'), undefined, ['9']],
    ['C7(♭9,♭13)', chord('major', 'b7', 'b9', 'b13'), undefined, ['b7', 'b9', 'b13']],
    ['C7M(9)', chord('major', '7', '9'), undefined, ['7', '9']],
    // the rules that were only in the prototype
    ['C4', chord('sus4'), undefined, ['4']],
    ['C2', chord('sus2'), undefined, ['2']],
    ['C6', chord('major', '6'), undefined, ['6']],
    ['C6(9)', chord('major', '6', '9'), undefined, ['6', '9']],
    ['C7M(2)', chord('sus2', '7'), undefined, ['2', '7']],
    ['C4(add9)', chord('sus4', '9'), undefined, ['4', '9']],
    ['C(add9,13)', chord('major', '9', '13'), undefined, ['9', '13']],
    ['C(♯5,add9)', chord('augmented', '9'), undefined, ['#5', '9']],
    ['Cm(7M,♭5)', chord('diminished', '7'), 'minor', ['b5', '7']],
    ['C°(9)', chord('diminished', 'bb7', '9'), 'diminished', ['9']],
    ['C7(♭9,♯9)', chord('major', 'b7', 'b9', '#9'), undefined, ['b7', 'b9', '#9']],
  ])('%s', (symbol, c, quality, extras) => {
    expect(formatBuiltChordSymbol(C, c)).toBe(symbol);
    expect(builtChordName(c)).toEqual({ quality, extras });
  });

  it('writes the bass after a slash, unless it is the root', () => {
    expect(formatBuiltChordSymbol(C, chord('major', '7', '9'), '3')).toBe('C7M(9)/E');
    expect(formatBuiltChordSymbol(C, chord('major', '7', '9'), '1')).toBe('C7M(9)');
    expect(formatBuiltChordSymbol(C, chord('diminished', 'bb7'), 'bb7')).toBe('C°/B♭♭');
    expect(formatBuiltChordSymbol(parseNote('G#'), chord('major', '7'), '7')).toBe('G♯7M/F×');
    expect(() => formatBuiltChordSymbol(C, chord('major'), 'b7')).toThrow();
  });

  it('gives one symbol and one name to each chord', () => {
    expect(new Set(CHORDS.map(builtChordSuffix)).size).toBe(677);
    expect(new Set(CHORDS.map((c) => JSON.stringify(builtChordName(c)))).size).toBe(677);
  });

  it('gives the same symbol whatever the order of the taps', () => {
    const wrong = CHORDS.filter((c) => {
      const taps = optionsOf(c);
      return [taps, [...taps].reverse(), [...taps.slice(1), ...taps.slice(0, 1)]].some(
        (order) => builtChordSuffix(chord(c.base, ...order)) !== builtChordSuffix(c),
      );
    });
    expect(wrong).toEqual([]);
  });

  it('C6 and Am7 have the same notes and are two chords', () => {
    const names = (root: string, c: BuiltChord) =>
      builtChordTones(parseNote(root), c)!
        .map((t) => noteToText(t.pitch.note))
        .sort();
    expect(names('C', chord('major', '6'))).toEqual(names('A', chord('minor', 'b7')));
    expect(names('C', chord('minor', '6'))).toEqual(names('A', chord('diminished', 'b7')));
  });
});

describe('bass', () => {
  const played = (root: string, c: BuiltChord, bass?: ChordDegree) =>
    builtChordVoicing(parseNote(root), c, bass)
      ?.map((t) => toScientificPitch(t.pitch))
      .join(' ');

  it('says an inversion by number only when there is no doubt', () => {
    const inversion = (number: number) => ({ kind: 'inversion', number });
    const component = (number: number) => ({ kind: 'component', number });
    const ninth = chord('major', 'b7', '9');
    expect(bassRole(ninth, '1')).toEqual({ kind: 'root' });
    expect(bassRole(ninth, '3')).toEqual(inversion(1));
    expect(bassRole(chord('minor'), 'b3')).toEqual(inversion(1));
    expect(bassRole(ninth, '5')).toEqual(inversion(2));
    expect(bassRole(chord('diminished'), 'b5')).toEqual(inversion(2));
    expect(bassRole(chord('augmented'), '#5')).toEqual(inversion(2));
    expect(bassRole(ninth, 'b7')).toEqual(inversion(3));
    expect(bassRole(chord('major', '7'), '7')).toEqual(inversion(3));
    expect(bassRole(chord('diminished', 'bb7'), 'bb7')).toEqual(inversion(3));
    expect(bassRole(ninth, '9')).toEqual(inversion(4));
    expect(bassRole(chord('major', 'b7', 'b9'), 'b9')).toEqual(inversion(4));
    expect(bassRole(chord('major', '7', '#9'), '#9')).toEqual(inversion(4));
    expect(bassRole(chord('major', '9'), '9')).toEqual(component(9));
    expect(bassRole(chord('major', '6', '9'), '9')).toEqual(component(9));
    expect(bassRole(chord('major', '6'), '6')).toEqual(component(6));
    expect(bassRole(chord('sus4'), '4')).toEqual(component(4));
    expect(bassRole(chord('sus2'), '2')).toEqual(component(2));
    expect(bassRole(chord('major', 'b7', '#11'), '#11')).toEqual(component(11));
    expect(bassRole(chord('major', 'b7', 'b13'), 'b13')).toEqual(component(13));
  });

  it('turns the notes of the first octave and keeps the tensions on top', () => {
    expect(played('C', chord('major'))).toBe('C4 E4 G4');
    expect(played('C', chord('major'), '3')).toBe('E4 G4 C5');
    expect(played('C', chord('major', '7', '9'))).toBe('C4 E4 G4 B4 D5');
    expect(played('C', chord('major', 'b7', '13'), 'b7')).toBe('Bb3 C4 E4 G4 A4');
    expect(played('C', chord('major', 'b9', '13'), 'b9')).toBe('Db3 C4 E4 G4 A5');
  });

  it('goes to the octave with fewer ledger lines; on a tie, stays in the original one', () => {
    // the line of Dó4 is free
    expect(played('C', chord('major'))).toBe('C4 E4 G4');
    // 1 line as it is, 1 an octave below: stays
    expect(played('C', chord('major', '13'), '5')).toBe('G4 C5 E5 A5');
    // 1 as it is, none an octave above: goes up
    expect(played('C', chord('major', '13'), '13')).toBe('A4 C5 E5 G5');
    // 1 as it is, none an octave below: goes down
    expect(played('C', chord('major', 'b7', 'b13'), 'b7')).toBe('Bb3 C4 E4 G4 Ab4');
  });

  it('keeps the bass when the new chord has it, or goes back to the root', () => {
    expect(tidyBass(chord('major'), '5')).toBe('5');
    expect(tidyBass(chord('minor'), '3')).toBe('1');
    expect(() => builtChordVoicing(C, chord('minor'), '3')).toThrow();
    expect(builtChordVoicing(parseNote('Fb'), chord('diminished', 'bb7'))).toBeUndefined();
  });

  it('is the lowest note in every chord, on every root, with every bass, in the octave of the rule', () => {
    const wrong: string[] = [];
    const LETTER = 'CDEFGAB';
    /** Ledger lines on the treble clef, counted here from the name: Mi4 is step 0, Fá5 step 8. */
    const lines = (names: readonly string[], octaves: number) => {
      const steps = names.map((n) => LETTER.indexOf(n[0]!) + 7 * (Number(n.at(-1)) + octaves - 4) - 2);
      const above = Math.max(0, Math.floor((Math.max(...steps) - 8) / 2));
      const below = Math.max(0, Math.floor(-Math.min(...steps) / 2));
      return above + Math.max(0, below - 1);
    };
    let count = 0;
    let onlyOthersTie = 0;
    let lowest = 127;
    let highest = 0;
    for (const root of ROOTS) {
      const note = parseNote(root);
      for (const c of CHORDS) {
        const expected = tonalNotes(root, c);
        if (!expected) continue;
        const classes = expected.map((n) => TonalNote.pitchClass(n)).sort();
        for (const bass of [...BASES[c.base], ...optionsOf(c)]) {
          count++;
          const voicing = builtChordVoicing(note, c, bass)!;
          const names = voicing.map((t) => toScientificPitch(t.pitch));
          const midis = names.map((n) => TonalNote.midi(n)!);
          const id = `${root}${builtChordSuffix(c)}/${bass}`;
          lowest = Math.min(lowest, midis[0]!);
          highest = Math.max(highest, midis.at(-1)!);
          if (
            voicing[0]!.degree !== bass ||
            TonalNote.pitchClass(names[0]!) !== TonalNote.pitchClass(heard.get(`${root} ${bass}`)!)
          )
            wrong.push(`${id}: bass`);
          if (midis.some((m, i) => i > 0 && m <= midis[i - 1]!)) wrong.push(`${id}: order`);
          if (
            names
              .map((n) => TonalNote.pitchClass(n))
              .sort()
              .join() !== classes.join()
          )
            wrong.push(`${id}: notes`);

          // the root starts on octave 4, and turns up one when a note of the first octave is in the bass
          const turned = bass !== '1' && !/9|1[13]/.test(bass);
          const from = (turned ? 5 : 4) - voicing.find((t) => t.degree === '1')!.pitch.octave;
          const [stay, down, up] = [0, -1, 1].map((k) => lines(names, from + k)) as [number, number, number];
          const best = Math.min(stay, down, up);
          if (stay !== best && down === up) onlyOthersTie++;
          const shift = stay === best ? 0 : down === best ? -1 : 1;
          if (-from !== shift) wrong.push(`${id}: octave`);
        }
      }
    }
    expect(wrong.slice(0, 10)).toEqual([]);
    expect(count).toBe(80180);
    // the last part of the rule (the one below, when the original is not in the tie) never comes up
    expect(onlyOthersTie).toBe(0);
    // Si2 (a Dó♭3) to Sol6
    expect([lowest, highest]).toEqual([47, 91]);
  });
});
