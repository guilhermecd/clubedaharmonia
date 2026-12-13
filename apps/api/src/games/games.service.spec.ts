import { describe, expect, it } from 'vitest';
import { GamesService } from './games.service.js';

describe('GamesService', () => {
  const service = new GamesService();

  it('draws the same Lightning round again from its seed', () => {
    const round = service.drawLightningRound('T3', 99);
    expect(round.seed).toBe(99);
    expect(round.questions).toHaveLength(10);
    expect(service.drawLightningRound('T3', 99)).toEqual(round);
  });

  it('sends plain notes: letter, accidental and octave', () => {
    const [first] = service.drawLightningRound('T3', 5).questions;
    expect(first?.note).toEqual({ letter: expect.any(String), accidental: 0, octave: expect.any(Number) });
    expect(first?.options).toHaveLength(4);
  });
});
