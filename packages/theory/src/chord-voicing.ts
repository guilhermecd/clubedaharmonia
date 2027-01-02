/**
 * A built chord as it sounds: the bass chosen is the lowest note, the notes of the first octave turn
 * with it, and the tensions stay on top.
 */
import {
  type BuiltChord,
  type BuiltChordTone,
  type ChordDegree,
  CHORD_TENSIONS,
  builtChordDegrees,
  builtChordTones,
} from './built-chord';
import { degree } from './intervals';
import type { Note } from './notes';
import { midiOf, staffPosition } from './staff';

const isTension = (label: ChordDegree): boolean => CHORD_TENSIONS.some((tension) => tension === label);

const moved = (tone: BuiltChordTone, octaves: number): BuiltChordTone => ({
  ...tone,
  pitch: { ...tone.pitch, octave: tone.pitch.octave + octaves },
});

/** The bass kept when the chord changes: the root when the new chord has no such note. */
export const tidyBass = (chord: BuiltChord, bass: ChordDegree): ChordDegree =>
  builtChordDegrees(chord).includes(bass) ? bass : '1';

/**
 * Ledger lines a chord takes on the treble clef, above plus below. The line of Dó4 is free: it is the
 * usual place of a chord on Dó, which would otherwise always be written an octave higher.
 */
function extraLines(tones: readonly BuiltChordTone[]): number {
  const lines = (side: 'above' | 'below') =>
    Math.max(
      0,
      ...tones.map(({ pitch }) => {
        const { region, ledgerLines } = staffPosition(pitch);
        return region === side ? ledgerLines : 0;
      }),
    );
  return lines('above') + Math.max(0, lines('below') - 1);
}

/** The octave with fewer ledger lines; on a tie the original one, then the one below. */
function inBestOctave(tones: readonly BuiltChordTone[]): BuiltChordTone[] {
  return [0, -1, 1]
    .map((octaves) => tones.map((tone) => moved(tone, octaves)))
    .reduce((best, other) => (extraLines(other) < extraLines(best) ? other : best));
}

/** The notes from the lowest up; undefined when one would need three signs. */
export function builtChordVoicing(
  root: Note,
  chord: BuiltChord,
  bass: ChordDegree = '1',
): BuiltChordTone[] | undefined {
  if (tidyBass(chord, bass) !== bass) throw new Error(`The chord has no ${bass} to put in the bass`);
  const tones = builtChordTones(root, chord);
  if (!tones) return undefined;
  const placed = tones.map((tone) => {
    // two octaves down a tension is below the root
    if (isTension(bass)) return tone.degree === bass ? moved(tone, -2) : tone;
    return degree(tone.degree).semitones < degree(bass).semitones ? moved(tone, 1) : tone;
  });
  return inBestOctave(placed.sort((a, b) => midiOf(a.pitch) - midiOf(b.pitch)));
}

/** What the bass makes of the chord: an inversion with a number only when there is no doubt. */
export type BassRole =
  | { readonly kind: 'root' }
  | { readonly kind: 'inversion'; readonly number: 1 | 2 | 3 | 4 }
  | { readonly kind: 'component'; readonly number: 2 | 4 | 6 | 9 | 11 | 13 };

/**
 * The 6th has no number because C6/A has the same notes as Am7 in root position. Any 9th is the 4th
 * inversion, but only over a seventh (the 6 is not one).
 */
export function bassRole(chord: BuiltChord, bass: ChordDegree): BassRole {
  switch (bass) {
    case '1':
      return { kind: 'root' };
    case 'b3':
    case '3':
      return { kind: 'inversion', number: 1 };
    case 'b5':
    case '5':
    case '#5':
      return { kind: 'inversion', number: 2 };
    case 'bb7':
    case 'b7':
    case '7':
      return { kind: 'inversion', number: 3 };
    case 'b9':
    case '9':
    case '#9':
      return chord.seventh && chord.seventh !== '6'
        ? { kind: 'inversion', number: 4 }
        : { kind: 'component', number: 9 };
    case '2':
      return { kind: 'component', number: 2 };
    case '4':
      return { kind: 'component', number: 4 };
    case '6':
      return { kind: 'component', number: 6 };
    case '11':
    case '#11':
      return { kind: 'component', number: 11 };
    case 'b13':
    case '13':
      return { kind: 'component', number: 13 };
  }
}
