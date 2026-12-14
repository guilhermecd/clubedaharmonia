import { midiOf } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { drawTrailRound, gradeAnswer, isPlayableSubstage, publicQuestion } from '../keyboard';
import { HIGHEST, LISTEN_TYPES, LOWEST, type ListenQuestion, midiOfPitchName } from '.';

const SEEDS = Array.from({ length: 40 }, (_, i) => i * 7919 + 3);
const rounds = (substage: string, level: number) =>
  SEEDS.map((seed) => drawTrailRound(substage, level, seed) as ListenQuestion[]);
const pitches = (q: ListenQuestion) => q.sounds.map((s) => s.events.map((e) => midiOfPitchName(e.pitch!)));
const right = (q: ListenQuestion) => q.options[q.correctIndex]!;

describe('Ouça e responda', () => {
  it('every T1 part and T2.7 has its types per level of the sheet', () => {
    expect(Object.fromEntries(Object.entries(LISTEN_TYPES).map(([id, l]) => [id, l.length]))).toEqual({
      'T1.1': 1,
      'T1.2': 6,
      'T1.3': 4,
      'T1.4': 4,
      'T1.5': 3,
      'T1.6': 4,
      'T1.7': 2,
      'T2.7': 3,
    });
    for (const id of Object.keys(LISTEN_TYPES)) expect(isPlayableSubstage(id)).toBe(true);
  });

  it('notes stay from Sol3 to Dó6 (the voice sings an octave lower), and the same seed gives the same round', () => {
    for (const [id, levels] of Object.entries(LISTEN_TYPES)) {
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

  it('T1.1: piano and xylophone can be sung; noises and drums cannot', () => {
    const isNoise = (s: ListenQuestion['sounds'][number]) => !!s.events[0]!.noise;
    const heard = new Set<string>();
    for (const q of rounds('T1.1', 1).flat()) {
      const noises = q.sounds.map(isNoise);
      for (const s of q.sounds) heard.add(s.events[0]!.noise ?? s.events[0]!.instrument!);
      if (q.prompt === 'singable') expect(right(q)).toEqual({ kind: 'text', value: noises[0] ? 'no' : 'yes' });
      else {
        // one sound of its kind, and that is the answer
        const wanted = q.prompt !== 'whichMusical';
        expect(noises.filter((n) => n === wanted)).toHaveLength(1);
        expect(noises[q.correctIndex]).toBe(wanted);
        expect(q.sounds).toHaveLength(q.prompt === 'onlyNoise' ? 3 : 2);
      }
    }
    // the sounds of the old level 2 are here too
    for (const sound of ['piano', 'xylophone', 'snare', 'bassdrum', 'claps']) expect(heard).toContain(sound);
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
        if (q.prompt === 'secondPitch') {
          expect(right(q).value).toBe(b > a ? 'secondHigher' : 'secondLower');
        } else {
          const wanted = q.prompt === 'higher' ? Math.max(a, b) : Math.min(a, b);
          expect(q.correctIndex).toBe([a, b].indexOf(wanted));
        }
      }
    });
    const places = { lowest: 0, middleOne: 1, highest: 2 } as const;
    for (const q of rounds('T1.2', 5).flat()) {
      const notes = pitches(q).map((p) => p[0]!);
      const sorted = [...notes].sort((x, y) => x - y);
      expect(notes[q.correctIndex]).toBe(sorted[places[q.prompt as keyof typeof places]]);
    }
    const regionOf = (m: number) => (m <= 59 ? 'low' : m <= 71 ? 'middle' : 'high');
    for (const q of rounds('T1.2', 6).flat()) {
      const names = pitches(q).map((p) => regionOf(p[0]!));
      if (q.prompt === 'region') expect(right(q)).toEqual({ kind: 'text', value: names[0] });
      else {
        expect(new Set(names).size).toBe(3);
        expect(names[q.correctIndex]).toBe('middle');
      }
    }
  });

  it('T1.3: words, arrows and drawings say the same thing; "ficou igual" only from level 3', () => {
    for (const level of [1, 2, 3]) {
      const questions = rounds('T1.3', level).flat();
      for (const q of questions) {
        const [a, b] = pitches(q)[0]! as [number, number];
        const way = b > a ? 'up' : b < a ? 'down' : 'same';
        const drawn = way === 'up' ? [0, 1] : [1, 0];
        expect(right(q).value).toEqual(right(q).kind === 'contour' ? drawn : way);
        expect(q.options).toHaveLength(level === 3 && right(q).kind !== 'contour' ? 3 : 2);
      }
      expect(new Set(questions.map((q) => right(q).kind))).toEqual(new Set(['text', 'arrow', 'contour']));
      expect(questions.some((q) => right(q).value === 'same')).toBe(level === 3);
    }
  });

  it('T1.3 level 4: the right drawing is the shape of the notes', () => {
    for (const q of rounds('T1.3', 4).flat()) {
      const notes = pitches(q)[0]!;
      const order = [...notes].sort((x, y) => x - y);
      const heights = notes.map((n) => order.indexOf(n));
      if (q.prompt === 'contour') {
        expect(right(q).value).toEqual(heights);
        expect([2, 3]).toContain(q.options.length);
      } else {
        const turns = notes.at(-1)! < notes.at(-2)! && notes[1]! > notes[0]!;
        expect(right(q).value).toBe(turns ? 'upDown' : notes[1]! > notes[0]! ? 'up' : 'down');
      }
    }
  });

  it('T1.4 and T1.5: only the length, or only the force, changes', () => {
    const wantedOf = { shorter: Math.min, longer: Math.max, softer: Math.min, louder: Math.max } as const;
    const check = (q: ListenQuestion, values: [number, number], less: string, more: string) => {
      const [a, b] = values;
      const wanted = wantedOf[q.prompt as keyof typeof wantedOf];
      if (wanted) expect(q.correctIndex).toBe(values.indexOf(wanted(a, b)));
      else expect(right(q).value).toBe(b > a ? more : less);
    };
    for (const q of rounds('T1.4', 1).flat()) {
      const [a, b] = q.sounds.map((s) => s.events[0]!);
      expect([a!.pitch, a!.gain]).toEqual([b!.pitch, b!.gain]);
      expect([a!.duration, b!.duration].sort()).toEqual([0.5, 2]);
      check(q, [a!.duration, b!.duration], 'lastsLess', 'lastsMore');
    }
    for (const q of rounds('T1.4', 4).flat()) {
      const lengths = q.sounds.map((s) => s.events[0]!.duration);
      expect(lengths[q.correctIndex]).toBe(q.prompt === 'shortest' ? 0.5 : 2);
    }
    for (const q of rounds('T1.5', 1).flat()) {
      const [a, b] = q.sounds.map((s) => s.events[0]!);
      expect([a!.pitch, a!.duration]).toEqual([b!.pitch, b!.duration]);
      check(q, [a!.gain, b!.gain], 'softer', 'louder');
    }
    for (const q of rounds('T1.5', 3).flat()) {
      const grows = q.sounds.map((s) => s.events.at(-1)!.gain > s.events[0]!.gain);
      if (q.prompt === 'dynamicsChange') expect(right(q).value).toBe(grows[0] ? 'louder' : 'softer');
      else expect(grows[q.correctIndex]).toBe(q.prompt === 'whichGrew');
    }
  });

  it('T1.6: the figures include the instrument heard; two sounds have it once, or are compared', () => {
    for (const level of [1, 4]) {
      for (const q of rounds('T1.6', level).flat()) {
        const heard = q.sounds.map((s) => s.events[0]!.instrument);
        if (q.prompt === 'instrument') {
          expect(right(q)).toEqual({ kind: 'instrument', value: heard[0] });
          expect(q.options).toHaveLength(level === 1 ? 2 : 4);
        } else if (q.prompt === 'whichInstrument') {
          expect(heard[q.correctIndex]).toBe(q.instrument);
          expect(heard[1 - q.correctIndex]).not.toBe(q.instrument);
        } else {
          expect(right(q).value).toBe(heard[0] === heard[1] ? 'isSame' : 'isOther');
        }
      }
    }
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
