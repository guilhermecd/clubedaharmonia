/**
 * T5: what the questions by ear play (T5-P01, T5-P05). A sound is drawn here, by the API, and the
 * app only plays it (`Sound`): the same events, the same times.
 *
 * - 80 BPM, the semínima is the beat: T = 0.75 s, a sixteenth T/4;
 * - 4 neutral clicks before (0, T, 2T, 3T), no accent; the rhythm starts at 4T;
 * - the pulse goes on with a click on every beat until the end of a window that is the same for
 *   every sound of a family (`windowBeats`), so neither the end of the sound nor the time the
 *   button stays lit tells a length; it reaches past the longest rhythm by at least one beat, so
 *   a colcheia alone still has the next pulse to be heard against (T5-P01);
 * - the notes are a sustained Lá4 made by the app (pitch is no clue: always the same); a note
 *   followed at once by another loses a short breath at its end (`NOTE_GAP`, at most a quarter of
 *   its value), so two attacks in a row are heard as two; a note alone, before a rest or at the
 *   end keeps its whole value (the length asked by ear); a rest is silence. What is judged is the
 *   time between attacks, which stays exact;
 * - clicks only on beats: no click marks an end that is not on a beat.
 * Starting values from the sheet, waiting for the listening validation (V2/V3) on real devices.
 */
import { type RhythmEvent, type RhythmGroup, QUARTER_BEAT, rhythmEvents } from '@clube/theory';
import type { Sound, SoundEvent } from '../listen/questions';

/** Beats per minute of every question (the sheet's starting value; 70 and 90 only in experiments). */
export const T5_BPM = 80;
/** Seconds of a beat at 80 BPM. */
export const BEAT_SECONDS = 60 / T5_BPM;
/** Clicks before the rhythm starts. */
export const COUNT_IN_BEATS = 4;
/** What a note loses at its end when another note follows at once, so the next attack is heard (seconds). */
export const NOTE_GAP = 0.06;
/** The breath never takes more than this share of a note (a semicolcheia keeps 3/4 of its 0.1875 s). */
const MAX_GAP_SHARE = 0.25;
/**
 * The click: a metronome tick, the same everywhere. A short high tone (Mi6, far above the Lá4 of
 * the notes and in another wave) that fades at once, so it marks the beat without being taken
 * for a note.
 */
const CLICK: Omit<SoundEvent, 'at'> = {
  duration: 0.05,
  gain: 0.4,
  pitch: 'E6',
  synth: 'sine',
  levelDb: -8,
  endLevelDb: -40,
};
/** The note: a sustained Lá4 (no pitch to compare). */
const NOTE: Omit<SoundEvent, 'at' | 'duration'> = { gain: 1, pitch: 'A4', synth: 'triangle', levelDb: 0 };

const sixteenth = BEAT_SECONDS / QUARTER_BEAT;
const round3 = (seconds: number) => Math.round(seconds * 1000) / 1000;

/** A click on every beat from `from` to `to`, both included (in beats). */
function clicks(from: number, to: number): SoundEvent[] {
  return Array.from({ length: to - from + 1 }, (_, i) => ({ ...CLICK, at: round3((from + i) * BEAT_SECONDS) }));
}

/** The notes of a rhythm, from the beat it starts on. */
function notesOf(events: readonly RhythmEvent[], startBeat: number): SoundEvent[] {
  const attacks = new Set(events.filter((e) => e.sound).map((e) => e.start));
  return events
    .filter((e) => e.sound)
    .map((e) => {
      const value = e.length * sixteenth;
      const breath = attacks.has(e.start + e.length) ? Math.min(NOTE_GAP, value * MAX_GAP_SHARE) : 0;
      return { ...NOTE, at: round3(startBeat * BEAT_SECONDS + e.start * sixteenth), duration: round3(value - breath) };
    });
}

/**
 * A rhythm by ear: 4 clicks, then the rhythm over a pulse that goes on to the end of the window
 * (`windowBeats` after the clicks, the same for every sound of the question's family). The events
 * are in time order, clicks and notes together.
 */
export const rhythmSound = (line: readonly RhythmGroup[], windowBeats: number): Sound =>
  eventsSound(rhythmEvents(line), windowBeats);

/** The same from the events (T5.1: a sustained sound of 3 beats has no single figure). */
export function eventsSound(events: readonly RhythmEvent[], windowBeats: number): Sound {
  const length = events.reduce((end, e) => Math.max(end, e.start + e.length), 0) / QUARTER_BEAT;
  if (length >= windowBeats) throw new Error(`a rhythm of ${length} beats needs a window longer than ${windowBeats}`);
  const all = [...clicks(0, COUNT_IN_BEATS + windowBeats), ...notesOf(events, COUNT_IN_BEATS)];
  return { events: all.sort((a, b) => a.at - b.at) };
}

/**
 * REG: clicks alone, no count-in (the pulse itself is what is judged), with the gaps between them
 * in beats. A regular and an irregular pattern have the same clicks and the same total.
 */
export function clickPattern(gaps: readonly number[]): Sound {
  let at = 0;
  const events: SoundEvent[] = [{ ...CLICK, at: 0 }];
  for (const gap of gaps) {
    at += gap;
    events.push({ ...CLICK, at: round3(at * BEAT_SECONDS) });
  }
  return { events };
}

/** True for the click of the pulse (not a note), for the tests and the screen. */
export const isClick = (event: SoundEvent): boolean => event.synth === CLICK.synth && event.pitch === CLICK.pitch;
