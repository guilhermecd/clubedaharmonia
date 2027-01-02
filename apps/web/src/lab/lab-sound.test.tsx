import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadInstrument, playSound, stopSounds } from '../audio/sounds';
import { settings } from '../settings/settings';
import { KeyboardTab } from './KeyboardTab';

/**
 * What the Laboratório sends to the piano, against the music written here by hand, and what is still
 * sounding: a note reaches the speakers only while the output it was sent to is open.
 */
interface Output {
  open: boolean;
}
const tone = vi.hoisted(() => ({
  notes: [] as { pitch: string; seconds: number; at: number; gain: number; output: { open: boolean } }[],
  files: [] as { urls: Record<string, string>; baseUrl: string }[],
  samplers: [] as string[][],
  load: [] as (() => void)[],
  slow: false,
}));
vi.mock('tone', () => {
  class Node {
    output: Output | undefined;
    connect(to: Output) {
      this.output = to;
      return this;
    }
    toDestination() {
      return this;
    }
    dispose() {}
  }
  return {
    Gain: class extends Node {
      open = true;
      gain = { linearRampTo: (value: number) => (this.open = value > 0) };
      override dispose() {
        this.open = false;
      }
    },
    Sampler: class extends Node {
      constructor({ urls }: { urls: object }) {
        super();
        tone.samplers.push(Object.keys(urls));
      }
      triggerAttackRelease(pitch: string, seconds: number, at = 0, gain = 1) {
        tone.notes.push({ pitch, seconds, at, gain, output: this.output! });
      }
    },
    start: () => Promise.resolve(),
    getContext: () => ({ state: 'running', resume: () => Promise.resolve() }),
    now: () => 0,
    immediate: () => 0,
    ToneAudioBuffers: class {
      constructor({ onload, ...files }: { onload: () => void; urls: Record<string, string>; baseUrl: string }) {
        tone.files.push(files);
        if (tone.slow) tone.load.push(onload);
        else queueMicrotask(onload);
      }
      get = () => ({});
    },
  };
});

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const audible = () => tone.notes.filter((n) => n.output.open).map((n) => n.pitch);
const sent = () => tone.notes.map((n) => n.pitch);
const key = (name: string) => screen.getByRole('button', { name: `Tecla ${name}` });
const button = (name: string) => screen.getByRole('button', { name });
/** The keys lit now: the orange of a note sounding. */
const lit = () =>
  screen
    .getAllByRole('button', { name: /^Tecla/ })
    .filter((k) => k.className.split(' ').includes('bg-destaque'))
    .map((k) => k.getAttribute('data-midi'));

const open = () =>
  render(
    <MemoryRouter>
      <KeyboardTab />
    </MemoryRouter>,
  );

