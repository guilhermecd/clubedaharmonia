import { describe, expect, it } from 'vitest';
import {
  CORE_METERS,
  METER_ACCENTS,
  type MeterNote,
  accentsOf,
  barPlaces,
  beatBeams,
  beatFigure,
  beatUnitsOf,
  canTie,
  dottedUnits,
  measureFigure,
  measureUnits,
  meterEvents,
  meterSignature,
  parsePitchedNote,
  rhythmSignature,
  splitMeasures,
  timeSignature,
  totalUnits,
  unitsOf,
} from './index';

const n = (figure: MeterNote['figure'], more: Partial<MeterNote> = {}): MeterNote => ({ figure, rest: false, ...more });
const r = (figure: MeterNote['figure']): MeterNote => ({ figure, rest: true });
const A4 = parsePitchedNote('A4');
const G4 = parsePitchedNote('G4');

describe('time signatures (T6: the denominator is a figure, never a number of beats)', () => {
  it('the core bars hold 8, 12 and 16 sixteenths', () => {
    expect(CORE_METERS.map(measureUnits)).toEqual([8, 12, 16]);
  });

  it('the beat is the figure the denominator names', () => {
    expect(beatFigure(timeSignature(3, 2))).toBe('half');
    expect(beatFigure(timeSignature(3, 4))).toBe('quarter');
    expect(beatFigure(timeSignature(3, 8))).toBe('eighth');
    expect(beatUnitsOf(timeSignature(2, 8))).toBe(2);
  });

  it('capacity is beats times the beat: 3/8 = 6, 2/2 = 16, 4/2 = 32', () => {
    expect(measureUnits(timeSignature(3, 8))).toBe(6);
    expect(measureUnits(timeSignature(2, 2))).toBe(16);
    expect(measureUnits(timeSignature(4, 2))).toBe(32);
  });

  it('one figure fills the bar only when there is one (2/2 semibreve, 2/8 semínima, 3/4 none)', () => {
    expect(measureFigure(timeSignature(2, 2))).toBe('whole');
    expect(measureFigure(timeSignature(4, 4))).toBe('whole');
    expect(measureFigure(timeSignature(2, 8))).toBe('quarter');
    expect(measureFigure(timeSignature(3, 4))).toBeUndefined();
  });

  it('accents F–f, F–f–f, F–f–m–f, repeating every bar', () => {
    expect(METER_ACCENTS[4]).toEqual(['strong', 'weak', 'medium', 'weak']);
    expect(accentsOf(3, 6)).toEqual(['strong', 'weak', 'weak', 'strong', 'weak', 'weak']);
  });
});

describe('the dot adds half of the value', () => {
  it('mínima pontuada 12, semínima pontuada 6, colcheia pontuada 3', () => {
    expect(dottedUnits('half')).toBe(12);
    expect(dottedUnits('quarter')).toBe(6);
    expect(dottedUnits('eighth')).toBe(3);
    expect(() => dottedUnits('sixteenth')).toThrow();
    expect(unitsOf(n('half', { dotted: true }))).toBe(12);
  });

  it('a dotted mínima sounds like a mínima tied to a semínima', () => {
    expect(meterSignature([n('half', { dotted: true })])).toBe(
      meterSignature([n('half', { tie: true }), n('quarter')]),
    );
    expect(totalUnits([n('quarter', { dotted: true }), n('eighth')])).toBe(8);
  });
});

describe('ties: one attack, each figure keeps its written length', () => {
  it('two tied semínimas are one sound of 8, never 16', () => {
    expect(meterEvents([n('quarter', { tie: true }), n('quarter')])).toEqual([{ start: 0, length: 8, sound: true }]);
  });

  it('untied, the same notes are two attacks', () => {
    expect(meterEvents([n('quarter'), n('quarter')])).toHaveLength(2);
    expect(meterSignature([n('quarter'), n('quarter')])).not.toBe(
      meterSignature([n('quarter', { tie: true }), n('quarter')]),
    );
  });

  it('only the same pitch, and never a rest, can be tied', () => {
    expect(canTie(n('quarter', { pitch: A4 }), n('quarter', { pitch: A4 }))).toBe(true);
    expect(canTie(n('quarter', { pitch: A4 }), n('quarter', { pitch: G4 }))).toBe(false);
    expect(canTie(n('quarter'), r('quarter'))).toBe(false);
    expect(() => meterEvents([n('quarter', { tie: true, pitch: A4 }), n('quarter', { pitch: G4 })])).toThrow();
    expect(() => meterEvents([n('quarter', { tie: true })])).toThrow();
  });

  it('a tie over the bar keeps one sound and both bars complete', () => {
    const line = [n('quarter'), n('quarter', { tie: true }), n('quarter'), n('quarter')];
    expect(splitMeasures(line, 8)).toHaveLength(2);
    expect(meterEvents(line).filter((e) => e.sound)).toHaveLength(3);
  });

  it('rests side by side are one silence; the T5 signature agrees without ties', () => {
    const line = [n('quarter'), r('eighth'), r('eighth'), n('half')];
    expect(meterSignature(line)).toBe(rhythmSignature(line));
  });
});

describe('bars', () => {
  it('splits a line into whole bars, or says it cannot', () => {
    expect(splitMeasures([n('half'), n('quarter'), n('quarter'), n('quarter')], 12)).toBeUndefined();
    expect(splitMeasures([n('half'), n('quarter'), n('quarter'), n('half')], 12)).toEqual([
      [n('half'), n('quarter')],
      [n('quarter'), n('half')],
    ]);
    // a mínima would cross the bar line
    expect(splitMeasures([n('quarter'), n('half'), n('quarter')], 8)).toBeUndefined();
  });

  it('places a bar where the sum reaches the capacity, never at the end', () => {
    expect(barPlaces([n('half'), n('quarter'), n('eighth'), n('eighth'), n('half')], 12)).toEqual([2]);
    expect(barPlaces([n('quarter'), n('quarter'), n('quarter'), n('quarter')], 4)).toEqual([1, 2, 3]);
  });

  it('beams the colcheias of each beat apart', () => {
    const eighths = Array.from({ length: 6 }, () => n('eighth'));
    expect(beatBeams(eighths, timeSignature(3))).toEqual([
      [0, 1],
      [2, 3],
      [4, 5],
    ]);
    expect(beatBeams([n('eighth'), r('eighth'), n('eighth'), n('eighth')], timeSignature(2))).toEqual([[2, 3]]);
  });
});
