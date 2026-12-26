/**
 * T6: what the questions by ear play (sheet T6, "Sons" and "Estímulos"). Drawn by the API; the app
 * only plays the events (`Sound`).
 *
 * - 80 BPM (T = 0.75 s), the semínima is the beat (the time signature is always given);
 * - 2 neutral clicks before (count-in), softer and in another tone, never counted;
 * - metric stimuli (T6.2 N2, T6.8 N1/N2): 12 pulses, accents as relative gains 1 (forte),
 *   0.7 (meio-forte), 0.4 (fraco), so 2/4 and 4/4 differ by the third pulse; every sound of a
 *   question has the same pulses, tempo, timbre and length, and the same silence after;
 * - rhythms in a bar (L2, L5, P4, O4–O6): the pulse goes on as a click apart from the notes (a
 *   sustained Lá4 of T5), with the bar's accents; a tie is one sustained sound, never a second
 *   attack; a note followed at once by another loses the short breath of T5; a neutral terminal
 *   mark comes one beat after the last bar and is not counted.
 * Starting values of the sheet (hypotheses to calibrate in V2/V3, on real devices).
 */
import {
  type Accent,
  type MeterBeats,
  type MeterNote,
  QUARTER_BEAT,
  type TimeSignature,
  accentsOf,
  measureUnits,
  meterEvents,
  notesUnits,
} from '@clube/theory';
import type { Sound, SoundEvent } from '../listen/questions';
import { BEAT_SECONDS, NOTE_GAP } from './sounds';

/** Clicks before the stimulus (T6: 2, T5 keeps its 4). */
export const T6_COUNT_IN = 2;
/** Pulses of a metric stimulus: 12, so 2, 3 and 4 all fit whole groups and the total tells nothing. */
export const METRIC_PULSES = 12;
/** Relative gains of the accents (sheet: 1, 0.7, 0.4), not decibels of sound pressure. */
export const ACCENT_GAIN: Readonly<Record<Accent, number>> = { strong: 1, medium: 0.7, weak: 0.4 };

/** The timbres of the pulse; a question keeps one, and it never matches a meter. */
export const PULSE_TIMBRES = ['tick', 'wood'] as const;
export type PulseTimbre = (typeof PULSE_TIMBRES)[number];

const TIMBRE: Readonly<Record<PulseTimbre, Pick<SoundEvent, 'pitch' | 'synth' | 'duration'>>> = {
  // a high short tone (the metronome of T5)
  tick: { pitch: 'E6', synth: 'sine', duration: 0.06 },
  // a lower, wooden one
  wood: { pitch: 'G5', synth: 'triangle', duration: 0.07 },
};
/** Level of a forte pulse, in dB relative to the reference (the others go down from it). */
const PULSE_DB = -4;
/** The count-in and the terminal mark: neutral, softer, in another tone. */
const NEUTRAL: Omit<SoundEvent, 'at'> = {
  pitch: 'A5',
  synth: 'sine',
  duration: 0.05,
  gain: 0.3,
  levelDb: -14,
  endLevelDb: -40,
};
/** The note of the rhythms: the sustained Lá4 of T5. */
const NOTE: Omit<SoundEvent, 'at' | 'duration'> = { gain: 1, pitch: 'A4', synth: 'triangle', levelDb: 0 };
const MAX_GAP_SHARE = 0.25;

const round3 = (seconds: number) => Math.round(seconds * 1000) / 1000;
const dbOf = (gain: number) => 20 * Math.log10(gain);
const sixteenth = BEAT_SECONDS / QUARTER_BEAT;

/** A pulse of a weight (or of a relative gain) at a time, in a timbre. */
function pulse(at: number, gain: number, timbre: PulseTimbre): SoundEvent {
  const level = PULSE_DB + dbOf(gain);
  return { ...TIMBRE[timbre], at: round3(at), gain, levelDb: round3(level), endLevelDb: round3(level - 32) };
}

const neutralAt = (beat: number): SoundEvent => ({ ...NEUTRAL, at: round3(beat * BEAT_SECONDS) });
const countIn = (): SoundEvent[] => Array.from({ length: T6_COUNT_IN }, (_, i) => neutralAt(i));
const sorted = (events: SoundEvent[]): Sound => ({ events: events.sort((a, b) => a.at - b.at) });

