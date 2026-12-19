import type { FindPrompt } from '@clube/games';
import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { findFeedback, findMistake, findPromptText } from './keyboard-text';

const t = i18n.t.bind(i18n);

describe('T2 v2.0: Ache no instrumento', () => {
  it('G3 asks for the white key between two black keys of the group of 3, without names', () => {
    const between12: FindPrompt = { type: 'inside', size: 3, gap: 1 };
    const between23: FindPrompt = { type: 'inside', size: 3, gap: 2 };
    expect(findPromptText(t, between12, 1).title).toBe('Toque a branca entre a 1ª e a 2ª preta do grupo de 3');
    expect(findPromptText(t, between23, 1).title).toBe('Toque a branca entre a 2ª e a 3ª preta do grupo de 3');
    // Sol4 (67) right, Lá4 (69) tapped
    expect(findFeedback(t, between12, [69], 'wrong', [67]).line).toBe(
      'A certa fica entre a 1ª e a 2ª preta do grupo de 3. Ela acendeu no teclado.',
    );
    expect(findFeedback(t, between23, [69], 'correct', [69]).line).toBe(
      'É a branca entre a 2ª e a 3ª preta do grupo de 3.',
    );
    expect(findMistake(t, between12, [69], [67]).right).toBe('a branca entre a 1ª e a 2ª preta do grupo de 3');
    // the group of 2 keeps the words of 1.0
    expect(findPromptText(t, { type: 'inside', size: 2 }, 1).title).toBe('Toque a branca entre as 2 pretas');
  });

  it('a black key where a natural note is asked: look among the white keys, the black ones have names too', () => {
    const asked: FindPrompt = { type: 'note', letter: 'C' };
    // Dó♯4 (61) tapped, Dó4 (60) right
    expect(findFeedback(t, asked, [61], 'wrong', [60], undefined, true)).toEqual({
      title: 'Era o Dó.',
      line: 'Nesta atividade, procure a nota natural nas teclas brancas. As pretas também têm nomes, que veremos depois.',
    });
    // version 1.0 keeps its words
    expect(findFeedback(t, asked, [61], 'wrong', [60]).line).toBe(
      'Essa tecla preta ainda não tem nome. Procure entre as brancas.',
    );
    // a white key tapped: the distance, as before
    expect(findFeedback(t, asked, [62], 'wrong', [60], undefined, true).line).toBe(
      'Você tocou o Ré. O Dó vem logo antes.',
    );
    const step: FindPrompt = { type: 'step', letter: 'C', direction: 'up' };
    expect(findFeedback(t, step, [61], 'wrong', [62], undefined, true).line).toMatch(/^Nesta atividade/);
  });
});
