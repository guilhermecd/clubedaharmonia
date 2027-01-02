import type { PitchedNote, PrintedSign } from '@clube/theory';

export interface WrittenNote {
  note: PitchedNote;
  /** A sign its name does not have: the bequadro. */
  sign?: PrintedSign;
}

/**
 * Notes in a row, as the staff writes them. In one bar a sign holds for the next notes on the same
 * line or space: after Ré♭, Ré needs its bequadro.
 */
export const writtenInOneBar = (notes: readonly PitchedNote[]): WrittenNote[] =>
  notes.map((note, i) => {
    const before = notes
      .slice(0, i)
      .filter((other) => samePlace(other, note))
      .at(-1);
    return note.note.accidental === 0 && before && before.note.accidental !== 0 ? { note, sign: 'natural' } : { note };
  });

const samePlace = (a: PitchedNote, b: PitchedNote) => a.note.letter === b.note.letter && a.octave === b.octave;
