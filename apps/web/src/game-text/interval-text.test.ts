import {
  type PublicIntervalQuestion,
  type TrailQuestion,
  STAGES,
  drawEvidencedRound,
  publicQuestion,
} from '@clube/games';
import { parsePitchedNote } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import {
  className,
  intervalFeedbackLine,
  intervalOptionText,
  intervalQuestionText,
  pairArrow,
  semitonesText,
  intervalFindText,
  intervalPlaceFeedback,
  intervalPlaceTitle,
  tonesText,
} from './interval-text';
import { findFeedback, findPromptText } from './keyboard-text';
import { listenAnswerFeedback, listenQuestionText } from './listen-text';
import { writeQuestionText } from './write-text';

const t = i18n.t;
const n = parsePitchedNote;
const pair = (a: string, b: string) => [n(a), n(b)] as const;
const stage = STAGES.find((s) => s.id === 'T10')!;

describe('T10 · words of the intervals', () => {
  it('says classes, distances and tones as the sheet writes them', () => {
    expect(className(t, { number: 3, quality: 'minor' })).toBe('3ª menor');
    expect(className(t, { number: 1, quality: 'perfect' })).toBe('Uníssono justo');
    expect(className(t, { number: 5, quality: 'diminished' })).toBe('5ª diminuta');
    expect([0, 1, 2].map((v) => semitonesText(t, v))).toEqual(['0 semitons', '1 semitom', '2 semitons']);
    expect([1, 2, 3, 7].map((v) => tonesText(t, v))).toEqual([
      '1 semitom',
      '1 tom',
      '1 tom e 1 semitom',
      '3 tons e 1 semitom',
    ]);
    expect(pairArrow(pair('C4', 'Eb4'))).toBe('Dó ↑ Mi♭');
    expect(pairArrow(pair('C4', 'A3'))).toBe('Dó ↓ Lá');
    expect(pairArrow(pair('E4', 'E4'))).toBe('Mi – Mi');
  });

  it('explains a class by the names and the semitones, down too', () => {
    const question = (a: string, b: string): PublicIntervalQuestion => ({
      kind: 'noteInterval',
      index: 0,
      ask: 'class',
      visual: { type: 'names', pair: pair(a, b) },
      options: [{ kind: 'class', interval: { number: 3, quality: 'minor' } }],
    });
    expect(intervalFeedbackLine(t, question('D4', 'F4'), 0)).toBe('3ª menor: 3 nomes (Ré, Mi, Fá) e 3 semitons.');
    expect(intervalFeedbackLine(t, question('A4', 'F4'), 0)).toBe('3ª maior: 3 nomes (Lá, Sol, Fá) e 4 semitons.');
    expect(intervalFeedbackLine(t, question('C4', 'D#4'), 0)).toBe('2ª aumentada: 2 nomes (Dó, Ré) e 3 semitons.');
    expect(intervalFeedbackLine(t, question('E4', 'E4'), 0)).toBe('Uníssono justo: um nome só (Mi) e 0 semitons.');
  });

  it('asks for keys and for notes on the staff without an octave number', () => {
    expect(intervalFindText(t, { type: 'semitones', from: n('A4'), value: 3, direction: 'down' }).title).toBe(
      'A partir do Lá, toque 3 semitons abaixo.',
    );
    const sixth = { number: 6, quality: 'minor' } as const;
    expect(intervalFindText(t, { type: 'interval', from: n('E4'), interval: sixth, direction: 'up' }).title).toBe(
      'A partir do Mi, toque uma 6ª menor acima.',
    );
    expect(
      intervalFindText(t, { type: 'interval', from: n('E4'), interval: { number: 1, quality: 'perfect' } }).title,
    ).toBe('A partir do Mi, toque um uníssono justo.');
    expect(intervalPlaceTitle(t, { type: 'change', from: n('C4'), to: n('A4'), interval: sixth })).toBe(
      'Dó – Lá: mude a segunda nota para formar uma 6ª menor.',
    );
  });

  it('tells a wrong sign, another octave and another name with the same sound apart', () => {
    const p = { type: 'interval', from: n('C4'), interval: { number: 3, quality: 'minor' }, direction: 'up' } as const;
    const said = (written: string) => intervalPlaceFeedback(t, p, n(written), n('Eb4'), 'partial').line;
    expect(said('E4')).toContain('falta acertar o sinal: é Mi♭');
    expect(said('Eb5')).toContain('outra oitava');
    expect(said('D#4')).toContain('O som é o mesmo, mas a escrita pedida é Mi♭');
  });
});

/** Every question of every level says something whole: no key left without its text, no octave, no empty line. */
describe('T10 · every question has its texts', () => {
  const RAW =
    /\b(interval|listen|keyboard|staff|scale|keysig|pitch|find|rhythm)\.[a-z]\w*|\{\{|undefined|NaN|[A-G][#b]?\d/;
  const check = (text: string | undefined, where: string) => {
    expect(text, where).toBeTruthy();
    expect(text, where).not.toMatch(RAW);
  };
  const levels = stage.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));
  it.each(levels)('%s level %i', (part, level) => {
    for (let seed = 1; seed <= 25; seed++) {
      for (const { question, family } of drawEvidencedRound(part, level, seed)) {
        const q: TrailQuestion = question;
        const shown = publicQuestion(q);
        const where = `${family} ${JSON.stringify(q)}`;
        if (q.kind === 'noteInterval' && shown.kind === 'noteInterval') {
          check(intervalQuestionText(t, shown).title, where);
          const words = q.options.map((o, i) => intervalOptionText(t, o, i));
          for (const w of words) check(w, where);
          expect(new Set(words).size, where).toBe(words.length);
          check(intervalFeedbackLine(t, shown, q.correctIndex), where);
        }
        if (q.kind === 'listen' && shown.kind === 'listen') {
          check(listenQuestionText(t, shown).title, where);
          for (const [i, chosen] of q.options.entries()) {
            const right = q.options[q.correctIndex]!;
            const said = listenAnswerFeedback(t, shown, right, chosen, i === q.correctIndex);
            check(said.title, where);
            check(said.line, where);
            // by ear only the distance is known, never a class
            expect(said.line, where).not.toMatch(/\d+ª (justa|maior|menor|aumentada|diminuta)/);
          }
        }
        if (q.kind === 'find') {
          check(findPromptText(t, q.prompt, 1).title, where);
          for (const result of ['correct', 'wrong'] as const)
            check(findFeedback(t, q.prompt, [q.targets[0]!], result, q.targets).line, where);
        }
        if (q.kind === 'place') check(writeQuestionText(t, q.prompt), where);
      }
    }
  });
});
