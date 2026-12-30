/**
 * The sound of a chord on the piano: its notes at once (a block) or one by one from the lowest (an
 * arpeggio). Both take the same time on the screen, so the wait never tells which it is.
 */
import { pianoNote, RUN_ATTACK_SECONDS, RUN_NOTE_SECONDS } from '../listen/piano';
import type { Sound } from '../listen/questions';
import { BEAT_SECONDS, NOTE_GAP } from '../rhythm/sounds';

/** Seconds a block rings; the silence after it completes the window. Provisional, to calibrate in V3. */
export const BLOCK_SECONDS = 0.9;
/** Seconds of a chord on the screen: an arpeggio of three notes from its first attack to its end. */
export const CHORD_WINDOW_SECONDS = 1.4;

export const blockSound = (keys: readonly number[]): Sound => ({
  events: keys.map((k) => pianoNote(k, 0, BLOCK_SECONDS)),
  length: CHORD_WINDOW_SECONDS,
});

export const arpeggioSound = (keys: readonly number[]): Sound => ({
  events: keys.map((k, i) => pianoNote(k, i * RUN_ATTACK_SECONDS, RUN_NOTE_SECONDS)),
  length: CHORD_WINDOW_SECONDS,
});

export type ChordShape = 'block' | 'arpeggio';
export const chordSound = (keys: readonly number[], shape: ChordShape): Sound =>
  shape === 'block' ? blockSound(keys) : arpeggioSound(keys);

/** Seconds of silence between two stimuli of one sound. */
const BETWEEN_SECONDS = 0.7;

/** A note alone: the root told before a chord. */
export const noteSound = (key: number): Sound => ({
  events: [pianoNote(key, 0, BLOCK_SECONDS)],
  length: CHORD_WINDOW_SECONDS,
});

/** The root alone, a silence, then the chord, as one sound. */
export const afterRoot = (root: number, chord: Sound): Sound => {
  const start = BLOCK_SECONDS + BETWEEN_SECONDS;
  return {
    events: [
      pianoNote(root, 0, BLOCK_SECONDS),
      ...chord.events.map((e) => ({ ...e, at: Math.round((e.at + start) * 1000) / 1000 })),
    ],
    length: start + CHORD_WINDOW_SECONDS,
  };
};

/** Bars of 4/4, each with one chord struck twice, a mínima each time. */
export const barsSound = (bars: readonly (readonly number[])[]): Sound => {
  const half = 2 * BEAT_SECONDS;
  return {
    events: bars.flatMap((keys, bar) =>
      [0, 1].flatMap((strike) => keys.map((k) => pianoNote(k, (bar * 2 + strike) * half, half - NOTE_GAP))),
    ),
    length: bars.length * 2 * half,
  };
};

/** A chord struck once and held for so many beats, as a bar writes it. */
export const heldSound = (keys: readonly number[], beats: number): Sound => ({
  events: keys.map((k) => pianoNote(k, 0, beats * BEAT_SECONDS - NOTE_GAP)),
  length: beats * BEAT_SECONDS,
});
