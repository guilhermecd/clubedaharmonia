import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { pitchFindFeedback } from './pitch-text';

const t = i18n.t.bind(i18n);

/** From Sol4 (67): tom ↓, semitom ↓, tom ↑ → Fá4 (65), Mi4 (64), Fá♯4 (66). */
const path = { type: 'path' as const, steps: [-2, -1, 2] };
const right = [65, 64, 66];
const feedback = (tapped: number[], result: 'correct' | 'partial' | 'wrong') =>
  pitchFindFeedback(t, path, result, tapped, 67, right).line;

describe('T7.10, Caminho das notas: the feedback of a path', () => {
  it('all steps right says so, and nothing else', () => {
    expect(feedback(right, 'correct')).toBe('Todos os passos certos.');
  });

  it('names the first step that does not fit, by its number and its step', () => {
    // the 3rd step goes a semitone up instead of a tone
    const line = feedback([65, 64, 65], 'partial');
    expect(line).toContain('2 de 3 passos certos');
    expect(line).toContain('O primeiro que não confere é o 3º (tom ↑).');
    expect(line).not.toContain('já tinha saído do lugar');
  });

  it('an early mistake never hides the steps measured right after it, and says the path moved', () => {
    // the 1st step goes a semitone down (66), then semitom ↓ (65) and tom ↑ (67) from there: right steps, wrong keys
    const line = feedback([66, 65, 67], 'partial');
    expect(line).toContain('2 de 3 passos certos');
    expect(line).toContain('O primeiro que não confere é o 1º (tom ↓).');
    expect(line).toContain('já tinha saído do lugar');
  });

  it('a key may come back: returning to a key tapped before is measured like any other step', () => {
    // tom ↓, tom ↑: back to the lit key (67)
    const back = { type: 'path' as const, steps: [-2, 2] };
    expect(pitchFindFeedback(t, back, 'correct', [65, 67], 67, [65, 67]).line).toBe('Todos os passos certos.');
  });
});
