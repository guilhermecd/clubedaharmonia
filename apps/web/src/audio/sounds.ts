import type { Instrument, Noise, Sound } from '@clube/games';
import type { Players, Sampler } from 'tone';
import { settings } from '../settings/settings';

/**
 * The sounds of the app, kept in public/audio (see the README for the credits):
 * - piano: Salamander Grand Piano (Alexander Holm, CC-BY 3.0), one note every 3 semitones
 *   from Dó3 to Dó6, one force layer (forte and fraco are the volume);
 * - flute, violin, guitar, xylophone: tonejs-instruments (Nicholaus Brosowsky, CC-BY 3.0);
 * - voice: vocobox human-voice-dataset (MIT), a male singer from Ré3 to Si3;
 * - noises: VCSL (CC0).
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
const samplers = new Map<Instrument, Promise<Sampler>>();
let players: Promise<Players> | undefined;

/**
 * The sound of the Configurações. Everything that sounds in the app goes through this folder
 * (`playSound` here, `playNote` and `playKey` in piano.ts), and only here it is turned off.
 */
export const isSoundOn = () => settings.get().soundOn;

settings.subscribe(() => {
  if (!isSoundOn()) void stopSounds();
});

/** The sampler of an instrument, loaded once. */
export function loadInstrument(instrument: Instrument): Promise<Sampler> {
  let loading = samplers.get(instrument);
  if (!loading) {
    loading = import('tone').then(
      (Tone) =>
        new Promise<Sampler>((resolve, reject) => {
          const sampler = new Tone.Sampler({
            urls: SAMPLES[instrument],
            baseUrl: `${base}${instrument}/`,
            release: RELEASE[instrument],
            onload: () => resolve(sampler),
            onerror: reject,
          }).toDestination();
        }),
    );
    loading.catch(() => samplers.delete(instrument));
    samplers.set(instrument, loading);
  }
  return loading;
}

function loadNoises(): Promise<Players> {
  players ??= import('tone').then(
    (Tone) =>
      new Promise<Players>((resolve, reject) => {
        const all: Players = new Tone.Players(
          Object.fromEntries(NOISE_FILES.map((n) => [n, `${base}noise/${n}.mp3`])),
          { onload: () => resolve(all), onerror: reject },
        ).toDestination();
      }),
  );
  players.catch(() => (players = undefined));
  return players;
}

/** Downloads what these sounds need, before the first one plays. */
export async function preloadSounds(sounds: readonly Sound[]): Promise<void> {
  if (!isSoundOn()) return;
  const events = sounds.flatMap((s) => s.events);
  const instruments = new Set(events.flatMap((e) => (e.instrument ? [e.instrument] : [])));
  await Promise.all([...[...instruments].map(loadInstrument), ...(events.some((e) => e.noise) ? [loadNoises()] : [])]);
}

/** Seconds a sound lasts, with the tail of its last note. */
export function soundLength(sound: Sound): number {
  return Math.max(0, ...sound.events.map((e) => e.at + e.duration));
}

const toDecibels = (gain: number) => 20 * Math.log10(Math.max(gain, 0.001));

/** Stops whatever is playing. */
export async function stopSounds(): Promise<void> {
  for (const loading of samplers.values()) (await loading.catch(() => undefined))?.releaseAll();
  (await players?.catch(() => undefined))?.stopAll();
}

/**
 * Plays a sound now. `onEvent(i)` runs when its i-th note starts (to light keys). Resolves
 * when the sound ends. Must follow a tap (browsers block sound before that). With the sound
 * off, the notes still light up at the same pace, in silence.
 */
export async function playSound(sound: Sound, onEvent?: (index: number) => void): Promise<void> {
  if (isSoundOn()) await schedule(sound);
  if (onEvent) {
    for (const [i, e] of sound.events.entries()) window.setTimeout(() => onEvent(i), (e.at + 0.05) * 1000);
  }
  await new Promise((resolve) => window.setTimeout(resolve, (soundLength(sound) + 0.1) * 1000));
}

/** Hands every note to Tone.js, to sound from now on. */
async function schedule(sound: Sound): Promise<void> {
  const Tone = await import('tone');
  await Tone.start();
  await preloadSounds([sound]);
  // turned off while it loaded
  if (!isSoundOn()) return;
  const start = Tone.now() + 0.05;
  for (const e of sound.events) {
    if (e.instrument && e.pitch) {
      const sampler = await loadInstrument(e.instrument);
      sampler.triggerAttackRelease(e.pitch, e.duration, start + e.at, e.gain);
    } else if (e.noise) {
      const player = (await loadNoises()).player(e.noise);
      player.volume.value = toDecibels(e.gain);
      player.start(start + e.at, 0, e.duration);
    }
  }
}