describe('the sounds of the Laboratório', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    tone.slow = false;
    await loadInstrument('piano');
    tone.notes.length = 0;
    tone.samplers.length = 0;
  });
  afterEach(() => {
    stopSounds();
    settings.change({ soundOn: true });
    vi.useRealTimers();
  });

  it('a tap plays that key, marked or not, also the seventh', async () => {
    open();
    const names = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Dó mais agudo', 'Dó'];
    for (const name of names) {
      fireEvent.click(key(name));
      await pass(1);
    }
    expect(sent()).toEqual(['C4', 'C#4', 'D4', 'D#4', 'E4', 'F4', 'C5', 'C4']);
    // the seventh only sounded, and the last tap took the first mark off
    expect(screen.getByRole('status')).toHaveTextContent('5 de 6 notas marcadas');
  });

  it('together: every note of the staff at the same instant, lit together', async () => {
    open();
    fireEvent.click(button('Um acorde'));
    fireEvent.click(button('Ouvir juntas'));
    await pass(1);
    expect(tone.notes.map(({ pitch, at, gain }) => [pitch, at, gain])).toEqual([
      ['C4', 0.05, 1],
      ['E4', 0.05, 1],
      ['G4', 0.05, 1],
    ]);
    await pass(60);
    expect(lit()).toEqual(['60', '64', '67']);
    await pass(3000);
    expect(lit()).toEqual([]);
  });

  it('six notes together: each one softer, so the whole does not distort', async () => {
    open();
    for (const name of ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá']) fireEvent.click(key(name));
    await pass(1);
    tone.notes.length = 0;
    fireEvent.click(button('Ouvir juntas'));
    await pass(1);
    expect(tone.notes).toHaveLength(6);
    expect(tone.notes.reduce((sum, { gain }) => sum + gain, 0)).toBeCloseTo(3);
  });

  it('one by one: from the lowest to the highest, one attack each, never two at once', async () => {
    open();
    fireEvent.click(button('Espalhadas'));
    fireEvent.click(button('Uma a uma'));
    await pass(1);
    expect(sent()).toEqual(['C4', 'G4', 'C5']);
    tone.notes.forEach((n, i) => {
      const next = tone.notes[i + 1];
      if (next) expect(n.at + n.seconds).toBeLessThanOrEqual(next.at);
    });
    await pass(100);
    expect(lit()).toEqual(['60']);
    await pass(500);
    expect(lit()).toEqual(['67']);
  });

  it('quick changes: only the last one sounds, and no light of the ones before is left', async () => {
    open();
    fireEvent.click(button('Juntinhas'));
    fireEvent.click(button('Uma a uma'));
    await pass(300);
    fireEvent.click(button('Ouvir juntas'));
    await pass(1);
    expect(audible()).toEqual(['C4', 'D4', 'E4']);
    fireEvent.click(button('Espalhadas'));
    expect(audible()).toEqual([]);
    await pass(5000);
    expect(lit()).toEqual([]);
    fireEvent.click(button('Uma a uma'));
    await pass(1);
    fireEvent.click(button('Limpar e começar de novo'));
    expect(audible()).toEqual([]);
    expect(button('Ouvir juntas')).toBeDisabled();
  });

  it('leaving stops everything, also what was still loading', async () => {
    const screenOpen = open();
    fireEvent.click(button('Um acorde'));
    fireEvent.click(button('Ouvir juntas'));
    await pass(50);
    expect(audible()).toHaveLength(3);
    screenOpen.unmount();
    expect(audible()).toEqual([]);

    tone.slow = true;
    const event = { at: 0, duration: 1, gain: 1, pitch: 'A4', instrument: 'flute' } as const;
    const again = open();
    void playSound({ events: [event] });
    await pass(10);
    again.unmount();
    tone.notes.length = 0;
    tone.load.forEach((loaded) => loaded());
    await pass(3000);
    expect(tone.notes).toEqual([]);
  });

  it('fifty times in a row: nothing is left sounding', async () => {
    open();
    fireEvent.click(button('Um acorde'));
    for (let i = 0; i < 50; i++) {
      fireEvent.click(button(i % 2 ? 'Ouvir juntas' : 'Uma a uma'));
      await pass(20);
      expect(audible()).toHaveLength(3);
    }
    await pass(6000);
    expect(audible()).toEqual([]);
    expect(lit()).toEqual([]);
  });

  it('with the sound off, the keys still light up, and a new tap ends it', async () => {
    settings.change({ soundOn: false });
    open();
    fireEvent.click(button('Um acorde'));
    fireEvent.click(button('Uma a uma'));
    await pass(100);
    expect(lit()).toEqual(['60']);
    fireEvent.click(key('Lá'));
    await pass(5000);
    expect(lit()).toEqual([]);
    expect(tone.notes).toEqual([]);
  });

  it('exploring never calls the API', async () => {
    const calls = vi.fn();
    vi.stubGlobal('fetch', calls);
    open();
    fireEvent.click(button('Um acorde'));
    fireEvent.click(key('Lá'));
    fireEvent.click(button('Ouvir juntas'));
    await pass(3000);
    fireEvent.click(button('Limpar e começar de novo'));
    expect(calls).not.toHaveBeenCalled();
  });

  it('the piano up to Dó7 only loads when asked; the trail keeps the one up to Dó6', async () => {
    const high = { events: [{ at: 0, duration: 1, gain: 1, pitch: 'C7', instrument: 'piano' as const }] };
    void playSound(high);
    await pass(1);
    expect(tone.samplers.at(-1)).toHaveLength(17);
    expect(tone.samplers.at(-1)).not.toContain('C7');
    void playSound(high, undefined, { highPiano: true });
    await pass(1);
    expect(tone.samplers.at(-1)).toHaveLength(21);
    expect(tone.samplers.at(-1)).toEqual(expect.arrayContaining(['C6', 'D#6', 'F#6', 'A6', 'C7']));
    expect(tone.files.at(-1)).toMatchObject({
      urls: { 'D#6': 'Ds6.mp3', 'F#6': 'Fs6.mp3', A6: 'A6.mp3', C7: 'C7.mp3' },
      baseUrl: '/audio/piano/',
    });
    expect(tone.notes.at(-1)!.pitch).toBe('C7');
  });
});
