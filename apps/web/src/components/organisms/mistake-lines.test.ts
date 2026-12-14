import { describe, expect, it } from 'vitest';
import i18n from '../../i18n';
import { mistakeLines } from './TrailRoundResult';

describe('mistakes at the end of a round', () => {
  it('sound errors are told once per part, notes once per answer', () => {
    const lines = mistakeLines(i18n.t, [
      { right: 'Desceu', chosen: 'Subiu', subject: 'Subiu ou desceu' },
      { right: 'Subiu', chosen: 'Desceu', subject: 'Subiu ou desceu' },
      { right: 'Som 2', chosen: 'Som 1', subject: 'Grave e agudo' },
      { right: 'Ré', chosen: 'Dó' },
      { right: 'Ré', chosen: 'Dó' },
      { right: 'Fá', chosen: 'Mi' },
    ]);
    expect(lines).toEqual([
      'Subiu ou desceu: 2 erros.',
      'Grave e agudo: 1 erro.',
      'Era Ré. Você respondeu Dó. (2 vezes)',
      'Era Fá. Você respondeu Mi.',
    ]);
  });
});
