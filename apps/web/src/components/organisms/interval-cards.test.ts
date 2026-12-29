import type { Sound } from '@clube/games';
import { midiOf, parsePitchedNote } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { DRAWN } from './PitchCardExample';

/** T10: what each card plays, written here by hand from the examples of the YAML (`levels[].card`). */
const heard = (sound: Sound) => sound.events.map((e) => midiOf(parsePitchedNote(e.pitch!)));

describe('the cards of T10: the pitches sent to the audio', () => {
  it.each([
    ['T10.1.N1', [60, 64, 60, 64]],
    ['T10.1.N2', [67, 64, 64, 67, 64, 64]],
    ['T10.2.N1', [64, 67, 64, 64]],
    ['T10.2.N2', [60, 72, 69, 65]],
    ['T10.3.N1', [60, 64]],
    ['T10.3.N2', [60, 64, 60, 63]],
    ['T10.4.N1', [60, 65, 60, 67]],
    ['T10.4.N2', [65, 71, 71, 76]],
    ['T10.5.N1', [60, 64, 60, 63]],
    ['T10.5.N2', [60, 69, 60, 71, 60, 70]],
    ['T10.6.N1', [60, 63]],
    ['T10.6.N2', [60, 66, 60, 66]],
    ['T10.6.N3', [68, 71, 61, 61]],
    ['T10.7.N1', [62, 59]],
    ['T10.7.N2', [60, 63]],
    ['T10.7.N3', [60, 66, 60, 67, 60, 66]],
    ['T10.8.N1', [60, 64, 64, 72]],
    ['T10.8.N2', [65, 71, 71, 77]],
    ['T10.9.N1', [60, 60, 60, 62, 60, 72]],
    ['T10.9.N2', [60, 65, 60, 67, 60, 72]],
    ['T10.9.N3', [60, 64, 60, 63]],
    ['T10.9.N4', [60, 66]],
    ['T10.9.N5', [60, 64, 60, 63]],
    ['T10.10.N1', [60, 64, 62, 65]],
    // Sol maior: Fá♯ Sol, then with ♮ Fá Sol
    ['T10.10.N2', [66, 67, 65, 67]],
    ['T10.11.N1', [62, 69]],
  ] as const)('%s', (card, expected) => {
    expect(heard(DRAWN[card]!.sound!())).toEqual(expected);
  });

  it('T10.1.N1: the first pair in a row, the second in the same instant', () => {
    const at = DRAWN['T10.1.N1']!.sound!().events.map((e) => e.at);
    expect(at[1]! - at[0]!).toBeCloseTo(0.65);
    expect(at[3]).toBe(at[2]);
    expect(at[2]!).toBeGreaterThan(at[1]! + 0.5);
  });
});
