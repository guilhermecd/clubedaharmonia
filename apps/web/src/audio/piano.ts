import { type PitchedNote, toScientificPitch, whiteKeyNote } from '@clube/theory';
import type { Sampler } from 'tone';

/**
 * Piano sound: a few notes of the Salamander Grand Piano (Alexander Holm, CC-BY 3.0),
 * kept in public/audio/piano. Tone.Sampler fills in the notes between them.
 * Tone.js loads only when the first sound plays.
 */
const SAMPLES = {
  C4: 'C4.mp3',
  'D#4': 'Ds4.mp3',
  'F#4': 'Fs4.mp3',
  A4: 'A4.mp3',
  C5: 'C5.mp3',
  'D#5': 'Ds5.mp3',
  'F#5': 'Fs5.mp3',
};

let sampler: Promise<Sampler> | undefined;

function loadSampler(): Promise<Sampler> {
  sampler ??= import('tone').then(
    (Tone) =>
      new Promise<Sampler>((resolve, reject) => {
        const instrument = new Tone.Sampler({
          urls: SAMPLES,
          baseUrl: `${import.meta.env.BASE_URL}audio/piano/`,
          release: 1,
          onload: () => resolve(instrument),
          onerror: reject,
        }).toDestination();
      }),
  );
  return sampler;
}

/** Starts downloading the piano before the first answer, so the first note is not late. */
export function preloadPiano(): void {
  loadSampler().catch(() => {
    sampler = undefined;
  });
}

/** Plays one note. Must follow a tap or a key press (browsers block sound before that). */
export async function playNote(p: PitchedNote): Promise<void> {
  try {
    const Tone = await import('tone');
    await Tone.start();
    const instrument = await loadSampler();
    instrument.triggerAttackRelease(toScientificPitch(p), 1.5);
  } catch (error) {
    sampler = undefined;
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
