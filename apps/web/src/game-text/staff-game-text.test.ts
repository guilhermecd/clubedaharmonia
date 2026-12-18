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
});
