/** Helpers of `t10-v2.test.ts`: pitches counted apart from the code under test. */
import type { PitchedNote } from '@clube/theory';
import type { MeterScore } from '../rhythm/meter-questions';

/** The MIDI number of a note, counted here. */
export const midiOfPitch = (n: PitchedNote): number =>
  12 * (n.octave + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[n.note.letter] + n.note.accidental;

/** The letters each key signature of T10 alters, by its number of signs. */
const ORDER = { sharp: ['F', 'C'], flat: ['B', 'E'] } as const;

/**
 * The two outlined notes of a bar as they sound: the sign beside the note, or the last one at its
 * place in the bar, or the key signature.
 */
export function effectiveOf(score: MeterScore): [PitchedNote, PitchedNote] {
  const key = score.key ?? [];
  const altered = key.length > 0 ? ORDER[key[0]!.sign].slice(0, key.length) : [];
  const amount = key[0]?.sign === 'flat' ? -1 : 1;
  const held = new Map<string, number>();
  const notes = score.notes.map((n, i) => {
    if (score.bars.includes(i)) held.clear();
    const { note, octave } = n.pitch!;
    const at = `${note.letter}${octave}`;
    if (n.sign && n.sign !== 'none') held.set(at, { sharp: 1, flat: -1, natural: 0 }[n.sign]);
    const accidental = held.get(at) ?? ((altered as readonly string[]).includes(note.letter) ? amount : 0);
    return { note: { letter: note.letter, accidental: accidental as 0 }, octave };
  });
  return [notes[score.pair!]!, notes[score.pair! + 1]!];
}
