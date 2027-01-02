import { type Instrument, type Noise, type Sound, type SoundEvent, type SynthWave, gainOfDb } from '@clube/games';
import type * as ToneLib from 'tone';
import type { ToneAudioBuffers } from 'tone';
import { settings } from '../settings/settings';
import { loadTone, onContextReplaced, startAudio } from './audio-context';
import { Playback } from './playback';
import { soundMs } from './sound-clock';

/**
 * The sounds of the app, kept in public/audio (see the README for the credits):
 * - piano: Salamander Grand Piano (Alexander Holm, CC-BY 3.0), one note every 3 semitones
 *   from Dó2 to Dó6 (to Dó7 in the Laboratório), one force layer (forte and fraco are the volume);
 * - flute, violin, guitar, xylophone: tonejs-instruments (Nicholaus Brosowsky, CC-BY 3.0);
 * - voice: vocobox human-voice-dataset (MIT), a male singer from Ré3 to Si3;
 * - noises: VCSL (CC0);
 * - T1 v2.0: tones and noises the app makes itself (Tone.Synth, Tone.NoiseSynth), no file.
 * Tone.Sampler fills in the notes between the samples. Tone.js loads with the first sound.
 */
const SAMPLES: Readonly<Record<Instrument, Readonly<Record<string, string>>>> = {
  piano: {
    C2: 'C2.mp3',
    'D#2': 'Ds2.mp3',
    'F#2': 'Fs2.mp3',
    A2: 'A2.mp3',
    C3: 'C3.mp3',
    'D#3': 'Ds3.mp3',
    'F#3': 'Fs3.mp3',
    A3: 'A3.mp3',
    C4: 'C4.mp3',
    'D#4': 'Ds4.mp3',
    'F#4': 'Fs4.mp3',
    A4: 'A4.mp3',
    C5: 'C5.mp3',
    'D#5': 'Ds5.mp3',
    'F#5': 'Fs5.mp3',
    A5: 'A5.mp3',
    C6: 'C6.mp3',
  },
  flute: { C4: 'C4.mp3', E4: 'E4.mp3', A4: 'A4.mp3', C5: 'C5.mp3', E5: 'E5.mp3' },
  violin: { G3: 'G3.mp3', C4: 'C4.mp3', E4: 'E4.mp3', G4: 'G4.mp3', A4: 'A4.mp3', C5: 'C5.mp3', E5: 'E5.mp3' },
  guitar: { C4: 'C4.mp3', E4: 'E4.mp3', G4: 'G4.mp3', A4: 'A4.mp3', C5: 'C5.mp3' },
  xylophone: { G4: 'G4.mp3', C5: 'C5.mp3', G5: 'G5.mp3', C6: 'C6.mp3' },
  voice: { D3: 'D3.mp3', E3: 'E3.mp3', F3: 'F3.mp3', G3: 'G3.mp3', A3: 'A3.mp3', B3: 'B3.mp3' },
};
/**
 * The piano above Dó6, only for the Laboratório (up to Dó7). The trail keeps the sound it has: some of
 * its keyboards reach Mi6, and with these files those keys would sound different and load more.
 */
const HIGH_PIANO = { 'D#6': 'Ds6.mp3', 'F#6': 'Fs6.mp3', A6: 'A6.mp3', C7: 'C7.mp3' };
/** How long a note keeps sounding after it is let go. */
const RELEASE: Readonly<Record<Instrument, number>> = {
  piano: 1,
  flute: 0.15,
  violin: 0.2,
  guitar: 0.6,
  xylophone: 0.5,
  voice: 0.12,
};
const NOISE_FILES: readonly Noise[] = ['claps', 'guiro', 'shaker', 'ocean', 'ratchet', 'snare', 'bassdrum'];

const base = `${import.meta.env.BASE_URL}audio/`;
/** The files of each instrument and of the noises, loaded once and shared by every playback. */
type FileSet = Instrument | 'noise' | 'highPiano';
const files = new Map<FileSet, Promise<ToneAudioBuffers>>();

/**
 * The sound of the Configurações. Everything that sounds in the app goes through this folder
 * (`playSound` here, `playNote` and `playKey` in piano.ts), and only here it is turned off.
 */
export const isSoundOn = () => settings.get().soundOn;

settings.subscribe(() => {
  // in silence at once, while the notes still light up
  if (!isSoundOn()) for (const playback of [...playing]) playback.mute();
});

/** Downloads files once; a failure is forgotten, so the next sound tries again. */
function loadFiles(
  name: FileSet,
  urls: Readonly<Record<string, string>>,
  folder: string = name,
): Promise<ToneAudioBuffers> {
  let loading = files.get(name);
  if (!loading) {
    loading = loadTone().then(
      (Tone) =>
        new Promise<ToneAudioBuffers>((resolve, reject) => {
          const buffers: ToneAudioBuffers = new Tone.ToneAudioBuffers({
            urls,
            baseUrl: `${base}${folder}/`,
            onload: () => resolve(buffers),
            onerror: reject,
          });
        }),
    );
    const mine = loading;
    loading.catch(() => {
      if (files.get(name) === mine) files.delete(name);
    });
    files.set(name, loading);
  }
  return loading;
}

