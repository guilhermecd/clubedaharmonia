import { type PitchedNote, toScientificPitch, whiteKeyNote } from '@clube/theory';
import { startAudio } from './audio-context';
import { isSoundOn, loadInstrument } from './sounds';

/** Starts downloading the piano before the first answer, so the first note is not late. */
export function preloadPiano(): void {
  if (isSoundOn()) loadInstrument('piano').catch(() => undefined);
}

/** Plays one note. Must follow a tap or a key press (browsers block sound before that). */
export async function playNote(p: PitchedNote): Promise<void> {
  if (!isSoundOn()) return;
  try {
    if (!(await startAudio())) return;
    const instrument = await loadInstrument('piano');
    instrument.triggerAttackRelease(toScientificPitch(p), 1.5);
  } catch (error) {
    console.warn('Piano sound failed', error);
  }
}

/**
 * The sound of a key on the screen keyboard. A black key has no name yet, so it sounds as the
 * sharp of the white key on its left (only for the sound).
 */
export function keySound(midi: number): PitchedNote {
  const white = whiteKeyNote(midi);
  if (white) return white;
  const left = whiteKeyNote(midi - 1)!;
  return { note: { letter: left.note.letter, accidental: 1 }, octave: left.octave };
}

/** Plays the key with this MIDI number. */
export function playKey(midi: number): Promise<void> {
  return playNote(keySound(midi));
}
