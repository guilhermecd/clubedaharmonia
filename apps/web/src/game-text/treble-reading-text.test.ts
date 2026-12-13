import { type TrebleReadingQuestion, explainAnswer } from '@clube/games';
import { type Letter, note, parsePitchedNote } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { trebleReadingFeedback } from './treble-reading-text';

const t = i18n.t.bind(i18n);
function question(pitch: string, options: Letter[], correctIndex: number): TrebleReadingQuestion {
  return { index: 0, note: parsePitchedNote(pitch), options: options.map((l) => note(l)), correctIndex };
}

describe('Lightning T3 feedback texts', () => {
  const la = question('A4', ['F', 'G', 'A', 'B'], 2);

  it('right answer: "Isso! É Lá." and where it sits', () => {
    expect(trebleReadingFeedback(t, explainAnswer(la, note('A')))).toEqual({
      title: 'Isso! É Lá.',
      line: 'Lá fica no 2º espaço da pauta.',
    });
  });

  it('wrong by one step: "Sol fica na 2ª linha. Lá é o espaço logo acima."', () => {
    expect(trebleReadingFeedback(t, explainAnswer(la, note('G')))).toEqual({
      title: 'Era Lá.',
      line: 'Sol fica na 2ª linha. Lá é o espaço logo acima.',
    });
    expect(trebleReadingFeedback(t, explainAnswer(la, note('B'))).line).toBe(
      'Si fica na 3ª linha. Lá é o espaço logo abaixo.',
    );
  });

  it('wrong by more steps: counts the steps in words', () => {
    expect(trebleReadingFeedback(t, explainAnswer(la, note('F'))).line).toBe(
      'Fá fica no 1º espaço. Lá está dois degraus acima.',
    );
  });

  it('notes outside the staff: below the staff and ledger lines', () => {
    const re = question('D4', ['C', 'D', 'E', 'F'], 1);
    expect(trebleReadingFeedback(t, explainAnswer(re, note('D'))).line).toBe('Ré fica logo embaixo da pauta.');
    const doCentral = question('C4', ['B', 'C', 'D', 'E'], 1);
    expect(trebleReadingFeedback(t, explainAnswer(doCentral, note('C'))).line).toBe(
      'Dó fica na linha suplementar, embaixo da pauta.',
    );
    expect(trebleReadingFeedback(t, explainAnswer(doCentral, note('D'))).line).toBe(
      'Ré fica logo embaixo da pauta. Dó é a linha suplementar logo abaixo.',
    );
    const sol = question('G5', ['E', 'F', 'G', 'A'], 2);
    expect(trebleReadingFeedback(t, explainAnswer(sol, note('G'))).line).toBe('Sol fica logo em cima da pauta.');
  });
});