/** The notes recorded of an instrument, loaded once. */
export const loadInstrument = (instrument: Instrument) => loadFiles(instrument, SAMPLES[instrument]);

const loadNoises = () => loadFiles('noise', Object.fromEntries(NOISE_FILES.map((n) => [n, `${n}.mp3`])));

/** Downloads what these sounds need, before the first one plays. */
export async function preloadSounds(sounds: readonly Sound[]): Promise<void> {
  if (!isSoundOn()) return;
  const events = sounds.flatMap((s) => s.events);
  const instruments = new Set(events.flatMap((e) => (e.instrument ? [e.instrument] : [])));
  await Promise.all([...[...instruments].map(loadInstrument), ...(events.some((e) => e.noise) ? [loadNoises()] : [])]);
}

/** Seconds a sound lasts, with the tail of its last note (T10: at least its own `length`, silence included). */
export function soundLength(sound: Sound): number {
  return Math.max(sound.length ?? 0, ...sound.events.map((e) => e.at + e.duration));
}

const toDecibels = (gain: number) => 20 * Math.log10(Math.max(gain, 0.001));

/**
 * T1 v2.0: how much each generated sound is turned down to sound about as loud as the others (a
 * square wave or a white noise is much louder than a sine at the same amplitude). Starting values,
 * set by ear, waiting for the listening validation; relative dB, never a sound pressure.
 */
export const SYNTH_TRIM_DB: Readonly<Record<SynthWave, number>> = {
  sine: -6,
  triangle: -7,
  square: -17,
  sawtooth: -16,
  noise: -24,
  pinkNoise: -20,
  brownNoise: -14,
};
/** A clear start and end, short enough not to change a length (seconds). */
const SYNTH_ATTACK = 0.02;
/**
 * T5: a sound shorter than this is a strike (the metronome click): it starts at once, or the
 * attack would take most of it and soften the tick.
 */
const STRIKE_MAX_SECONDS = 0.1;
const STRIKE_ATTACK = 0.001;
const SYNTH_RELEASE = 0.04;
const NOISE_COLOR: Partial<Record<SynthWave, 'white' | 'pink' | 'brown'>> = {
  noise: 'white',
  pinkNoise: 'pink',
  brownNoise: 'brown',
};
/** What is sounding or about to: at most one sound (`playSound`), and the keys just tapped. */
const playing = new Set<Playback>();
const taps = new Map<string, Playback>();
let sound: Playback | undefined;
let held = false;

// the files belong to the old context: they are loaded again on the new one
onContextReplaced(() => files.clear());

function newPlayback(): Playback {
  const playback = new Playback((over) => playing.delete(over));
  playing.add(playback);
  return playback;
}

/**
 * Stops at once whatever is playing: the notes sounding, the ones scheduled, the lights and what
 * was still loading. What starts after this call is never touched.
 */
export function stopSounds(): void {
  for (const playback of [...playing]) playback.stop();
  taps.clear();
}

/** While held (the round is paused), everything stops and nothing starts. */
export function holdSounds(on: boolean): void {
  held = on;
  if (on) stopSounds();
}

/** The voice of an instrument for one playback: the shared files, an output of its own. */
async function voiceOf(Tone: typeof ToneLib, instrument: Instrument, playback: Playback, highPiano = false) {
  const [buffers, high] = await Promise.all([
    loadInstrument(instrument),
    highPiano && instrument === 'piano' ? loadFiles('highPiano', HIGH_PIANO, 'piano') : undefined,
  ]);
  return () =>
    playback.own(
      new Tone.Sampler({
        urls: Object.fromEntries([
          ...Object.keys(SAMPLES[instrument]).map((note) => [note, buffers.get(note)]),
          ...(high ? Object.keys(HIGH_PIANO).map((note) => [note, high.get(note)]) : []),
        ]),
        release: RELEASE[instrument],
      }).connect(playback.outputOf(Tone)),
    );
}

/** Lets go of a playback once its last echo is over. */
function endAfter(playback: Playback, seconds: number): void {
  playback.later(seconds * 1000, () => playback.stop());
}

/**
 * T1 v2.0: a generated sound. Its frequency (`pitch`), length, level and envelope are each set by
 * its own field: the level (dB relative to the reference) goes to a gain of its own, which ramps
 * in a straight line in dB to `endLevelDb` when the sound grows or fades.
 */
