import { type Letter, parsePitchedNote as p, toScientificPitch } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { barePlace, countToNote, readReason, sitsText } from './clef-text';

const t = i18n.t.bind(i18n);
const reason = (note: string, clef: 'treble' | 'bass', substage: string, chosen?: Letter) =>
  readReason(t, p(note), clef, { substage, chosen });

describe('T4 texts', () => {
  it('counts from the Fá, and outside the staff from the first note out of it', () => {
    const path = (note: string, clef: 'treble' | 'bass') => countToNote(p(note), clef).map(toScientificPitch);
    expect(path('D3', 'bass')).toEqual(['F3', 'E3', 'D3']);
    expect(path('F3', 'bass')).toEqual([]);
    expect(path('B5', 'treble')).toEqual(['G5', 'A5', 'B5']);
    expect(path('C2', 'bass')).toEqual(['F2', 'E2', 'D2', 'C2']);
    expect(path('G5', 'treble')).toEqual([]);
  });

  it('explains a mistake with the sentences of the sheet', () => {
    expect(reason('G3', 'bass', 'T4.1')).toBe('É o espaço logo acima do Fá.');
    expect(reason('D3', 'bass', 'T4.2')).toBe('Fá, Mi, Ré: a 3ª linha é o Ré.');
    expect(reason('F3', 'bass', 'T4.2', 'D')).toBe('Seria Ré na clave de sol. Na clave de fá, a 4ª linha é o Fá.');
    expect(reason('E3', 'bass', 'T4.2', 'C')).toBe('Seria Dó na clave de sol. Na clave de fá, o 3º espaço é o Mi.');
    expect(reason('B3', 'bass', 'T4.4', 'G')).toBe(
      'Seria Sol na clave de sol. Na clave de fá, logo em cima da pauta fica o Si.',
    );
    expect(reason('B5', 'treble', 'T4.3')).toBe('Sol, Lá, Si: é o Si, logo acima da 1ª linha suplementar.');
    expect(reason('E2', 'bass', 'T4.4')).toBe('Fá, Mi: é o Mi, na 1ª linha suplementar embaixo.');
  });

  it('names the place alone, for Ache o erro', () => {
    expect(barePlace(t, p('C6'), 'treble')).toBe('2ª linha suplementar em cima');
    expect(barePlace(t, p('D4'), 'treble')).toBe('logo embaixo da pauta');
    expect(barePlace(t, p('D3'), 'bass')).toBe('3ª linha');
  });

  it('says where a note sits', () => {
    expect(sitsText(t, p('F3'), 'bass')).toBe('O Fá fica na 4ª linha, entre os pontinhos.');
    expect(sitsText(t, p('C4'), 'bass')).toBe('O Dó central fica na 1ª linha suplementar em cima.');
    expect(sitsText(t, p('G5'), 'treble')).toBe('O Sol fica logo em cima da pauta.');
  });
});
