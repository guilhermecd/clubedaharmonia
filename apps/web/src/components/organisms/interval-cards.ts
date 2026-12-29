import { type KeyboardView, type Sound, inARow, together } from '@clube/games';
import { type Clef, midiOf, parsePitchedNote, pitchedNote } from '@clube/theory';
import { soundLength } from '../../audio/sounds';

/** T10: two notes on one staff ("C4", "Eb4"), in a row or together. */
export interface CardPair {
  readonly clef: Clef;
  readonly notes: readonly [string, string];
  readonly together?: boolean;
}

/** What a card of T10 shows and plays (the fields of `CardDrawing`). */
interface IntervalCard {
  keyboard?: KeyboardView;
  pairs?: CardPair[];
  sound?: () => Sound;
}

/** Seconds of silence between two examples of a card. */
const BETWEEN = 0.6;
/** Sounds one after the other. */
function inTurn(...sounds: Sound[]): Sound {
  let start = 0;
  const events = sounds.flatMap((sound) => {
    const moved = sound.events.map((e) => ({ ...e, at: e.at + start }));
    start += soundLength(sound) + BETWEEN;
    return moved;
  });
  return { events };
}
const keysOf = (notes: readonly string[]) => notes.map((n) => midiOf(parsePitchedNote(n)));

/** Pairs drawn on the treble staff, and played as drawn. */
const drawn = (...pairs: ([string, string] | [string, string, 'together'])[]): IntervalCard => ({
  pairs: pairs.map(([a, b, how]) => ({ clef: 'treble', notes: [a, b], ...(how ? { together: true } : {}) })),
  sound: () => inTurn(...pairs.map(([a, b, how]) => (how ? together : inARow)(keysOf([a, b])))),
});
/** Only sounds: the cards about the ear. */
const heard = (...pairs: [number, number][]): IntervalCard => ({ sound: () => inTurn(...pairs.map(inARow)) });
const onKeys = (first: 'B' | 'C', octave: number, pair: [number, number]): IntervalCard => ({
  keyboard: { first: pitchedNote(first, octave), whiteKeys: 8, labels: false, lit: pair },
  sound: () => inARow(pair),
});

/**
 * T10 · Intervalos: the solved example of each card (`levels[].card` of the YAML). No round asks the
 * pairs shown here (`T10_CARD_PAIRS` in `packages/games`). T10.10.N2, a bar, is in `PitchCardExample`.
 */
export const T10_DRAWN: Readonly<Record<string, IntervalCard>> = {
  'T10.1.N1': drawn(['C4', 'E4'], ['C4', 'E4', 'together']),
  'T10.1.N2': drawn(['G4', 'E4'], ['E4', 'G4'], ['E4', 'E4']),
  'T10.2.N1': drawn(['E4', 'G4'], ['E4', 'E4']),
  'T10.2.N2': drawn(['C4', 'C5'], ['A4', 'F4']),
  'T10.3.N1': onKeys('C', 4, [60, 64]),
  'T10.3.N2': drawn(['C4', 'E4'], ['C4', 'Eb4']),
  'T10.4.N1': drawn(['C4', 'F4'], ['C4', 'G4']),
  'T10.4.N2': drawn(['F4', 'B4'], ['B4', 'E5']),
  'T10.5.N1': drawn(['C4', 'E4'], ['C4', 'Eb4']),
  'T10.5.N2': drawn(['C4', 'A4'], ['C4', 'B4'], ['C4', 'Bb4']),
  'T10.6.N1': drawn(['C4', 'D#4']),
  'T10.6.N2': drawn(['C4', 'F#4'], ['C4', 'Gb4']),
  'T10.6.N3': drawn(['Ab4', 'B4'], ['C#4', 'Db4']),
  'T10.7.N1': onKeys('B', 3, [62, 59]),
  'T10.7.N2': drawn(['C4', 'Eb4']),
  'T10.7.N3': drawn(['C4', 'Gb4'], ['C4', 'G4'], ['C4', 'F#4']),
  'T10.8.N1': drawn(['C4', 'E4'], ['E4', 'C5']),
  'T10.8.N2': drawn(['F4', 'B4'], ['B4', 'F5']),
  'T10.9.N1': heard([60, 60], [60, 62], [60, 72]),
  'T10.9.N2': heard([60, 65], [60, 67], [60, 72]),
  'T10.9.N3': heard([60, 64], [60, 63]),
  'T10.9.N4': heard([60, 66]),
  'T10.9.N5': { sound: () => inTurn(together([60, 64]), together([60, 63])) },
  'T10.10.N1': drawn(['C4', 'E4'], ['D4', 'F4']),
  'T10.11.N1': drawn(['D4', 'A4']),
};