function playSynth(Tone: typeof ToneLib, playback: Playback, e: SoundEvent, time: number): void {
  const wave = e.synth!;
  const trim = SYNTH_TRIM_DB[wave];
  const level = playback.own(new Tone.Gain(gainOfDb((e.levelDb ?? 0) + trim)).connect(playback.outputOf(Tone)));
  if (e.endLevelDb !== undefined) {
    level.gain.setValueAtTime(gainOfDb((e.levelDb ?? 0) + trim), time);
    level.gain.exponentialRampToValueAtTime(gainOfDb(e.endLevelDb + trim), time + e.duration);
  }
  const attack = e.duration < STRIKE_MAX_SECONDS ? STRIKE_ATTACK : SYNTH_ATTACK;
  const envelope = { attack, decay: 0, sustain: 1, release: SYNTH_RELEASE };
  const color = NOISE_COLOR[wave];
  const synth = color
    ? new Tone.NoiseSynth({ noise: { type: color }, envelope }).connect(level)
    : new Tone.Synth({ oscillator: { type: wave as 'sine' | 'triangle' | 'square' | 'sawtooth' }, envelope }).connect(
        level,
      );
  if (synth instanceof Tone.NoiseSynth) synth.triggerAttackRelease(e.duration, time);
  else synth.triggerAttackRelease(e.pitch ?? 'A4', e.duration, time);
  playback.own(synth);
}

export interface SoundOptions {
  /** The piano recorded up to Dó7, for notes above Dó6 (the Laboratório). */
  highPiano?: boolean;
}

/**
 * Plays a sound now, in place of whatever was playing. `onEvent(i)` runs when its i-th note starts
 * (to light keys). Resolves when the sound ends: true, or false at once when it was cut
 * (`stopSounds`, another sound, the round paused) and so was not heard to its end. Must follow a
 * tap (browsers block sound before that). With the sound off, the notes still light up at the same
 * pace, in silence.
 */
export async function playSound(
  played: Sound,
  onEvent?: (index: number) => void,
  options: SoundOptions = {},
): Promise<boolean> {
  if (held) return false;
  stopSounds();
  const playback = newPlayback();
  sound = playback;
  try {
    if (isSoundOn()) await schedule(played, playback, options);
  } catch (error) {
    // a sound nobody waits for any more did not fail
    if (playback.cut) return false;
    playback.stop();
    throw error;
  }
  if (playback.cut) return false;
  if (onEvent) {
    for (const [i, e] of played.events.entries()) playback.later(soundMs((e.at + 0.05) * 1000), () => onEvent(i));
  }
  // the echo of the last note goes on after the end, still owned (so the next question cuts it too)
  endAfter(playback, soundLength(played) + LONGEST_ECHO);
  return playback.wait(soundMs((soundLength(played) + 0.1) * 1000));
}

/** Seconds from the end of a sound until nothing of it is left. */
const LONGEST_ECHO = Math.max(...Object.values(RELEASE)) + 0.5;

/** Hands every note to Tone.js, to sound from now on. */
async function schedule(played: Sound, playback: Playback, { highPiano }: SoundOptions): Promise<void> {
  const Tone = await loadTone();
  // the context did not start (iOS): this sound plays in silence, the next tap tries again
  if (playback.cut || !(await startAudio())) return;
  const instruments = [...new Set(played.events.flatMap((e) => (e.instrument && e.pitch ? [e.instrument] : [])))];
  const loaded = await Promise.all(
    instruments.map(async (i) => [i, await voiceOf(Tone, i, playback, highPiano)] as const),
  );
  const noises = played.events.some((e) => e.noise) ? await loadNoises() : undefined;
  // cut or turned off while it loaded; from here on nothing waits, so all of it is scheduled or nothing
  if (playback.cut || !isSoundOn()) return;
  const voices = new Map(loaded.map(([i, voice]) => [i, voice()]));
  const start = Tone.now() + 0.05;
  for (const e of played.events) {
    if (e.instrument && e.pitch) {
      voices.get(e.instrument)!.triggerAttackRelease(e.pitch, e.duration, start + e.at, e.gain);
    } else if (e.noise) {
      const player = playback.own(new Tone.Player(noises!.get(e.noise)).connect(playback.outputOf(Tone)));
      player.volume.value = toDecibels(e.gain);
      player.start(start + e.at, 0, e.duration);
    } else if (e.synth) {
      playSynth(Tone, playback, e, start + e.at);
    }
  }
}

/**
 * A key tapped on the piano. It takes the place of the sound playing and of the same key tapped
 * before; other keys tapped just before ring on, as on a piano.
 */
export async function playTap(pitch: string, seconds: number, { highPiano }: SoundOptions = {}): Promise<void> {
  if (held || !isSoundOn()) return;
  sound?.stop();
  taps.get(pitch)?.stop();
  const playback = newPlayback();
  taps.set(pitch, playback);
  try {
    const Tone = await loadTone();
    if (!playback.cut && (await startAudio())) {
      const voice = await voiceOf(Tone, 'piano', playback, highPiano);
      if (playback.cut) return;
      if (isSoundOn()) voice().triggerAttackRelease(pitch, seconds);
    }
  } catch (error) {
    if (playback.cut) return;
    playback.stop();
    throw error;
  }
  if (!playback.cut) endAfter(playback, seconds + LONGEST_ECHO);
}
