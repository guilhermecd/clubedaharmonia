import { midiOf } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { drawTrailRound, gradeAnswer, isPlayableSubstage, publicQuestion } from '../keyboard';
import { HIGHEST, LISTEN_DRAWERS, LOWEST, type ListenQuestion, midiOfPitchName, optionKey } from '.';

const SEEDS = Array.from({ length: 40 }, (_, i) => i * 7919 + 3);
const rounds = (substage: string, level: number) =>
  SEEDS.map((seed) => drawTrailRound(substage, level, seed) as ListenQuestion[]);
const pitches = (q: ListenQuestion) => q.sounds.map((s) => s.events.map((e) => midiOfPitchName(e.pitch!)));
const right = (q: ListenQuestion) => q.options[q.correctIndex]!;

describe('Ouça e responda', () => {
  it('every T1 part and T2.7 has a drawer per level of the sheet', () => {
    expect(Object.fromEntries(Object.entries(LISTEN_DRAWERS).map(([id, l]) => [id, l.length]))).toEqual({
      'T1.1': 2,
      'T1.2': 6,
      'T1.3': 4,
      'T1.4': 4,
      'T1.5': 3,
      'T1.6': 4,
      'T1.7': 2,
      'T2.7': 3,
    });
    for (const id of Object.keys(LISTEN_DRAWERS)) expect(isPlayableSubstage(id)).toBe(true);
  });

  it('notes stay from Sol3 to Dó6 (the voice sings an octave lower), and the same seed gives the same round', () => {
    for (const [id, levels] of Object.entries(LISTEN_DRAWERS)) {
      levels.forEach((_, i) => {
        for (const round of rounds(id, i + 1)) {
          for (const q of round) {
            for (const e of q.sounds.flatMap((s) => s.events)) {
              if (!e.pitch) continue;
              const m = midiOfPitchName(e.pitch);
              if (e.instrument === 'voice')
                expect(m).toBeGreaterThanOrEqual(50); // Ré3
              else expect([m >= LOWEST, m <= HIGHEST]).toEqual([true, true]);
            }
          }
        }
        expect(drawTrailRound(id, i + 1, 42)).toEqual(drawTrailRound(id, i + 1, 42));
      });
    }
  });

  it('the same right answer never comes more than 3 times in a row', () => {
    for (const [id, levels] of Object.entries(LISTEN_DRAWERS)) {
      levels.forEach((_, i) => {
        for (const round of rounds(id, i + 1)) {
          const keys = round.map((q) => optionKey(right(q)));
          for (let k = 3; k < keys.length; k++) {
            expect(new Set(keys.slice(k - 3, k + 1)).size, `${id} nível ${i + 1}`).toBeGreaterThan(1);
          }
        }
      });
    }
  });

  it('T1.1: a piano or xylophone note can be sung; a noise or a drum cannot', () => {
    for (const level of [1, 2]) {
      for (const q of rounds('T1.1', level).flat()) {
        const event = q.sounds[0]!.events[0]!;
        expect(right(q)).toEqual({ kind: 'text', value: event.noise ? 'no' : 'yes' });
        if (level === 2 && !event.noise) expect(event.instrument).toBe('xylophone');
        if (level === 2 && event.noise) expect(['snare', 'bassdrum']).toContain(event.noise);
      }
    }
  });

  it('T1.2: the gap of each level, and the right sound is the higher (or lower) one', () => {
    const gaps = [
      [12, 14],
      [7, 9],
      [3, 4],
      [2, 2],
    ];
    gaps.forEach(([min, max], i) => {
      for (const q of rounds('T1.2', i + 1).flat()) {
        const [a, b] = pitches(q).map((p) => p[0]!) as [number, number];
        expect(Math.abs(a - b)).toBeGreaterThanOrEqual(min!);
        expect(Math.abs(a - b)).toBeLessThanOrEqual(max!);
        const wanted = q.prompt === 'higher' ? Math.max(a, b) : Math.min(a, b);
        expect(q.correctIndex).toBe([a, b].indexOf(wanted));
      }
    });
    for (const q of rounds('T1.2', 6).flat()) {
      const m = pitches(q)[0]![0]!;
      const name = m <= 59 ? 'low' : m <= 71 ? 'middle' : 'high';
      expect(right(q)).toEqual({ kind: 'text', value: name });
    }
  });

  it('T1.3 level 4: the right drawing is the shape of the notes', () => {
    for (const q of rounds('T1.3', 4).flat()) {
      const notes = pitches(q)[0]!;
      const heights = (right(q).value as number[]).map((h) => h);
      const order = [...notes].sort((x, y) => x - y);
      expect(notes.map((n) => order.indexOf(n))).toEqual(heights);
      expect([2, 3]).toContain(q.options.length);
    }
  });

  it('T1.4 and T1.5: only the length, or only the force, changes', () => {
    for (const q of rounds('T1.4', 1).flat()) {
      const [a, b] = q.sounds.map((s) => s.events[0]!);
      expect([a!.pitch, a!.gain]).toEqual([b!.pitch, b!.gain]);
      expect([a!.duration, b!.duration].sort()).toEqual([0.5, 2]);
    }
    for (const q of rounds('T1.5', 1).flat()) {
      const [a, b] = q.sounds.map((s) => s.events[0]!);
      expect([a!.pitch, a!.duration]).toEqual([b!.pitch, b!.duration]);
      expect(q.sounds[q.correctIndex]!.events[0]!.gain).toBe(1);
    }
  });

  it('T1.6: the options include the instrument heard; level 4 shows 4 of the 5', () => {
    for (const q of rounds('T1.6', 4).flat()) {
      expect(right(q)).toEqual({ kind: 'instrument', value: q.sounds[0]!.events[0]!.instrument });
      expect(q.options).toHaveLength(4);
    }
    for (const q of rounds('T1.6', 1).flat()) expect(q.options.map((o) => o.value).sort()).toEqual(['flute', 'piano']);
  });

  it('T1.7: the two sounds differ only in what the right answer says', () => {
    for (const q of rounds('T1.7', 2).flat()) {
      const [a, b] = q.sounds.map((s) => s.events[0]!) as unknown as [Record<string, unknown>, Record<string, unknown>];
      const differs = ['pitch', 'duration', 'gain', 'instrument'].filter((k) => a[k] !== b[k]);
      const change = { pitch: 'pitch', duration: 'duration', gain: 'dynamics', instrument: 'timbre' } as const;
      // a timbre change keeps the note, so only `instrument` differs
      expect(differs.map((k) => change[k as keyof typeof change])).toEqual([right(q).value]);
    }
  });

  it('T2.7: white keys, one step at a time; level 3 options start on the given note and differ in direction', () => {
    for (const level of [1, 2, 3]) {
      for (const q of rounds('T2.7', level).flat()) {
        const keys = pitches(q)[0]!;
        expect(keys).toEqual(q.melodyKeys);
        expect(keys.length).toBeGreaterThanOrEqual(3);
        expect(keys.length).toBeLessThanOrEqual(5);
        for (let i = 1; i < keys.length; i++) expect([1, 2]).toContain(Math.abs(keys[i]! - keys[i - 1]!));
        if (level === 3) {
          const names = q.options.map((o) => o.value as string[]);
          expect(new Set(names.map((n) => n[0]))).toEqual(new Set([q.startLetter]));
          expect(new Set(names.map((n) => n.join())).size).toBe(names.length);
          expect([2, 3]).toContain(q.options.length);
        }
      }
    }
  });

  it('T2.8 mixes the keyboard parts with the melodies of T2.7', () => {
    const kinds = new Set(SEEDS.flatMap((seed) => drawTrailRound('T2.8', 1, seed).map((q) => q.kind)));
    expect(kinds).toContain('listen');
    expect(kinds).toContain('find');
  });

  it('grades by option, and the public question has no answer', () => {
    const q = rounds('T1.2', 1)[0]![0]!;
    expect(gradeAnswer(q, { optionIndex: q.correctIndex }).result).toBe('correct');
    expect(gradeAnswer(q, { optionIndex: 1 - q.correctIndex }).result).toBe('wrong');
    expect(publicQuestion(q)).not.toHaveProperty('correctIndex');
    expect(midiOf({ note: { letter: 'G', accidental: 0 }, octave: 3 })).toBe(LOWEST);
  });
});
