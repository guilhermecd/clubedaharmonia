import { type Sound } from '@clube/games';
import { midiOf, parsePitchedNote } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { DRAWN } from './PitchCardExample';

/**
 * T9: what each card plays is what it draws. The expected pitches are written here by hand, from
 * the staves of CARTOES-PEDAGOGICOS (key signature, local sign, octave), never from the screen's code.
 */
const heard = (sound: Sound) => sound.events.map((e) => midiOf(parsePitchedNote(e.pitch!)));

describe('the cards of T9: the pitches sent to the audio', () => {
  it.each([
    // Sol maior: Fá4, Fá5 (the key signature in every octave), Fá♮4
    ['T9.1.N1', [66, 78, 65]],
    // Sol maior on the bass clef: Fá3 is Fá♯3
    ['T9.2.N1', [54]],
    // Fá maior on the bass clef: Si2 is Si♭2
    ['T9.3.N1', [46]],
    // Ré maior: Dó5 is Dó♯5; Sol maior: Mi4 stays Mi4
    ['T9.6.N1', [73, 64]],
    // Sol maior: Ré4 Mi4 Fá♯4
    ['T9.6.N2', [62, 64, 66]],
    // Fá maior: Si4 is Si♭4
    ['T9.6.N3', [70]],
    // Sol maior, Fá♭4: the local sign is absolute (Fá♭ sounds Mi)
    ['T9.7.N1', [64]],
    // Ré4 Mi4 Fá4 Sol4 drawn with no sign, heard with Fá♯: the key signature of Sol maior (the answer)
    ['T9.8.N2', [62, 64, 66, 67]],
    // Fá maior: Lá4 Si♭4 Dó5 Ré5
    ['T9.8.N3', [69, 70, 72, 74]],
  ] as const)('%s', (card, expected) => {
    const drawing = DRAWN[card]!;
    expect(heard(drawing.sound!())).toEqual(expected);
  });

  it('T9.8.N2 draws the notes with no key signature (the question asks which one sounds)', () => {
    expect(DRAWN['T9.8.N2']!.keyStaves![0]!.signs).toEqual([]);
  });

  it('the cards with bars play one attack per note, a tied note never again (T9.1.N2, T9.7.N2–N4, T9.9.N1)', () => {
    for (const card of ['T9.1.N2', 'T9.7.N2', 'T9.7.N3', 'T9.7.N4', 'T9.9.N1']) {
      const { score, sound } = DRAWN[card]!;
      const attacks = score!.notes.filter((n, i) => !n.rest && !(i > 0 && score!.notes[i - 1]!.tie)).length;
      expect(sound!().events, card).toHaveLength(attacks);
    }
  });
});
