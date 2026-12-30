import { STAGES } from '@clube/games';
import { keySignatureOf, keySymbols } from '@clube/theory';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Stamp, StampSlot } from '../Stamp';
import { KEY_PLACES, STAGE_STICKERS, shapeOf } from './catalog';

const built = STAGES.filter((stage) => stage.substages.length > 0);

describe('the sticker catalog (Fase 9.2)', () => {
  it('every stage built has its silhouette, its symbol and a drawing for each of its parts', () => {
    for (const stage of built) {
      const stickers = STAGE_STICKERS[stage.id];
      expect(stickers, stage.id).toBeDefined();
      expect(stickers!.symbol.length, stage.id).toBeGreaterThan(0);
      expect(
        Object.keys(stickers!.parts)
          .map(Number)
          .sort((a, b) => a - b),
        stage.id,
      ).toEqual(stage.substages.map((_, i) => i + 1));
    }
  });

  it('no two parts of a stage share a drawing, and neighbouring stages never share a silhouette', () => {
    for (const stage of built) {
      const drawings = Object.values(STAGE_STICKERS[stage.id]!.parts).map((p) => JSON.stringify(p));
      expect(new Set(drawings).size, stage.id).toBe(drawings.length);
    }
    for (let i = 1; i < STAGES.length; i++) expect(shapeOf(STAGES[i]!.id)).not.toBe(shapeOf(STAGES[i - 1]!.id));
  });

  it('each tier has its own frame; a stage not drawn yet shows its code, never an empty sticker', () => {
    const { container } = render(
      <>
        <Stamp code="T2.3" size={96} label="parte" />
        <Stamp tier="stage" code="T2" size={96} label="etapa" />
        <Stamp code="T13.4" size={96} label="futura" />
      </>,
    );
    const [part, stage, future] = [...container.querySelectorAll('svg')];
    expect(part).toHaveAttribute('data-tier', 'part');
    expect(stage).toHaveAttribute('data-tier', 'stage');
    // the code on its plate, at 16px or more at 96px wide (20 in a 120 box)
    expect(part!.querySelector('text')).toHaveTextContent('T2.3');
    expect(Number(part!.querySelector('text')!.getAttribute('font-size'))).toBeGreaterThanOrEqual(20);
    expect(future!.textContent).toContain('T13.4');
    // the colors are tokens, never loose codes
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });

  it('an empty place shows the outline and the number, named for screen readers', () => {
    const { getByRole } = render(<StampSlot code="T3.4" size={96} label="Espaço da figurinha da parte 4" />);
    const slot = getByRole('img', { name: 'Espaço da figurinha da parte 4' });
    expect(slot).toHaveTextContent('4');
    expect(slot.querySelector('path')).toHaveAttribute('stroke-dasharray');
  });

  it('T9: the key signatures of the stickers are on the places of the convention taught (theory)', () => {
    const places = (tonic: 'D' | 'B', clef: 'treble' | 'bass') =>
      keySymbols(keySignatureOf({ letter: tonic, accidental: tonic === 'B' ? -1 : 0 }), clef).map((s) => s.step);
    expect(KEY_PLACES.gClef.sharp).toEqual(places('D', 'treble'));
    expect(KEY_PLACES.gClef.flat).toEqual(places('B', 'treble'));
    expect(KEY_PLACES.fClef.sharp).toEqual(places('D', 'bass'));
    expect(KEY_PLACES.fClef.flat).toEqual(places('B', 'bass'));
  });
});
