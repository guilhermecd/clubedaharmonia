import {
  type KeyboardView,
  type MeterScore,
  type Sound,
  afterRoot,
  arpeggioSound,
  blockSound,
  heldSound,
  noteSound,
} from '@clube/games';
import { type Clef, type MeterNote, type PitchedNote, midiOf, parsePitchedNote, timeSignature } from '@clube/theory';
import { inTurn } from './card-sounds';

/** A chord on a staff of its own: its notes at once, each with its own sign. */
export interface CardChord {
  clef: Clef;
  notes: readonly PitchedNote[];
}

/** What a card about chords shows and plays (fields of `CardDrawing`). */
interface ChordCard {
  keyboard?: KeyboardView;
  chords?: CardChord[];
  score?: MeterScore;
  sound?: () => Sound;
}

const notes = (names: string): PitchedNote[] => names.split(' ').map(parsePitchedNote);
const keys = (names: string): number[] => notes(names).map(midiOf);
const block = (names: string): Sound => blockSound(keys(names));

/** Chords drawn on the treble staff and played as drawn. */
const drawn = (...chords: string[]): ChordCard => ({
  chords: chords.map((c) => ({ clef: 'treble', notes: notes(c) })),
  sound: () => inTurn(...chords.map(block)),
});
const heard = (...sounds: Sound[]): ChordCard => ({ sound: () => inTurn(...sounds) });
/** A chord lit on 8 white keys from a note, and played. */
const onKeys = (first: string, chord: string): ChordCard => ({
  keyboard: { first: parsePitchedNote(first), whiteKeys: 8, labels: false, lit: keys(chord) },
  ...heard(block(chord)),
});

/** A chord that fills a bar of 4/4. */
const wholeBar = (chord: string): MeterNote => {
  const [pitch, ...above] = notes(chord);
  return { figure: 'whole', rest: false, pitch: pitch!, above };
};
/** Two bars, a chord in each, without a silence between them. */
const twoBars = (first: string, second: string): Sound => {
  const [a, b] = [heldSound(keys(first), 4), heldSound(keys(second), 4)];
  return {
    events: [...a.events, ...b.events.map((e) => ({ ...e, at: e.at + a.length! }))],
    length: a.length! + b.length!,
  };
};

/**
 * T12 · Tríades e cifras: the solved example of each card (`CARTOES-E-OBJETIVOS-ALUNO.md`). No round asks
 * them (`T12_SOLVED` in `packages/games`). T12.2.N2, two notes alone, is in `PitchCardExample`; T12.2.N1
 * and T12.7.N3, letters and symbols, have only their text.
 */
export const T12_DRAWN: Readonly<Record<string, ChordCard>> = {
  'T12.1.N1': {
    chords: drawn('D4 A4', 'D4 F4 A4').chords!,
    ...heard(block('D4 A4'), block('D4 F4 A4'), arpeggioSound(keys('D4 F4 A4'))),
  },
  'T12.1.N2': drawn('E4 G4 B4'),
  'T12.3.N1': drawn('G4 B4 D5', 'G4 Bb4 D5'),
  'T12.3.N2': onKeys('E4', 'F4 A4 C5'),
  'T12.4.N1': drawn('A3 C#4 E4', 'A3 C4 E4'),
  'T12.4.N2': onKeys('F3', 'G3 Bb3 D4'),
  'T12.5.N1': drawn('A3 C4 Eb4', 'A3 C4 E4'),
  'T12.5.N2': onKeys('E4', 'E4 G4 Bb4'),
  'T12.6.N1': drawn('G4 B4 D#5', 'G4 B4 D5'),
  'T12.6.N2': onKeys('C4', 'D4 F#4 A#4'),
  'T12.7.N1': drawn('E4 G#4 B4', 'E4 G4 B4', 'E4 G4 Bb4', 'E4 G#4 B#4'),
  'T12.7.N2': drawn('F4 A4 C5', 'F4 Ab4 C5'),
  'T12.7.N4': {
    chords: [
      { clef: 'treble', notes: notes('D4 F#4 A#4') },
      { clef: 'bass', notes: notes('D3 F#3 A#3') },
    ],
    ...heard(block('D4 F#4 A#4'), block('D3 F#3 A#3')),
  },
  'T12.8.N1': drawn('G4 C5 E5'),
  'T12.8.N2': drawn('F4 A4 C5', 'A4 C5 F5', 'C4 F4 A4'),
  'T12.8.N3': drawn('B3 D4 G4', 'B3 G4 D5'),
  'T12.9.N1': heard(block('D4 F#4 A4'), block('D4 F4 A4'), block('D4 F4 Ab4'), block('D4 F#4 A#4')),
  'T12.9.N2': heard(afterRoot(midiOf(parsePitchedNote('F4')), block('F4 Ab4 C5'))),
  'T12.9.N3': heard(noteSound(midiOf(parsePitchedNote('E4'))), block('E4 G4 B4'), block('G4 B4 E5'), block('B3 E4 G4')),
  'T12.10.N1': onKeys('G4', 'A4 C5 E5'),
  'T12.10.N2': {
    score: {
      time: timeSignature(4, 4),
      clef: 'treble',
      notes: [wholeBar('G4 B4 D5'), wholeBar('E4 G4 B4')],
      bars: [1],
      end: 'final',
    },
    // the two bars, then the second one again after its root
    ...heard(twoBars('G4 B4 D5', 'E4 G4 B4'), afterRoot(midiOf(parsePitchedNote('E4')), block('E4 G4 B4'))),
  },
  'T12.11.N1': {
    chords: drawn('F4 A4 C5', 'A4 C5 F5').chords!,
    ...heard(afterRoot(midiOf(parsePitchedNote('F4')), block('F4 A4 C5')), block('A4 C5 F5')),
  },
};
