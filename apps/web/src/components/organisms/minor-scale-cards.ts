import { type KeyboardView, type Sound, runSound } from '@clube/games';
import { midiOf, parsePitchedNote } from '@clube/theory';
import { inTurn } from './card-sounds';

/** What a card of T11 shows and plays (the fields of `CardDrawing`). */
interface MinorScaleCard {
  keyboard?: KeyboardView;
  sound?: () => Sound;
}

/** The keys of a run written by its names ("A3 B3 C4"). */
const run = (names: string): number[] => names.split(' ').map((n) => midiOf(parsePitchedNote(n)));

/** The runs of a card, one after the other. */
const heard = (...runs: string[]): MinorScaleCard => ({ sound: () => inTurn(...runs.map((r) => runSound(run(r)))) });
/** The same, with a run lit on 8 white keys. */
const onKeys = (first: string, lit: string, ...runs: string[]): MinorScaleCard => ({
  keyboard: { first: parsePitchedNote(first), whiteKeys: 8, labels: false, lit: run(lit) },
  ...heard(...(runs.length > 0 ? runs : [lit])),
});

const A_NATURAL = 'A3 B3 C4 D4 E4 F4 G4 A4';
const A_HARMONIC = 'A3 B3 C4 D4 E4 F4 G#4 A4';
const A_MELODIC = 'A3 B3 C4 D4 E4 F#4 G#4 A4';

/**
 * T11 · Escalas menores: the solved example of each card. The ones on a staff (T11.4 and T11.7) are in
 * `PitchCardExample`, with the staves of T9; T11.10 has only its text, as its example is about the round.
 */
export const T11_DRAWN: Readonly<Record<string, MinorScaleCard>> = {
  'T11.1.N1': onKeys('D4', 'D4 F4', 'D4 E4 F#4 G4 A4 B4 C#5 D5', 'D4 E4 F4 G4 A4 Bb4 C5 D5'),
  'T11.1.N2': onKeys('E4', 'E4 F#4 G4 A4 B4 C5 D5 E5', 'E4 F#4 G#4 A4 B4 C#5 D#5 E5', 'E4 F#4 G4 A4 B4 C5 D5 E5'),
  'T11.2.N1': onKeys('A3', A_NATURAL),
  'T11.2.N2': onKeys('E4', 'E4 F#4 G4 A4 B4 C5 D5 E5'),
  'T11.2.N3': onKeys('D4', 'D5 C5 Bb4 A4 G4 F4 E4 D4'),
  'T11.3.N1': heard('C4 D4 E4 F4 G4 A4 B4 C5', A_NATURAL),
  'T11.3.N2': heard('C4 D4 E4 F4 G4 A4 B4 C5', 'C4 D4 Eb4 F4 G4 Ab4 Bb4 C5'),
  'T11.5.N1': onKeys('A3', 'G#4 A4', 'G4 A4', 'G#4 A4'),
  'T11.5.N2': onKeys('A3', 'F4 G#4 A4'),
  'T11.5.N3': onKeys('A3', A_HARMONIC),
  'T11.6.N1': onKeys('D4', 'A4 B4 C#5 D5'),
  'T11.6.N2': heard('A4 B4 C#5 D5', 'D5 C5 Bb4 A4'),
  'T11.6.N3': heard('A4 B4 C#5 D5 C5 Bb4 A4'),
  'T11.8.N1': heard('D4 E4 F#4 G4 A4 B4 C#5 D5', 'D4 E4 F4 G4 A4 Bb4 C5 D5'),
  'T11.8.N2': heard(A_NATURAL, A_HARMONIC, A_MELODIC),
  'T11.8.N3': heard('G#4 A4', 'G4 A4'),
  'T11.9.N1': onKeys('D4', 'Bb4 B4 C5 C#5'),
  'T11.9.N2': onKeys('D4', 'D4 F4 A4'),
};
