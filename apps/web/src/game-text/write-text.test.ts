import { parsePitchedNote as p } from '@clube/theory';
import type { PublicQuestion } from '@clube/games';
import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { findFeedback, keySequenceFeedback } from './keyboard-text';
import { pairsFeedback, sameNoteFeedback, writeFeedback, writeQuestionText } from './write-text';

const t = i18n.t.bind(i18n);
type Pairs = Extract<PublicQuestion, { kind: 'pairs' }>;
type Place = Extract<PublicQuestion, { kind: 'place' }>;
type SameNote = Extract<PublicQuestion, { kind: 'sameNote' }>;

describe('T4 v2.0: Pares and Ponha na pauta outside the staff', () => {
  it('a space outside the staff is told by its number from the staff, never "0ª linha"', () => {
    const board = (note: string, clefSign?: 'bass') =>
      ({
        kind: 'pairs',
        index: 0,
        cards: [{ note: p(note), ...(clefSign ? { clefSign } : {}) }],
        names: ['G'],
      }) as Pairs;
    const line = (note: string, chosen: 'A', clefSign?: 'bass') =>
      pairsFeedback(t, board(note, clefSign), { missed: 0, chosen }, 'wrong').line;
    expect(line('G5', 'A')).toBe('Na clave de sol, o 1º espaço em cima é o Sol.');
    expect(line('B5', 'A')).toBe('Na clave de sol, o 2º espaço em cima é o Si.');
    expect(line('D4', 'A')).toBe('Na clave de sol, o 1º espaço embaixo é o Ré.');
    expect(line('A5', 'A')).toBe('Na clave de sol, a 1ª linha suplementar em cima é o Lá.');
    expect(line('B3', 'A', 'bass')).toBe('Na clave de fá, o 1º espaço em cima é o Si.');
  });

  it('a transcription written on the place of the other clef: the place changes, the pitch stays', () => {
    // Dó4 on the treble clef (1st ledger line below), to write on the bass clef
    const q = {
      kind: 'place',
      index: 0,
      clefSign: 'bass',
      prompt: { type: 'otherClef', reference: p('C4') },
      start: 3,
      minStep: -4,
      maxStep: 12,
    } as Place;
    const right = 10;
    expect(writeFeedback(t, q, { step: -2, right }, 'wrong').line).toMatch(/a posição muda, mas a altura é a mesma\.$/);
    expect(writeFeedback(t, q, { step: 9, right }, 'wrong').line).not.toMatch(/a altura é a mesma/);
  });

  it('EQ from the bass clef: the same name an octave higher is "mais agudo"', () => {
    const q = { kind: 'sameNote', index: 0, clefSign: 'bass', note: p('C4'), options: [p('C5'), p('C4')] } as SameNote;
    expect(sameNoteFeedback(t, q, 1, false).line).toBe('Na Pauta 1, o Dó é mais agudo.');
  });

  it('Leia e toque: the right name on a key of another octave is told as such', () => {
    const prompt = { type: 'staff', note: p('F3'), clefSign: 'bass' } as const;
    expect(findFeedback(t, prompt, [41], 'partial', [53], 'bass')).toEqual({
      title: 'Quase!',
      line: 'É Fá, mas a nota escrita está em outra oitava.',
    });
  });

  it('Monte a sequência no teclado: exact keys counted, names told, another octave noticed', () => {
    const notes = ['G2', 'A2', 'A2', 'B2'].map((n) => p(n));
    expect(keySequenceFeedback(t, notes, { exact: 4, named: 4 }, 'correct').line).toBe(
      'As 4 teclas estão certas, na ordem.',
    );
    expect(keySequenceFeedback(t, notes, { exact: 2, named: 3 }, 'partial')).toEqual({
      title: 'Quase! 2 de 4 teclas certas.',
      line: 'As notas são Sol, Lá, Lá, Si. Algum nome está certo, mas na tecla de outra oitava.',
    });
    expect(keySequenceFeedback(t, notes, { exact: 0, named: 0 }, 'wrong').title).toBe('Veja as teclas certas.');
  });
});

describe('T3 v2.0: Ponha na pauta with a reference of register', () => {
  it('a name alone, its register, or the Dó central', () => {
    expect(writeQuestionText(t, { type: 'note', letter: 'E' })).toBe('Ponha o Mi');
    expect(writeQuestionText(t, { type: 'note', letter: 'E', register: 'higher' })).toBe('Ponha o Mi mais agudo');
    expect(writeQuestionText(t, { type: 'note', letter: 'E', register: 'lower' })).toBe('Ponha o Mi mais grave');
    expect(writeQuestionText(t, { type: 'note', letter: 'C', register: 'middleC' })).toBe('Ponha o Dó central');
  });
});
