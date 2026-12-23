import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { weekText } from './week-text';

const t = i18n.t.bind(i18n);

describe('weekText: the days of this week on the start screen', () => {
  it('says only the days played, never the ones missed', () => {
    const w = weekText(t, [true, false, true, false, true, false, false])!;
    expect(w.count).toBe('3 dias nesta semana');
    expect(w.label).toBe('3 dias nesta semana: segunda, quarta e sexta');
    expect(w.initials).toEqual(['S', 'T', 'Q', 'Q', 'S', 'S', 'D']);
  });

  it('one day, in the singular', () => {
    const w = weekText(t, [false, false, false, false, false, false, true])!;
    expect(w.count).toBe('1 dia nesta semana');
    expect(w.label).toBe('1 dia nesta semana: domingo');
  });

  it('an empty week starts here, never "0 dias"', () => {
    const w = weekText(t, Array(7).fill(false))!;
    expect(w.count).toBe('Sua semana começa aqui.');
    expect(w.label).toBe('Sua semana começa aqui.');
  });

  it('without the 7 days (an older API) there is no week to show', () => {
    expect(weekText(t, undefined)).toBeNull();
    expect(weekText(t, [true, false])).toBeNull();
  });
});
