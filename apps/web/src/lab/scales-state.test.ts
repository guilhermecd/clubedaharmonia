import { LETTERS, type Note, midiOf, sameNote, toScientificPitch } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import {
  CLEAN_SCALES,
  SCALE_FAMILIES,
  type ScalesState,
  askScale,
  backToMode,
  chooseTonicLetter,
  compareWithMajor,
  isCleanScales,
  isUsualScale,
  openFamily,
  ownDegrees,
  seeEquivalent,
  shownNotes,
  stepsBetween,
} from './scales-state';

const note = (letter: Note['letter'], accidental: Note['accidental'] = 0): Note => ({ letter, accidental });
const showing = (tonic: Note, type: ScalesState['type'], family: ScalesState['family'] = 'basic'): ScalesState => ({
  tonic,
  type,
  family,
});
const TYPES = [...SCALE_FAMILIES.basic, ...SCALE_FAMILIES.modes];
const TONICS = LETTERS.flatMap((letter) => ([-1, 0, 1] as const).map((a) => note(letter, a)));
const USUAL = TYPES.flatMap((type) => TONICS.map((tonic) => ({ tonic, type }))).filter(isUsualScale);

describe('the state of the tab Escalas', () => {
  it('another name keeps the sign when the scale is usual, or takes ♮, then ♭', () => {
    expect(chooseTonicLetter(showing(note('F', 1), 'major'), 'C').tonic).toEqual(note('C', 1));
    expect(chooseTonicLetter(showing(note('F', 1), 'major'), 'D').tonic).toEqual(note('D'));
    expect(chooseTonicLetter(showing(note('B', -1), 'naturalMinor'), 'F').tonic).toEqual(note('F'));
  });

  it('whatever name and type, the scale on the screen is a usual one', () => {
    for (const scale of USUAL) {
      for (const letter of LETTERS) {
        const next = chooseTonicLetter({ ...scale, family: 'basic' }, letter);
        expect(next.tonic.letter).toBe(letter);
        expect(isUsualScale(next)).toBe(true);
      }
    }
  });

  it('a less usual one is explained, not shown; its equivalent is one tap away', () => {
    const asked = askScale(showing(note('D'), 'major'), { tonic: note('D', 1), type: 'major' }, 'sign');
    expect(asked).toMatchObject({ tonic: note('D'), type: 'major' });
    expect(asked.aside).toMatchObject({
      kind: 'lessUsual',
      where: 'sign',
      doubled: [note('F', 2), note('C', 2)],
      equivalent: note('E', -1),
    });
    if (asked.aside?.kind !== 'lessUsual') throw new Error('no explanation');
    expect(seeEquivalent(asked.aside)).toEqual(showing(note('E', -1), 'major'));
    // the next choice takes the explanation away
    expect(chooseTonicLetter(asked, 'G').aside).toBeUndefined();
    expect(openFamily(asked, 'modes').aside).toBeUndefined();
  });

  it('a mode compared with its major scale comes back as it was; any other choice ends the comparison', () => {
    const dorian = showing(note('D'), 'dorian', 'modes');
    const compared = compareWithMajor(dorian);
    expect(compared).toMatchObject({ ...showing(note('C'), 'major'), aside: { kind: 'comparing' } });
    if (compared.aside?.kind !== 'comparing') throw new Error('not comparing');
    expect(backToMode(compared.aside)).toEqual(dorian);
    expect(askScale(compared, { tonic: note('G'), type: 'major' }, 'sign').aside).toBeUndefined();
    expect(compareWithMajor(showing(note('C'), 'major'))).toEqual(showing(note('C'), 'major'));
  });

  it('opening the other list does not change the scale, and "Limpar" closes it', () => {
    const opened = openFamily(CLEAN_SCALES, 'modes');
    expect(opened).toMatchObject({ tonic: note('C'), type: 'major', family: 'modes' });
    expect(isCleanScales(opened)).toBe(false);
    expect(isCleanScales(CLEAN_SCALES)).toBe(true);
  });

  it('every usual scale: eight notes from the lowest, the tonic at both ends, never past Dó6', () => {
    expect(USUAL).toHaveLength(165);
    for (const scale of USUAL) {
      for (const down of [false, true]) {
        const notes = shownNotes(scale, down);
        const midis = notes.map(midiOf);
        expect(notes).toHaveLength(8);
        expect(sameNote(notes[0]!.note, scale.tonic) && sameNote(notes[7]!.note, scale.tonic)).toBe(true);
        expect(midis).toEqual([...midis].sort((a, b) => a - b));
        expect(midis[7]! - midis[0]!).toBe(12);
        expect(midis[7]).toBeLessThanOrEqual(84);
        // where the steps go, and that they fill the octave
        const size = { semitone: 1, tone: 2, toneAndHalf: 3 };
        expect(stepsBetween(notes).reduce((sum, step) => sum + size[step], 0)).toBe(12);
      }
    }
  });

  it('the melodic minor shows the natural one while it goes down, and only then', () => {
    const scale = { tonic: note('A'), type: 'melodicMinor' } as const;
    expect(shownNotes(scale, false).map(toScientificPitch).join(' ')).toBe('A4 B4 C5 D5 E5 F#5 G#5 A5');
    expect(shownNotes(scale, true).map(toScientificPitch).join(' ')).toBe('A4 B4 C5 D5 E5 F5 G5 A5');
    expect(stepsBetween(shownNotes({ tonic: note('A'), type: 'harmonicMinor' }, false))).toEqual([
      'tone',
      'semitone',
      'tone',
      'tone',
      'semitone',
      'toneAndHalf',
      'semitone',
    ]);
  });

  it('only a mode has degrees of its own', () => {
    expect(ownDegrees({ tonic: note('D'), type: 'dorian' })).toEqual([6]);
    expect(ownDegrees({ tonic: note('B'), type: 'locrian' })).toEqual([2, 5]);
    expect(ownDegrees({ tonic: note('C'), type: 'major' })).toEqual([]);
  });
});
