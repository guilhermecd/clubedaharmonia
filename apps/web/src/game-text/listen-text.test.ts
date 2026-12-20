import { type ListenOption, type ListenQuestion, STATEMENT_PAIRS, rightStatement } from '@clube/games';
import { parsePitchedNote as p } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { gapLine, listenFeedback, listenQuestionText, optionLabel, staffPlacesLabel } from './listen-text';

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

describe('T3.7 Ouça na pauta (v2.0): texts', () => {
  const staff = (...names: string[]): ListenOption => ({ kind: 'staff', value: notes(...names) });
  const v2 = { kind: 'listen', index: 0, sounds: [], mustHear: true, replayAfterAnswer: true } as const;

  it('the staves say their places, never the names nor a shape that tells them apart', () => {
    expect(staffPlacesLabel(t, notes('E4', 'F4', 'G4'))).toBe('notas na 1ª linha, no 1º espaço, na 2ª linha');
    expect(staffPlacesLabel(t, notes('A4'))).toBe('a nota no 2º espaço');
  });

  it('AM and AX: what the staves share, and the notes heard after the answer', () => {
    const right = staff('G4', 'A4', 'G4', 'A4');
    const am: Listen = { ...v2, prompt: 'staffMelody', options: [staff('G4', 'A4', 'B4', 'A4'), right] };
    expect(listenQuestionText(t, am).hint).toBe('As duas pautas começam na mesma nota.');
    expect(listenFeedback(t, am, right, am.options[0]!, false)).toEqual({
      title: 'Era a Opção 2.',
      line: 'Você ouviu Sol, Lá, Sol, Lá.',
    });
    expect(listenFeedback(t, am, right, right, true).title).toBe('Isso!');
  });

  it('AF: the melody from the written note, and its last note', () => {
    const af: Listen = {
      ...v2,
      prompt: 'lastNote',
      options: [staff('F4'), staff('B4')],
      written: notes('G4', 'A4', 'B4'),
      shown: 1,
    };
    expect(listenQuestionText(t, af)).toEqual({
      title: 'Qual é a última nota da melodia?',
      hint: 'A melodia começa na nota escrita.',
    });
    expect(listenFeedback(t, af, af.options[1]!, af.options[0]!, false)).toEqual({
      title: 'Era a Opção 2.',
      line: 'Você ouviu Sol, Lá, Si: a última é Si.',
    });
  });

  it('AR: the second note lower, the same or higher', () => {
    const ar: Listen = {
      ...v2,
      prompt: 'nextNote',
      options: [staff('A4', 'G4'), staff('A4', 'A4'), staff('A4', 'B4')],
    };
    expect(listenQuestionText(t, ar).hint).toBe('A primeira nota é a mesma nas três pautas.');
    expect(listenFeedback(t, ar, ar.options[1]!, ar.options[1]!, true)).toEqual({
      title: 'Isso!',
      line: 'A primeira nota é Lá; a segunda é Lá, a mesma nota.',
    });
    expect(listenFeedback(t, ar, ar.options[0]!, ar.options[2]!, false).line).toBe(
      'A primeira nota é Lá; a segunda é Sol, mais grave.',
    );
  });
});

