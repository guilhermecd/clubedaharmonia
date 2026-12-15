import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { lastPlayedText, reportNoteLabel, weekLabel } from './report-text';

describe('report texts', () => {
  const t = i18n.t.bind(i18n);
  const n = (letter: string, octave: number) => ({ letter, accidental: 0, octave });

  it('names a note with where it sits', () => {
    expect(reportNoteLabel(t, n('C', 4))).toBe('Dó central');
    expect(reportNoteLabel(t, n('D', 4))).toBe('Ré · embaixo da pauta');
    expect(reportNoteLabel(t, n('E', 4))).toBe('Mi · 1ª linha');
    expect(reportNoteLabel(t, n('E', 5))).toBe('Mi · 4º espaço');
    expect(reportNoteLabel(t, n('G', 5))).toBe('Sol · em cima da pauta');
    expect(reportNoteLabel(t, n('A', 5))).toBe('Lá · 1ª linha suplementar de cima');
    expect(reportNoteLabel(t, { ...n('D', 3), clef: 'bass' })).toBe('Ré · 3ª linha · clave de fá');
    expect(reportNoteLabel(t, { ...n('C', 4), clef: 'bass' })).toBe('Dó central · clave de fá');
    expect(reportNoteLabel(t, n('B', 3))).toBe('Si · abaixo da 1ª linha suplementar');
  });

  it('writes the week and the last day played', () => {
    expect(weekLabel(t, 'pt-BR', '2026-12-14', '2026-12-20')).toBe('Semana de 14 a 20 de dezembro');
    expect(weekLabel(t, 'pt-BR', '2026-11-30', '2026-12-06')).toBe('Semana de 30 de novembro a 6 de dezembro');
    expect(lastPlayedText(t, 'pt-BR', '2026-12-16', 0)).toBe('hoje');
    expect(lastPlayedText(t, 'pt-BR', '2026-12-15', 1)).toBe('ontem');
    expect(lastPlayedText(t, 'pt-BR', '2026-12-02', 14)).toMatch(/^2 de dez/);
    expect(lastPlayedText(t, 'pt-BR', null, null)).toBe('ainda não jogou');
  });
});
