import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { unitsText } from './rhythm-text';

const t = i18n.t.bind(i18n);

describe('T5 texts', () => {
  it('says every length from 1 sixteenth to 4 beats, the semínima being one beat', () => {
    expect(unitsText(t, 1)).toBe('1/4 de tempo');
    expect(unitsText(t, 2)).toBe('1/2 tempo');
    expect(unitsText(t, 3)).toBe('3/4 de tempo');
    expect(unitsText(t, 4)).toBe('1 tempo');
    expect(unitsText(t, 6)).toBe('1 tempo e meio');
    expect(unitsText(t, 7)).toBe('1 tempo + 3/4 de tempo');
    expect(unitsText(t, 10)).toBe('2 tempos e meio');
    expect(unitsText(t, 16)).toBe('4 tempos');
    // no length runs forever (a group of 3 colcheias lasts 6 sixteenths)
    for (let units = 1; units <= 64; units++) expect(unitsText(t, units)).not.toBe('');
  });
});