describe('T2 v2.0 Ouça e descubra as notas (T2.7): texts', () => {
  const names = (...v: string[]): ListenOption => ({ kind: 'names', value: v as never });
  // Ré4, Mi4, Fá4
  const up: Listen = {
    kind: 'listen',
    index: 0,
    prompt: 'whichNames',
    sounds: [],
    options: [names('D', 'C', 'B'), names('D', 'E', 'F')],
    startLetter: 'D',
    melodyKeys: [62, 64, 65],
  };

  it('says the first name in the question, and the melody by name after it', () => {
    expect(listenQuestionText(t, up)).toEqual({ title: 'Começa no Ré. Qual sequência você ouviu?' });
    expect(listenFeedback(t, up, up.options[1]!, up.options[1]!, true)).toEqual({
      title: 'Isso!',
      line: 'Começou no Ré e subiu de branca em branca: Ré, Mi, Fá.',
    });
  });

  it('a repeated note: listen to each move', () => {
    // Mi4, Fá4, Fá4, Mi4
    const q: Listen = { ...up, prompt: 'missingName', startLetter: 'E', melodyKeys: [64, 65, 65, 64] };
    expect(gapLine(t, ['E', 'F', null, 'E'])).toBe('Mi, Fá, ___, Mi');
    expect(gapLine(t, ['E', 'F', null, 'E'], 'F')).toBe('Mi, Fá, Fá, Mi');
    expect(listenFeedback(t, q, names('F'), names('G'), false)).toEqual({
      title: 'Faltava o Fá.',
      line: 'A melodia: Mi, Fá, Fá, Mi. Ouça cada movimento: uma nota pode se repetir sem mudar de altura.',
    });
  });

  it('A5: the key by its number, and the last one by name', () => {
    const keys: ListenOption[] = [60, 64, 65].map((value) => ({ kind: 'key', value }));
    const q: Listen = { ...up, prompt: 'lastKey', options: keys, startLetter: 'D', melodyKeys: [62, 64, 64, 65] };
    expect(listenQuestionText(t, q)).toEqual({
      title: 'Ouça a melodia. Qual tecla é a última?',
      hint: 'A melodia começa na tecla acesa, o Ré. Escolha uma tecla numerada e toque em Pronto.',
    });
    expect(listenFeedback(t, q, keys[2]!, keys[1]!, false)).toEqual({
      title: 'Era a tecla 3.',
      line: 'A melodia: Ré, Mi, Mi, Fá. A última tecla é o Fá.',
    });
  });
});

describe('T1 v2.0: texts', () => {
  it('CC: every pair has its two sentences, and the right one is a or b, never in the id', () => {
    for (const pair of Object.keys(STATEMENT_PAIRS)) {
      for (const side of ['a', 'b']) expect(t(`statements.${pair}.${side}` as never)).not.toMatch(/^statements\./);
      expect(rightStatement(pair)).toMatch(/\.(a|b)$/);
    }
    // half of the pairs have the right sentence first
    expect(Object.values(STATEMENT_PAIRS).filter((side) => side === 'a')).toHaveLength(5);
  });

  it('CL, CP and AR: the lines of the sheet, with no metaphor and no note name', () => {
    const cl: Listen = {
      kind: 'listen',
      index: 0,
      prompt: 't1HasPitch',
      sounds: [],
      options: [
        { kind: 'text', value: 'withPitch' },
        { kind: 'text', value: 'withoutPitch' },
      ],
    };
    expect(listenFeedback(t, cl, cl.options[1]!, cl.options[0]!, false)).toEqual({
      title: 'Ouça de novo.',
      line: 'Neste som, não há uma nota bem definida. Os dois tipos de som podem fazer música.',
    });
    const cp: Listen = {
      ...cl,
      prompt: 't1WhichWithoutPitch',
      options: [
        { kind: 'text', value: 'sound1' },
        { kind: 'text', value: 'sound2' },
      ],
    };
    expect(listenFeedback(t, cp, cp.options[1]!, cp.options[1]!, true)).toEqual({
      title: 'Isso!',
      line: 'No Som 2, não há uma nota bem definida.',
    });
    const ar: Listen = {
      ...cl,
      prompt: 't1SecondPitch',
      options: [
        { kind: 'text', value: 'secondLower' },
        { kind: 'text', value: 'secondHigher' },
      ],
    };
    expect(listenFeedback(t, ar, ar.options[0]!, ar.options[1]!, false)).toEqual({
      title: 'Mais grave.',
      line: 'Ouça os dois de novo: o segundo som é mais grave.',
    });
  });
});
