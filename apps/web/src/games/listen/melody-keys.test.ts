import { midiOf, parsePitchedNote } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { inBothClefs, melodyView } from './melody-keys';

const midi = (name: string) => midiOf(parsePitchedNote(name));

describe('the keys of a melody after the answer (T2.7)', () => {
  it('from the Dó of the lowest octave, at least 8 white keys, with the names', () => {
    expect(melodyView([midi('E4'), midi('G4')])).toMatchObject({ whiteKeys: 8, labels: true, lit: [] });
    expect(melodyView([midi('E4')]).first).toEqual(parsePitchedNote('C4'));
  });

  it('up to the highest key of the melody', () => {
    // Dó4 to Ré5: 9 white keys
    expect(melodyView([midi('C4'), midi('D5')]).whiteKeys).toBe(9);
  });

  it('Lá3 to Mi4 show near both staves', () => {
    expect(['A3', 'C4', 'E4'].every((n) => inBothClefs(parsePitchedNote(n)))).toBe(true);
    expect(['G3', 'F4'].some((n) => inBothClefs(parsePitchedNote(n)))).toBe(false);
  });
});
