import { parsePitchedNote as p, midiOf, toScientificPitch } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import type { StaffTextQuestion } from '@clube/games';
import {
  countFromSol,
  neighbourFeedback,
  staffAnswerText,
  staffNameFeedback,
  staffNoteWithPlace,
  staffTextFeedback,
  staffTextQuestion,
  staffTouchFeedback,
} from './staff-game-text';

const t = i18n.t.bind(i18n);

describe('T3 texts', () => {
  it('counts from the Sol of the clef to a note inside the staff', () => {
    const path = (note: string) => countFromSol(p(note)).map(toScientificPitch);
    expect(path('B4')).toEqual(['G4', 'A4', 'B4']);
    expect(path('E4')).toEqual(['G4', 'F4', 'E4']);
    expect(path('G4')).toEqual([]);
    // outside the staff there is another explanation
    expect(path('C4')).toEqual([]);
    expect(path('G5')).toEqual([]);
  });

  it('explains a mistake from the Sol, and the neighbours in T3.3 by their place', () => {
    expect(staffNameFeedback(t, p('B4'), false, 'T3.4').line).toBe('Sol, Lá, Si: a 3ª linha é o Si.');
    expect(staffNameFeedback(t, p('A4'), false, 'T3.3').line).toBe('É o espaço logo acima do Sol.');
    expect(staffNameFeedback(t, p('F4'), false, 'T3.3').line).toBe('É o espaço logo abaixo do Sol.');
    expect(staffNameFeedback(t, p('C4'), false, 'T3.5').line).toBe(t('staff.names.middleCLine'));
  });

  it('T3.7: the name comes with the place, so the two Sol are told apart', () => {
    expect(['G4', 'G5', 'C5', 'D4'].map((n) => staffNoteWithPlace(t, p(n)))).toEqual([
      'Sol da 2ª linha',
      'Sol em cima da pauta',
      'Dó do 3º espaço',
      'Ré embaixo da pauta',
    ]);
  });

  it('same name in another octave: "de cima" and "de baixo"', () => {
    const { title, line } = staffTouchFeedback(t, p('E4'), midiOf(p('E5')), false);
    expect(line).toBe('Você tocou o Mi de cima. A 1ª linha é o Mi de baixo.');
    expect(title).toBe('Era o Mi de baixo.');
  });
});

