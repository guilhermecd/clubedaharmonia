import type { FindPrompt } from '@clube/games';
import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { runKeys } from '../games/text-keyboard';
import { findFeedback, findMistake, findPromptText, nameFeedback, nameQuestionText } from './keyboard-text';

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

describe('T2 v2.0: Antes e depois (T2.5)', () => {
  it('the order of the names and the way are said in the question', () => {
    expect(nameQuestionText(t, { type: 'before', letter: 'G', inOrder: true })).toBe(
      'Na ordem das notas naturais, qual vem antes do Sol?',
    );
    expect(nameQuestionText(t, { type: 'between', low: 'B', high: 'D', direction: 'up' })).toBe(
      'Indo para o agudo, qual nota natural fica entre o Si e o Ré?',
    );
    expect(nameQuestionText(t, { type: 'between', low: 'B', high: 'D', direction: 'down' })).toBe(
      'Indo para o grave, qual nota natural fica entre o Ré e o Si?',
    );
    expect(nameQuestionText(t, { type: 'gap', sequence: ['G', 'F', null, 'D'], direction: 'down' })).toBe(
      'Que nota falta? Os nomes vão para o grave.',
    );
    // 1.0 keeps its words
    expect(nameQuestionText(t, { type: 'before', letter: 'G' })).toBe('Que nota vem antes do Sol?');
  });

  it('the feedback says the names go on after the Si, higher, and back before the Dó, lower', () => {
    expect(nameFeedback(t, { type: 'after', letter: 'B', inOrder: true }, 'C', false).line).toBe(
      'Depois do Si, os nomes voltam ao Dó, numa altura mais aguda.',
    );
    expect(nameFeedback(t, { type: 'before', letter: 'C', inOrder: true }, 'B', true).line).toBe(
      'Antes do Dó vem o Si, numa altura mais grave.',
    );
    expect(nameFeedback(t, { type: 'between', low: 'B', high: 'D', direction: 'down' }, 'C', true).line).toBe(
      'Indo para o grave: Ré, Dó, Si.',
    );
    expect(nameFeedback(t, { type: 'gap', sequence: ['G', 'F', null, 'D'], direction: 'down' }, 'E', false).line).toBe(
      'Confira cada vizinha, indo para o grave: Sol, Fá, Mi, Ré.',
    );
  });

  it('the run sounds in Dó4–Si5, by neighbouring keys, the way it goes', () => {
    expect(runKeys(['A', 'B', 'C', 'D'], 'up').keys).toEqual([69, 71, 72, 74]);
    expect(runKeys(['D', 'C', 'B'], 'down').keys).toEqual([74, 72, 71]);
    expect(runKeys(['D', 'C', 'B'], 'down').view.first).toMatchObject({ note: { letter: 'B' }, octave: 4 });
  });
});

describe('T2 v2.0: Os nomes se repetem (T2.6)', () => {
  it('R3 asks to select all, and nothing says how many', () => {
    const text = findPromptText(t, { type: 'allNotes', letter: 'C' }, 0);
    expect(text.title).toBe('Selecione todos os Dós deste teclado');
    expect(`${text.title} ${text.hint}`).not.toMatch(/\d/);
    // 1.0 keeps its hint with the count
    expect(findPromptText(t, { type: 'allNotes', letter: 'C' }, 3).hint).toBe('São 3 no teclado.');
  });

  it('R3 feedback: ~ looks off screen, ✗ says a key had another name', () => {
    const prompt = { type: 'allNotes', letter: 'C' } as const;
    // Dó3, Dó4, Dó5
    expect(findFeedback(t, prompt, [48], 'partial', [48, 60, 72], undefined, true, true).line).toBe(
      'Os nomes se repetem: confira também as teclas fora da parte visível.',
    );
    expect(findFeedback(t, prompt, [48, 50], 'wrong', [48, 60, 72], undefined, true, true).line).toBe(
      'Marque só os Dós: alguma tecla marcada tinha outro nome.',
    );
  });

  it('R1 asks for the next one, and a farther key with the name is not it', () => {
    const prompt = { type: 'octave', letter: 'C', direction: 'up', nearest: true } as const;
    expect(findPromptText(t, prompt, 1).title).toBe('Toque o próximo Dó mais agudo que a tecla marcada');
    // lit Dó3 (48): Dó5 (72) is farther than Dó4 (60)
    expect(findFeedback(t, prompt, [72], 'wrong', [60]).line).toBe(
      'Esse também é um Dó, mas não é o próximo. O próximo fica 7 teclas brancas para a direita.',
    );
    expect(findFeedback(t, prompt, [60], 'correct', [60]).line).toBe(
      'É outro Dó, uma oitava para o lado pedido: 8 teclas brancas contando as duas.',
    );
  });
});
