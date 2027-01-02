import type { MeterScore } from '@clube/games';
import { type PrintedSign, accidentalOfSign, noteAtStep } from '@clube/theory';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MeterScoreView } from './MeterScoreView';
import { Staff } from './Staff';
import { staffView, withSigns } from './staff-drawing';

vi.mock('./staff-drawing', async (original) => ({
  ...(await original<object>()),
  drawStaff: vi.fn(async () => {}),
}));
vi.mock('./meter-drawing', async (original) => ({
  ...(await original<object>()),
  drawMeter: vi.fn(async () => {}),
}));

afterEach(cleanup);

const SIGNS = ['sharp', 'flat', 'natural'] as const satisfies readonly PrintedSign[];
const written = (step: number, sign: PrintedSign) => {
  const natural = noteAtStep(step, 'treble');
  return { ...natural, note: { ...natural.note, accidental: accidentalOfSign(sign) ?? 0 } };
};
/** Width and height of what is drawn, as the page gives them. */
const shape = () => {
  const { aspectRatio, width } = screen.getByRole('img').style;
  cleanup();
  return { aspectRatio, width };
};

describe('the part of a staff that is shown', () => {
  it('stays as it is when it already shows the signs whole', () => {
    const plain = { top: 20, height: 84 };
    for (const sign of SIGNS) {
      for (let step = -2; step <= 8; step++) expect(withSigns(plain, [{ step, sign }])).toEqual(plain);
    }
    expect(withSigns(plain, [{ step: 13, sign: 'none' }])).toEqual(plain);
  });

  it('grows only on the side of the sign cut, and only as far as it goes', () => {
    const plain = { top: 20, height: 84 };
    // ♭ on the space over the staff (Sol♭5): 3 units were cut
    expect(withSigns(plain, [{ step: 9, sign: 'flat' }])).toEqual({ top: 17, height: 87 });
    // ♯ two ledger lines under it (Lá♯3), in the room that was there for the head
    expect(staffView({ withText: false, tall: 'below', signs: [{ step: -4, sign: 'sharp' }] })).toEqual({
      top: 24,
      height: 90,
    });
  });
});

describe('Ponha na pauta with a sign to choose', () => {
  it('never changes its height while the note moves and the sign changes', () => {
    const shapes = new Set<string>();
    for (let step = 5; step <= 12; step++) {
      for (const sign of ['none', ...SIGNS] as const) {
        render(
          <Staff
            tall
            signsBetween={{ minStep: 5, maxStep: 12 }}
            label="staff"
            notes={[{ note: written(step, sign), sign }]}
          />,
        );
        shapes.add(shape().aspectRatio);
      }
    }
    expect([...shapes]).toHaveLength(1);
  });
});

describe('a written bar', () => {
  const score = (step: number, sign: PrintedSign): MeterScore => ({
    clef: 'treble',
    notes: [{ figure: 'whole', rest: false, pitch: written(step, sign), sign }],
    bars: [],
    end: 'final',
  });
  const draw = (one: MeterScore) => {
    render(<MeterScoreView score={one} label="bar" />);
    return shape();
  };

  it('gets taller for a sign that was cut, with the notes of the same size', () => {
    const inside = draw(score(4, 'flat'));
    const over = draw(score(12, 'flat'));
    expect(over.width).toBe(inside.width);
    expect(over.aspectRatio).not.toBe(inside.aspectRatio);
  });

  it('stays as it is when no sign was cut', () => {
    for (const sign of SIGNS) expect(draw(score(9, sign))).toEqual(draw(score(4, sign)));
  });
});