describe('T4 v2.0 texts', () => {
  const outside: Omit<StaffTextQuestion, 'correctIndex'> = {
    kind: 'staffText',
    index: 0,
    ask: 'whichOutside',
    clef: true,
    clefSign: 'bass',
    notes: [p('F2')],
    options: ['belowSpace1', 'belowLine1', 'belowSpace2', 'belowLine2'],
  };

  it('SUP: places outside the staff, counted from it, and how to count after a mistake', () => {
    expect(staffTextQuestion(t, outside)).toBe('Onde está a nota, fora da pauta?');
    expect(outside.options.map((o) => staffAnswerText(t, o))).toEqual([
      '1º espaço embaixo',
      '1ª linha embaixo',
      '2º espaço embaixo',
      '2ª linha embaixo',
    ]);
    expect(staffTextFeedback(t, outside, 'belowSpace1', true)).toEqual({
      title: 'Isso!',
      line: 'A nota está no 1º espaço embaixo da pauta.',
    });
    expect(staffTextFeedback(t, outside, 'belowLine1', false)).toEqual({
      title: 'Ela está na 1ª linha embaixo.',
      line: 'Conte a partir da pauta: espaço, linha, espaço, linha.',
    });
  });

  it('REL: how three notes moved, with their names', () => {
    const q: Omit<StaffTextQuestion, 'correctIndex'> = {
      ...outside,
      ask: 'movement',
      notes: [p('G2'), p('A2'), p('A2')],
      options: ['upUp', 'upSame', 'upDown', 'sameUp'],
    };
    expect(staffTextQuestion(t, q)).toBe('Como a melodia andou?');
    expect(staffTextFeedback(t, q, 'upSame', false)).toEqual({
      title: 'A melodia fez: subiu, repetiu.',
      line: 'As notas são Sol, Lá, Lá.',
    });
  });

  it('VIZ: the name of the neighbour, from the note shown', () => {
    expect(neighbourFeedback(t, p('F3'), 'above', true)).toEqual({
      title: 'Isso! É o Sol.',
      line: 'Logo acima do Fá vem o Sol.',
    });
    expect(neighbourFeedback(t, p('F3'), 'below', false).line).toBe('Logo abaixo do Fá vem o Mi.');
  });
  describe('T3 v2.0', () => {
    const two = (ask: StaffTextQuestion['ask'], options: StaffTextQuestion['options']) =>
      ({ ...outside, ask, clef: true, notes: [p('E4'), p('B4')], options }) as Omit<StaffTextQuestion, 'correctIndex'>;

    it('DR: sobe ou desce, without names', () => {
      const q = two('direction', ['ascending', 'descending']);
      expect(staffTextQuestion(t, q)).toBe('A melodia sobe ou desce?');
      expect(q.options.map((o) => staffAnswerText(t, o))).toEqual(['Sobe', 'Desce']);
      expect(staffTextFeedback(t, q, 'ascending', false)).toEqual({
        title: 'A melodia sobe.',
        line: 'A Nota 2 está mais alta na pauta: é mais aguda.',
      });
    });

    it('CI: igual, mais grave ou mais aguda, on the same clef', () => {
      const q = two('compareSame', ['lower', 'same', 'higher']);
      expect(staffTextQuestion(t, q)).toBe('A Nota 2 é igual, mais grave ou mais aguda que a Nota 1?');
      expect(staffTextFeedback(t, q, 'same', false)).toEqual({
        title: 'São iguais.',
        line: 'As duas notas estão no mesmo lugar da pauta: é a mesma nota.',
      });
      expect(staffTextFeedback(t, q, 'higher', true).line).toBe('A Nota 2 está mais alta na pauta.');
    });

    it('CT: the order of the two notes on the keyboard', () => {
      const q = two('keyOrder', ['note1Left', 'note1Right']);
      expect(staffTextQuestion(t, q)).toBe('Qual teclado mostra as notas na mesma ordem?');
      expect(q.options.map((o) => staffAnswerText(t, o))).toEqual(['O 1 à esquerda', 'O 1 à direita']);
      expect(staffTextFeedback(t, q, 'note1Left', false)).toEqual({
        title: 'Era o teclado com o 1 à esquerda.',
        line: 'A Nota 1 é a mais grave: no teclado, fica à esquerda da Nota 2.',
      });
    });

    it('SG: the line of the clef, on a staff without notes', () => {
      const q = { ...two('clefLine', ['line1', 'line2']), notes: [] };
      expect(staffTextQuestion(t, q)).toBe('Em que linha a clave de sol marca o Sol?');
      expect(q.options.map((o) => staffAnswerText(t, o))).toEqual(['1ª linha', '2ª linha']);
      expect(staffTextFeedback(t, q, 'line2', false)).toEqual({
        title: 'Era a 2ª linha.',
        line: 'A clave de sol começa a se enrolar na 2ª linha: a nota dessa linha é o Sol.',
      });
    });

    it('RG: the Mi mais agudo or mais grave of two', () => {
      const q = {
        ...two('whichRegister', ['note1', 'note2']),
        notes: [p('E5'), p('E4')],
        letter: 'E' as const,
        register: 'higher' as const,
      };
      expect(staffTextQuestion(t, q)).toBe('Qual delas é o Mi mais agudo?');
      expect(staffTextQuestion(t, { ...q, register: 'lower' })).toBe('Qual delas é o Mi mais grave?');
      expect(staffTextFeedback(t, q, 'note1', false)).toEqual({
        title: expect.stringContaining('1') as string,
        line: 'Os dois são Mi. O mais agudo fica mais alto na pauta: é a Nota 1.',
      });
    });

    it('TR: four notes, three moves; no names in T3.2', () => {
      const q = {
        ...two('movement', ['upUpUp', 'upSameDown', 'downUpSame', 'downDownDown']),
        notes: [p('E4'), p('F4'), p('F4'), p('E4')],
      };
      expect(staffAnswerText(t, 'upSameDown')).toBe('Subiu, repetiu, desceu');
      expect(staffTextFeedback(t, q, 'upSameDown', false, 'T3.2')).toEqual({
        title: 'A melodia fez: subiu, repetiu, desceu.',
        line: 'Compare cada nota com a seguinte.',
      });
    });
  });
});
