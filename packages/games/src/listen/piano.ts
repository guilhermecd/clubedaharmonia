import { pitchName } from './pitch';
import type { SoundEvent } from './questions';

/** A piano note at the reference level (0 dB): each stage says how long and how far apart its notes are. */
export const pianoNote = (midi: number, at: number, duration: number): SoundEvent => ({
  at,
  duration,
  pitch: pitchName(midi),
  instrument: 'piano',
  levelDb: 0,
  gain: 1,
});

/**
 * Seconds of an isolated note (400 ms) and from the start of one to the start of the next (500 ms)
 * in a run of notes without a time signature: provisional values of the sheets, to calibrate in V3.
 */
export const RUN_NOTE_SECONDS = 0.4;
export const RUN_ATTACK_SECONDS = 0.5;
