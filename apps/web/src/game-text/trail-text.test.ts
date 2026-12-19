import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { needsListening } from '../pages/trail-paths';
import { cardText, substageTitle } from './trail-text';

const t = i18n.t.bind(i18n);

describe('T4.8 by content version (stems in 1.0, listening in 2.0)', () => {
  it('the title follows the version; without one, the version the stage plays now (1.0)', () => {
    expect(substageTitle(t, 'T4.8', '2.0')).toBe('Ouça nas duas claves');
    expect(substageTitle(t, 'T4.8', '1.0')).toBe('Hastes');
    expect(substageTitle(t, 'T4.8')).toBe('Hastes');
    // parts that keep their title in 2.0
    expect(substageTitle(t, 'T4.7', '2.0')).toBe('Leia e toque');
  });

  it('the sound is asked for only where the version listens', () => {
    expect(needsListening('T4.8', '2.0')).toBe(true);
    expect(needsListening('T4.8', '1.0')).toBe(false);
    expect(needsListening('T4.8')).toBe(false);
    // T4.9 in 2.0 has AP, PA and AR
    expect(needsListening('T4.9', '2.0')).toBe(true);
    expect(needsListening('T4.7', '2.0')).toBe(false);
  });
});

describe('T2.3 card by content version', () => {
  it('2.0 explains that the names come from the groups and leave the keys in the questions; 1.0 keeps its card', () => {
    expect(cardText(t, 'T2.3', '2.0')?.text).toMatch(
      /não do lugar na tela\. Nas perguntas, os nomes saem das teclas\.$/,
    );
    expect(cardText(t, 'T2.3', '1.0')?.text).toBe(
      'Dó, Ré e Mi moram em volta das 2 pretas. Fá, Sol, Lá e Si, em volta das 3 pretas.',
    );
    expect(cardText(t, 'T2.3')).toEqual(cardText(t, 'T2.3', '1.0'));
    // a part without a card of its own in 2.0 keeps the one of 1.0
    expect(cardText(t, 'T2.2', '2.0')).toEqual(cardText(t, 'T2.2', '1.0'));
  });
});
