import { describe, expect, it } from 'vitest';
import {
  FIGURES,
  FIGURE_UNITS,
  beatsOf,
  doubleOf,
  figureOfUnits,
  figureParts,
  figureRatio,
  groupUnits,
  halfOf,
  isBeamable,
  isRightStem,
  parsePitchedNote,
  rhythmEvents,
  rhythmSignature,
  soundsTheSame,
  totalUnits,
  type RhythmGroup,
} from './index';

const note = (figure: RhythmGroup['figure'], count = 1): RhythmGroup => ({ figure, rest: false, count });
const rest = (figure: RhythmGroup['figure']): RhythmGroup => ({ figure, rest: true, count: 1 });
const p = parsePitchedNote;

describe('figures and their values (T5: semínima = 1 beat, in whole sixteenths)', () => {
  it('each figure lasts twice the next one: 16, 8, 4, 2, 1', () => {
    expect(FIGURES.map((f) => FIGURE_UNITS[f])).toEqual([16, 8, 4, 2, 1]);
    FIGURES.slice(1).forEach((f, i) => expect(FIGURE_UNITS[FIGURES[i]!]).toBe(2 * FIGURE_UNITS[f]));
  });

  it('values in beats are exact fractions: 4, 2, 1, 1/2, 1/4', () => {
    expect(FIGURES.map((f) => beatsOf(FIGURE_UNITS[f]))).toEqual([
      { numerator: 4, denominator: 1 },
      { numerator: 2, denominator: 1 },
      { numerator: 1, denominator: 1 },
      { numerator: 1, denominator: 2 },
      { numerator: 1, denominator: 4 },
    ]);
    // the beat is a choice of the lesson: with the mínima as the beat, the semínima is 1/2
    expect(beatsOf(4, 8)).toEqual({ numerator: 1, denominator: 2 });
  });

  it('head, stem and flags tell the figures apart', () => {
    expect(figureParts('whole')).toEqual({ openHead: true, stem: false, flags: 0 });
    expect(figureParts('half')).toEqual({ openHead: true, stem: true, flags: 0 });
    expect(figureParts('quarter')).toEqual({ openHead: false, stem: true, flags: 0 });
    expect(figureParts('eighth').flags).toBe(1);
    expect(figureParts('sixteenth').flags).toBe(2);
    expect(FIGURES.filter(isBeamable)).toEqual(['eighth', 'sixteenth']);
  });

  it('ratios, doubles and halves only inside the five figures', () => {
    expect(figureRatio('whole', 'sixteenth')).toBe(16);
    expect(figureRatio('half', 'eighth')).toBe(4);
    expect(figureRatio('eighth', 'half')).toBeUndefined();
    expect(doubleOf('quarter')).toBe('half');
    expect(doubleOf('whole')).toBeUndefined();
    expect(halfOf('sixteenth')).toBeUndefined();
    expect(halfOf('half')).toBe('quarter');
    expect(figureOfUnits(3)).toBeUndefined();
  });

  it('a rest lasts as long as the figure of the same name, and a group as its notes together', () => {
    expect(totalUnits([rest('whole')])).toBe(16);
    expect(groupUnits(note('eighth', 4))).toBe(8);
    expect(totalUnits([note('half'), note('eighth', 2), rest('quarter')])).toBe(16);
  });
});

describe('what a written rhythm sounds like', () => {
  it('a sustained mínima and two semínimas last the same, with 1 and 2 attacks', () => {
    const long = rhythmEvents([note('half')]);
    const two = rhythmEvents([note('quarter', 2)]);
    expect(long).toEqual([{ start: 0, length: 8, sound: true }]);
    expect(two).toEqual([
      { start: 0, length: 4, sound: true },
      { start: 4, length: 4, sound: true },
    ]);
    expect(totalUnits([note('half')])).toBe(totalUnits([note('quarter', 2)]));
    expect(soundsTheSame([note('half')], [note('quarter', 2)])).toBe(false);
  });

  it('a beam changes nothing: two colcheias joined or with flags sound the same', () => {
    expect(soundsTheSame([note('eighth', 2)], [note('eighth'), note('eighth')])).toBe(true);
  });

  it('the place of a rest matters, and silences side by side are one', () => {
    const sRbS = [note('quarter'), rest('quarter'), note('eighth', 2), note('quarter')];
    const sbRS = [note('quarter'), note('eighth', 2), rest('quarter'), note('quarter')];
    expect(rhythmSignature(sRbS)).toBe('0+4,8+2,10+2,12+4|16');
    expect(soundsTheSame(sRbS, sbRS)).toBe(false);
    expect(soundsTheSame([rest('quarter'), rest('quarter'), note('half')], [rest('half'), note('half')])).toBe(true);
    expect(rhythmEvents([rest('eighth'), rest('eighth')])).toEqual([{ start: 0, length: 4, sound: false }]);
  });

  it('the same notes ending later are another rhythm (the end counts)', () => {
    expect(soundsTheSame([note('quarter')], [note('quarter'), rest('quarter')])).toBe(false);
  });
});

describe('stems of a lone note in one voice (T5-O04)', () => {
  const up = { direction: 'up', side: 'right' } as const;
  const down = { direction: 'down', side: 'left' } as const;

  it('below the 3rd line up on the right, above it down on the left', () => {
    expect(isRightStem(p('E4'), 'treble', up)).toBe(true);
    expect(isRightStem(p('E4'), 'treble', down)).toBe(false);
    expect(isRightStem(p('D5'), 'treble', down)).toBe(true);
    expect(isRightStem(p('D5'), 'treble', up)).toBe(false);
    expect(isRightStem(p('G2'), 'bass', up)).toBe(true);
    expect(isRightStem(p('B3'), 'bass', down)).toBe(true);
  });

  it('on the 3rd line both ways are right, each on its side', () => {
    expect(isRightStem(p('B4'), 'treble', up)).toBe(true);
    expect(isRightStem(p('B4'), 'treble', down)).toBe(true);
    expect(isRightStem(p('D3'), 'bass', up)).toBe(true);
    expect(isRightStem(p('B4'), 'treble', { direction: 'up', side: 'left' })).toBe(false);
    expect(isRightStem(p('B4'), 'treble', { direction: 'down', side: 'right' })).toBe(false);
  });
});
