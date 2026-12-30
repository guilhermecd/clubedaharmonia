import { T12 } from '@clube/games';
import { midiOf, parsePitchedNote } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { DRAWN } from './PitchCardExample';

/**
 * T12: what each card plays, written here by hand from `CARTOES-E-OBJETIVOS-ALUNO.md`: a list for each
 * attack, with the keys that start together.
 */
const EXPECTED: Record<string, readonly (readonly number[])[] | null> = {
  'T12.1.N1': [[62, 69], [62, 65, 69], [62], [65], [69]],
  'T12.1.N2': [[64, 67, 71]],
  // letters alone
  'T12.2.N1': null,
  'T12.2.N2': [[70], [66]],
  'T12.3.N1': [
    [67, 71, 74],
    [67, 70, 74],
  ],
  'T12.3.N2': [[65, 69, 72]],
  'T12.4.N1': [
    [57, 61, 64],
    [57, 60, 64],
  ],
  'T12.4.N2': [[55, 58, 62]],
  'T12.5.N1': [
    [57, 60, 63],
    [57, 60, 64],
  ],
  'T12.5.N2': [[64, 67, 70]],
  'T12.6.N1': [
    [67, 71, 75],
    [67, 71, 74],
  ],
  'T12.6.N2': [[62, 66, 70]],
  'T12.7.N1': [
    [64, 68, 71],
    [64, 67, 71],
    [64, 67, 70],
    [64, 68, 72],
  ],
  'T12.7.N2': [
    [65, 69, 72],
    [65, 68, 72],
  ],
  // symbols alone
  'T12.7.N3': null,
  'T12.7.N4': [
    [62, 66, 70],
    [50, 54, 58],
  ],
  'T12.8.N1': [[67, 72, 76]],
  'T12.8.N2': [
    [65, 69, 72],
    [69, 72, 77],
    [60, 65, 69],
  ],
  'T12.8.N3': [
    [59, 62, 67],
    [59, 67, 74],
  ],
  'T12.9.N1': [
    [62, 66, 69],
    [62, 65, 69],
    [62, 65, 68],
    [62, 66, 70],
  ],
  'T12.9.N2': [[65], [65, 68, 72]],
  'T12.9.N3': [[64], [64, 67, 71], [67, 71, 76], [59, 64, 67]],
  'T12.10.N1': [[69, 72, 76]],
  'T12.10.N2': [[67, 71, 74], [64, 67, 71], [64], [64, 67, 71]],
  'T12.11.N1': [[65], [65, 69, 72], [69, 72, 77]],
};

describe('the cards of T12: the attacks sent to the audio', () => {
  it('there is a line here for every level', () => {
    const levels = T12.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => `${s.id}.N${i + 1}`));
    expect(Object.keys(EXPECTED)).toEqual(levels);
  });

  it.each(Object.entries(EXPECTED))('%s', (card, expected) => {
    const sound = DRAWN[card]?.sound?.();
    const attacks = new Map<number, number[]>();
    for (const e of sound?.events ?? [])
      attacks.set(e.at, [...(attacks.get(e.at) ?? []), midiOf(parsePitchedNote(e.pitch!))]);
    expect(sound ? [...attacks].sort(([a], [b]) => a - b).map(([, keys]) => keys) : null).toEqual(expected);
  });

  it('what is drawn on a staff is what sounds, chord by chord', () => {
    for (const [card, { chords, sound }] of Object.entries(DRAWN)) {
      if (!chords) continue;
      const heard = new Set(sound!().events.map((e) => midiOf(parsePitchedNote(e.pitch!))));
      for (const n of chords.flatMap((c) => c.notes)) expect(heard, card).toContain(midiOf(n));
    }
  });

  it('T12.10.N2: each chord of the bars lasts its four beats, the second right after the first', () => {
    const events = DRAWN['T12.10.N2']!.sound!().events.slice(0, 6);
    const [first, second] = [events[0]!, events[3]!];
    expect(first.at).toBe(0);
    expect(second.at - first.at).toBeCloseTo(second.duration, 0);
    expect(new Set(events.map((e) => e.duration)).size).toBe(1);
  });
});
