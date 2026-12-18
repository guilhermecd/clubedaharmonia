import { type ListenOption, type ListenQuestion } from '@clube/games';
import { parsePitchedNote as p } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { listenFeedback, listenQuestionText, optionLabel } from './listen-text';

const t = i18n.t.bind(i18n);
type Listen = Omit<ListenQuestion, 'correctIndex'>;
const notes = (...names: string[]) => names.map((n) => p(n));

describe('T4.8 Ouça nas duas claves: texts', () => {
  const right: ListenOption = { kind: 'staff', value: notes('C4', 'D4', 'E4', 'D4'), clefSign: 'bass' };
  const other: ListenOption = { kind: 'staff', value: notes('C4', 'D4', 'C4', 'D4'), clefSign: 'treble' };
  const ap: Listen = { kind: 'listen', index: 0, prompt: 'clefMelody', sounds: [], options: [other, right] };

  it('AP: the staff options say their clef, never the names; after the answer, the notes and the clef', () => {
    expect(optionLabel(t, right)).toBe('a pauta na clave de fá que sobe e desce');
    expect(listenQuestionText(t, ap).hint).toBe('Olhe a clave de cada pauta.');
    expect(listenFeedback(t, ap, right, other, false)).toEqual({
      title: 'Era a Opção 2.',
      line: 'As notas são Dó, Ré, Mi, Ré, na clave de fá. Ouça de novo: as notas acendem na pauta.',
    });
  });

  it('PA: the sound and the notes of the staff', () => {
    const pa: Listen = {
      kind: 'listen',
      index: 0,
      prompt: 'soundOfStaff',
      sounds: [],
      options: [
        { kind: 'text', value: 'sound1' },
        { kind: 'text', value: 'sound2' },
      ],
      written: notes('D3', 'E3', 'F3', 'E3'),
      clefSign: 'bass',
    };
    expect(listenFeedback(t, pa, pa.options[1]!, pa.options[0]!, false)).toEqual({
      title: 'Era o Som 2.',
      line: 'As notas são Ré, Mi, Fá, Mi, na clave de fá.',
    });
  });

  it('AR: lower, equal or higher than the written note', () => {
    const ar: Listen = {
      kind: 'listen',
      index: 0,
      prompt: 'secondToWritten',
      sounds: [],
      options: (['secondLower', 'equal', 'secondHigher'] as const).map((value) => ({ kind: 'text', value })),
      written: notes('C4', 'B3'),
      clefSign: 'treble',
      shown: 1,
    };
    expect(listenFeedback(t, ar, ar.options[0]!, ar.options[1]!, false)).toEqual({
      title: 'Mais grave.',
      line: 'A nota escrita é Dó; a segunda é Si, mais grave.',
    });
  });
});
