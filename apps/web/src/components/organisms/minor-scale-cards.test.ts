import { T11 } from '@clube/games';
import { midiOf, parsePitchedNote } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { DRAWN } from './PitchCardExample';

/** T11: what each card plays, written here by hand from the examples of the YAML (`levels[].card`). */
const DO_MAIOR = [60, 62, 64, 65, 67, 69, 71, 72];
const LA_MENOR = [57, 59, 60, 62, 64, 65, 67, 69];
const RE_MAIOR = [62, 64, 66, 67, 69, 71, 73, 74];
const RE_MENOR = [62, 64, 65, 67, 69, 70, 72, 74];
const MI_MENOR = [64, 66, 67, 69, 71, 72, 74, 76];
const EXPECTED: Record<string, readonly number[] | null> = {
  'T11.1.N1': [...RE_MAIOR, ...RE_MENOR],
  'T11.1.N2': [64, 66, 68, 69, 71, 73, 75, 76, ...MI_MENOR],
  'T11.2.N1': LA_MENOR,
  'T11.2.N2': MI_MENOR,
  'T11.2.N3': [...RE_MENOR].reverse(),
  'T11.3.N1': [...DO_MAIOR, ...LA_MENOR],
  'T11.3.N2': [...DO_MAIOR, 60, 62, 63, 65, 67, 68, 70, 72],
  // key signatures alone: nothing to hear
  'T11.4.N1': null,
  'T11.4.N2': null,
  'T11.5.N1': [67, 69, 68, 69],
  'T11.5.N2': [65, 68, 69],
  'T11.5.N3': [57, 59, 60, 62, 64, 65, 68, 69],
  'T11.6.N1': [69, 71, 73, 74],
  'T11.6.N2': [69, 71, 73, 74, 74, 72, 70, 69],
  'T11.6.N3': [69, 71, 73, 74, 72, 70, 69],
  'T11.7.N1': [62, 64, 66, 67],
  'T11.7.N2': [64, 64, 63, 62],
  'T11.8.N1': [...RE_MAIOR, ...RE_MENOR],
  'T11.8.N2': [...LA_MENOR, 57, 59, 60, 62, 64, 65, 68, 69, 57, 59, 60, 62, 64, 66, 68, 69],
  'T11.8.N3': [68, 69, 67, 69],
  'T11.9.N1': [70, 71, 72, 73],
  'T11.9.N2': [62, 65, 69],
  'T11.10.N1': null,
};

describe('the cards of T11: the pitches sent to the audio', () => {
  it('there is a line here for every level', () => {
    const levels = T11.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => `${s.id}.N${i + 1}`));
    expect(Object.keys(EXPECTED)).toEqual(levels);
  });

  it.each(Object.entries(EXPECTED))('%s', (card, expected) => {
    const sound = DRAWN[card]?.sound?.();
    expect(sound?.events.map((e) => midiOf(parsePitchedNote(e.pitch!))) ?? null).toEqual(expected);
  });
});
