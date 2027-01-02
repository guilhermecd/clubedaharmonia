import { act, fireEvent, render, screen } from '@testing-library/react';
import { type ComponentType, useState } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadInstrument, playSound, stopSounds } from '../audio/sounds';
import { settings } from '../settings/settings';
import { IntervalsTab } from './IntervalsTab';
import { KeyboardTab } from './KeyboardTab';
import { ScalesTab } from './ScalesTab';
import { CLEAN_INTERVALS } from './intervals-state';
import { CLEAN } from './keyboard-state';
import type { LabTabProps } from './lab-tab';
import { CLEAN_SCALES } from './scales-state';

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

/** A tab with its state kept outside it, as the screen does. */
function Kept<State>({ Tab, clean }: { Tab: ComponentType<LabTabProps<State>>; clean: State }) {
  const [state, setState] = useState(clean);
  return (
    <MemoryRouter>
      <Tab state={state} onState={setState} names onNames={() => {}} />
    </MemoryRouter>
  );
}
const open = () => render(<Kept Tab={KeyboardTab} clean={CLEAN} />);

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

  /** The key a pitch sent to the piano is, counted here and not by the app. */
  const keyOf = (pitch: string) => {
    const [, letter, signs, octave] = /^([A-G])([#b]*)(\d)$/.exec(pitch)!;
    const sign = [...signs!].reduce((sum, c) => sum + (c === '#' ? 1 : -1), 0);
    return 12 * (Number(octave) + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter as 'C']! + sign;
  };
  const LETTER_KEYS = { Dó: 60, Ré: 62, Mi: 64, Fá: 65, Sol: 67, Lá: 69, Si: 71 };

  it('scales: the eight notes up and down, one attack each, on every tonic', async () => {
    render(<Kept Tab={ScalesTab} clean={CLEAN_SCALES} />);
    /** Semitones over the tonic, written by hand: up, and down when it is another. */
    const SCALES: [string, string, number[], number[]?][] = [
      ['Maior e menores', 'Maior', [0, 2, 4, 5, 7, 9, 11, 12]],
      ['Maior e menores', 'Menor natural', [0, 2, 3, 5, 7, 8, 10, 12]],
      ['Maior e menores', 'Menor harmônica', [0, 2, 3, 5, 7, 8, 11, 12]],
      ['Maior e menores', 'Menor melódica', [0, 2, 3, 5, 7, 9, 11, 12], [0, 2, 3, 5, 7, 8, 10, 12]],
      ['Modos gregos', 'Jônio', [0, 2, 4, 5, 7, 9, 11, 12]],
      ['Modos gregos', 'Dórico', [0, 2, 3, 5, 7, 9, 10, 12]],
      ['Modos gregos', 'Frígio', [0, 1, 3, 5, 7, 8, 10, 12]],
      ['Modos gregos', 'Lídio', [0, 2, 4, 6, 7, 9, 11, 12]],
      ['Modos gregos', 'Mixolídio', [0, 2, 4, 5, 7, 9, 10, 12]],
      ['Modos gregos', 'Eólio', [0, 2, 3, 5, 7, 8, 10, 12]],
      ['Modos gregos', 'Lócrio', [0, 1, 3, 5, 6, 8, 10, 12]],
    ];
    const SIGNS = { '♯ Sustenido': 1, '♮ Bequadro': 0, '♭ Bemol': -1 };
    let heard = 0;
    for (const [family, type, up, down = up] of SCALES) {
      fireEvent.click(screen.getByRole('radio', { name: family }));
      for (const [name, natural] of Object.entries(LETTER_KEYS)) {
        // from a tonic that has every type
        fireEvent.click(button('Lá'));
        fireEvent.click(button('♮ Bequadro'));
        fireEvent.click(screen.getByText(type));
        fireEvent.click(button(name));
        for (const [sign, alter] of Object.entries(SIGNS)) {
          // less usual: it explains, and shows nothing else
          if (!screen.queryByRole('button', { name: sign })) continue;
          fireEvent.click(button(sign));
          for (const [listen, order] of [
            ['Subir', up],
            ['Descer', [...down].reverse()],
          ] as const) {
            tone.notes.length = 0;
            fireEvent.click(button(listen));
            await pass(1);
            expect(sent().map(keyOf), `${name} ${sign} ${type} ${listen}`).toEqual(
              order.map((semitones) => natural + alter + semitones),
            );
            expect(tone.notes.every((n, i) => i === 0 || n.at > tone.notes[i - 1]!.at)).toBe(true);
            heard++;
          }
        }
      }
    }
    expect(heard).toBe(2 * 165);
  }, 60_000);

  it('the melodic minor going down: the staff and the keys show the natural one, and then come back', async () => {
    render(<Kept Tab={ScalesTab} clean={CLEAN_SCALES} />);
    fireEvent.click(button('Lá'));
    fireEvent.click(button('Menor melódica'));
    const up = 'Pauta com clave de sol: Lá, Si, Dó, Ré, Mi, Fá♯, Sol♯, Lá';
    const down = 'Pauta com clave de sol: Lá, Si, Dó, Ré, Mi, Fá, Sol, Lá';
    expect(screen.getByRole('img')).toHaveAccessibleName(up);
    fireEvent.click(button('Descer'));
    await pass(100);
    expect(screen.getByRole('img')).toHaveAccessibleName(down);
    expect(lit()).toEqual(['81']);
    await pass(500);
    expect(lit()).toEqual(['79']);
    await pass(6000);
    expect(screen.getByRole('img')).toHaveAccessibleName(up);
    expect(lit()).toEqual([]);
    // another scale in the middle of it: nothing of the one before is left
    fireEvent.click(button('Descer'));
    await pass(300);
    fireEvent.click(button('Menor harmônica'));
    expect(audible()).toEqual([]);
    expect(screen.getByRole('img')).toHaveAccessibleName('Pauta com clave de sol: Lá, Si, Dó, Ré, Mi, Fá, Sol♯, Lá');
  });

  it('the 42 intervals from every note: together and one by one', async () => {
    render(<Kept Tab={IntervalsTab} clean={CLEAN_INTERVALS} />);
    /** Semitones, written by hand. */
    const LISTS: Record<string, Record<string, number>> = {
      Principais: {
        ...{ '1J': 0, '2m': 1, '2M': 2, '3m': 3, '3M': 4, '4J': 5, '4A': 6 },
        ...{ '5d': 6, '5J': 7, '6m': 8, '6M': 9, '7m': 10, '7M': 11, '8J': 12 },
      },
      'Aum. e dim.': {
        ...{ '1A': 1, '2d': 0, '2A': 3, '3d': 2, '3A': 5, '4d': 4 },
        ...{ '5A': 8, '6d': 7, '6A': 10, '7d': 9, '7A': 12, '8d': 11, '8A': 13 },
      },
      Compostos: {
        ...{ '9m': 13, '9M': 14, '9A': 15, '10m': 15, '10M': 16, '11J': 17, '11A': 18 },
        ...{ '12d': 18, '12J': 19, '12A': 20, '13m': 20, '13M': 21, '14m': 22, '14M': 23, '15J': 24 },
      },
    };
    const option = (short: string) => screen.getByText(short, { selector: 'button' });
    let heard = 0;
    for (const [list, intervals] of Object.entries(LISTS)) {
      for (const [short, semitones] of Object.entries(intervals)) {
        // from a note that has them all
        fireEvent.click(screen.getByRole('radio', { name: 'Principais' }));
        fireEvent.click(option('5J'));
        fireEvent.click(button('Sol'));
        fireEvent.click(button('♮ Bequadro'));
        fireEvent.click(screen.getByRole('radio', { name: list }));
        fireEvent.click(option(short));
        for (const [name, natural] of Object.entries(LETTER_KEYS)) {
          fireEvent.click(button(name));
          tone.notes.length = 0;
          fireEvent.click(button('Uma a uma'));
          await pass(1);
          const from = sent().map(keyOf)[0]!;
          expect(Math.abs(from - natural)).toBeLessThanOrEqual(1);
          expect(sent().map(keyOf), `${name} ${short}`).toEqual([from, from + semitones]);
          expect(tone.notes[1]!.at).toBeGreaterThan(tone.notes[0]!.at);
          // the recordings up to Dó7 only when a note needs them
          expect(tone.samplers.at(-1)!.includes('C7'), `${name} ${short}`).toBe(from + semitones > 84);
          tone.notes.length = 0;
          fireEvent.click(button('Ouvir juntas'));
          await pass(1);
          expect(sent().map(keyOf)).toEqual(semitones === 0 ? [from] : [from, from + semitones]);
          expect(new Set(tone.notes.map((n) => n.at)).size).toBe(1);
          heard++;
        }
      }
    }
    expect(heard).toBe(42 * 7);
  }, 60_000);

  it('a uníssono one by one: the same key twice, each of its two notes in turn', async () => {
    const { container } = render(<Kept Tab={IntervalsTab} clean={CLEAN_INTERVALS} />);
    fireEvent.click(button('Uníssono justo, Dó'));
    const listed = () =>
      [...container.querySelectorAll('li')].map((li) => li.querySelector('[data-sounding]') !== null);
    fireEvent.click(button('Uma a uma'));
    await pass(100);
    expect(lit()).toEqual(['60']);
    expect(listed()).toEqual([false, true]);
    await pass(500);
    expect(lit()).toEqual(['60']);
    expect(listed()).toEqual([true, false]);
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
