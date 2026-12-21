import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { needsListening } from '../pages/trail-paths';
import { cardText, levelText, substageTitle } from './trail-text';

const t = i18n.t.bind(i18n);

describe('texts of the trail, content 2.0 (the only one since phase 6)', () => {
  it('T4.8 is listening on both clefs, not stems', () => {
    expect(substageTitle(t, 'T4.8')).toBe('Ouça nas duas claves');
    expect(substageTitle(t, 'T4.7')).toBe('Leia e toque');
    // the card follows the sheet (T4-O12): the Dó central as reference and the same melody on both clefs
    expect(cardText(t, 'T4.8')).toEqual({
      title: 'Ouça nas duas claves',
      text: expect.stringMatching(/^Comece pelo Dó central.*nas duas claves/),
    });
  });

  it('the sound is asked for only where a level listens', () => {
    expect(needsListening('T4.8')).toBe(true);
    // T4.9 has AP, PA and AR
    expect(needsListening('T4.9')).toBe(true);
    expect(needsListening('T4.7')).toBe(false);
  });

  it('the T2.3 card explains that the names come from the groups and leave the keys in the questions', () => {
    expect(cardText(t, 'T2.3')?.text).toMatch(/não do lugar na tela\. Nas perguntas, os nomes saem das teclas\.$/);
  });

  it('T1 has the titles and levels of 2.0', () => {
    expect(substageTitle(t, 'T1.1')).toBe('Descobrindo os sons');
    expect(levelText(t, 'T1.2', 5)).toBeTruthy();
    expect(levelText(t, 'T1.2', 6)).toBeUndefined();
  });
});