/** True for a count-in or terminal click (not a pulse of the stimulus), for the tests. */
export const isNeutral = (event: SoundEvent): boolean => event.pitch === NEUTRAL.pitch && event.synth === NEUTRAL.synth;
/** True for a pulse of the stimulus. */
export const isPulse = (event: SoundEvent): boolean =>
  PULSE_TIMBRES.some((t) => TIMBRE[t].pitch === event.pitch && TIMBRE[t].synth === event.synth);
/** True for a note of a rhythm. */
export const isNote = (event: SoundEvent): boolean => event.pitch === NOTE.pitch && event.synth === NOTE.synth;

/**
 * A1: 4 clicks of the same timbre, length and spacing, exactly one louder (at `loud`, from 0). A
 * sequence of loudness, not a bar with a displaced accent: no count-in.
 */
export function loudestOfFour(loud: number, timbre: PulseTimbre): Sound {
  return sorted(
    Array.from({ length: 4 }, (_, i) =>
      pulse(i * BEAT_SECONDS, i === loud ? ACCENT_GAIN.strong : ACCENT_GAIN.weak, timbre),
    ),
  );
}

/** A2: `count` clicks of one loudness (a single click when 1). */
export function evenClicks(count: number, gain: number, timbre: PulseTimbre): Sound {
  return sorted(Array.from({ length: count }, (_, i) => pulse(i * BEAT_SECONDS, gain, timbre)));
}

/**
 * A4, A5, O1–O3: 2 neutral clicks, then 12 pulses grouped in `beats` (F–f, F–f–f, F–f–m–f).
 * Every grouping has the same events in time, so only the loudness tells it; the terminal mark is
 * the same in all.
 */
export function metricSound(beats: MeterBeats, timbre: PulseTimbre): Sound {
  const accents = accentsOf(beats, METRIC_PULSES);
  const pulses = accents.map((accent, i) => pulse((T6_COUNT_IN + i) * BEAT_SECONDS, ACCENT_GAIN[accent], timbre));
  return sorted([...countIn(), ...pulses, neutralAt(T6_COUNT_IN + METRIC_PULSES)]);
}

/** The notes of a line as they sound, from a beat: a tie makes one sound; a breath before a new attack. */
function notesOf(line: readonly MeterNote[], startBeat: number): SoundEvent[] {
  const events = meterEvents(line).filter((e) => e.sound);
  const attacks = new Set(events.map((e) => e.start));
  return events.map((e) => {
    const value = e.length * sixteenth;
    const breath = attacks.has(e.start + e.length) ? Math.min(NOTE_GAP, value * MAX_GAP_SHARE) : 0;
    return { ...NOTE, at: round3(startBeat * BEAT_SECONDS + e.start * sixteenth), duration: round3(value - breath) };
  });
}

/**
 * A rhythm in bars (L5, O4–O6): 2 neutral clicks, the bars over the pulse (a click per beat, with
 * the accents of the time signature, apart from the notes), then the terminal mark one beat after
 * the last bar. Two rhythms of the same bars always take the same time.
 */
export function measuresSound(line: readonly MeterNote[], time: TimeSignature, timbre: PulseTimbre = 'tick'): Sound {
  const units = notesUnits(line);
  const capacity = measureUnits(time);
  if (units === 0 || units % capacity !== 0) throw new Error('a rhythm in bars fills whole bars');
  const beats = units / QUARTER_BEAT;
  const accents = accentsOf(time.beats, beats);
  const pulses = accents.map((accent, i) => pulse((T6_COUNT_IN + i) * BEAT_SECONDS, ACCENT_GAIN[accent], timbre));
  return sorted([...countIn(), ...pulses, ...notesOf(line, T6_COUNT_IN), neutralAt(T6_COUNT_IN + beats)]);
}

/**
 * L2, P4: a few notes alone over an even pulse (no accents: no bar is asked), in a window of
 * `windowBeats` the same for both sounds of the question, then the terminal mark.
 */
export function notesSound(line: readonly MeterNote[], windowBeats: number, timbre: PulseTimbre = 'tick'): Sound {
  const beats = notesUnits(line) / QUARTER_BEAT;
  if (beats > windowBeats) throw new Error(`${beats} beats do not fit a window of ${windowBeats}`);
  const pulses = Array.from({ length: windowBeats }, (_, i) =>
    pulse((T6_COUNT_IN + i) * BEAT_SECONDS, ACCENT_GAIN.weak, timbre),
  );
  return sorted([...countIn(), ...pulses, ...notesOf(line, T6_COUNT_IN), neutralAt(T6_COUNT_IN + windowBeats)]);
}
