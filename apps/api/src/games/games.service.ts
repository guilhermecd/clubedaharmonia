import { drawTrebleReadingRound, newSeed } from '@clube/games';
import { Injectable } from '@nestjs/common';
import type { LightningRoundDto, LightningStage } from './dto/lightning-round.dto.js';

@Injectable()
export class GamesService {
  /** Draws a Lightning round. The seed comes back so the same round can be redrawn and graded later. */
  drawLightningRound(stage: LightningStage, seed: number = newSeed()): LightningRoundDto {
    const questions = drawTrebleReadingRound(seed).map((q) => ({
      index: q.index,
      note: { letter: q.note.note.letter, accidental: q.note.note.accidental, octave: q.note.octave },
      options: q.options.map((o) => ({ letter: o.letter, accidental: o.accidental })),
      correctIndex: q.correctIndex,
    }));
    return { stage, seed, questions };
  }
}
