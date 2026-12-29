import { type TrailQuestion, STAGES, drawEvidencedRound, publicQuestion } from '@clube/games';
import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { intervalFeedbackLine, intervalOptionText, intervalQuestionText } from './interval-text';
import { findFeedback, findPromptText } from './keyboard-text';
import { keyPairsFeedback, keyPairsTitle, keySignatureFeedback, keySignatureText } from './keysig-text';
import { listenAnswerFeedback, listenQuestionText, optionLabel } from './listen-text';
import { claimWords, pitchFeedbackLine, pitchOptionText, pitchQuestionText, visualLabel } from './pitch-text';
import { scaleName, scaleNames } from './scale-name';
import { scalePlaceFeedback, scalePlaceHint, scaleSequenceFeedback, scaleSequenceText } from './scale-text';
import { writeQuestionText } from './write-text';

const t = i18n.t;
const stage = STAGES.find((s) => s.id === 'T11')!;
const D = { letter: 'D', sign: 'none' } as const;
const RESULTS = ['correct', 'partial', 'wrong'] as const;

describe('T11 · the names of the scales', () => {
  it('tells the mode and the form, and keeps the major as in T8', () => {
    expect(scaleName(t, D)).toBe('Ré maior');
    expect(scaleName(t, D, 'minor')).toBe('Ré menor');
    expect(scaleName(t, D, 'natural')).toBe('Ré menor natural');
    expect(scaleName(t, D, 'harmonic')).toBe('Ré menor harmônica');
    expect(scaleName(t, D, 'melodic')).toBe('Ré menor melódica clássica');
  });

  it('writes the notes of each form, and the melodic by its direction', () => {
    expect(scaleNames(D, 'up', 'natural')).toBe('Ré Mi Fá Sol Lá Si♭ Dó Ré');
    expect(scaleNames(D, 'down', 'harmonic')).toBe('Ré Dó♯ Si♭ Lá Sol Fá Mi Ré');
    expect(scaleNames(D, 'up', 'melodic')).toBe('Ré Mi Fá Sol Lá Si Dó♯ Ré');
    expect(scaleNames(D, 'down', 'melodic')).toBe('Ré Dó Si♭ Lá Sol Fá Mi Ré');
  });
});

/** Every text of a question: what is asked, each option, and the feedback. */
function textsOf(q: TrailQuestion): { asked: string[]; options: string[]; said: string[] } {
  const shown = publicQuestion(q);
  const both = (x: { title: string; hint?: string | undefined }) => [
    x.title,
    ...(x.hint === undefined ? [] : [x.hint]),
  ];
  if (q.kind === 'pitch' && shown.kind === 'pitch')
    return {
      asked: [...both(pitchQuestionText(t, shown)), ...(q.visual ? [visualLabel(t, q.visual)] : [])],
      options: q.options.map((o, i) =>
        o.kind === 'card' && o.claim.type !== 'none'
          ? `${pitchOptionText(t, o, i, q.ask)} [${claimWords(t, o)}]`
          : pitchOptionText(t, o, i, q.ask),
      ),
      said: [pitchFeedbackLine(t, shown, q.correctIndex)],
    };
  if (q.kind === 'noteInterval' && shown.kind === 'noteInterval')
    return {
      asked: both(intervalQuestionText(t, shown)),
      options: q.options.map((o, i) => intervalOptionText(t, o, i)),
      said: [intervalFeedbackLine(t, shown, q.correctIndex)],
    };
  if (q.kind === 'listen' && shown.kind === 'listen')
    return {
      asked: both(listenQuestionText(t, shown)),
      options: q.options.map((o) => optionLabel(t, o)),
      said: q.options.map((o, i) => {
        const said = listenAnswerFeedback(t, shown, q.options[q.correctIndex]!, o, i === q.correctIndex);
        return `${said.title} ${said.line}`;
      }),
    };
  if (q.kind === 'find') {
    const total = q.targets.length;
    return {
      asked: both(findPromptText(t, q.prompt, total)),
      options: [],
      said: RESULTS.map((r) => findFeedback(t, q.prompt, [...q.targets], r, q.targets).line),
    };
  }
  if (q.kind === 'place' && q.prompt.type === 'scaleDegree') {
    const right = { letter: 'D', sign: 'sharp' } as const;
    const [step] = q.targets as [number];
    return {
      asked: [writeQuestionText(t, q.prompt), scalePlaceHint(t, q.prompt)],
      options: [],
      said: RESULTS.map(
        (r) => scalePlaceFeedback(t, q.prompt as never, right, { step, sign: 'none' }, step, r, q.context).line,
      ),
    };
  }
  if (q.kind === 'scaleSequence' && shown.kind === 'scaleSequence')
    return {
      asked: both(scaleSequenceText(t, shown)),
      options: [],
      said: RESULTS.map((r) => scaleSequenceFeedback(t, shown, r, 1, ['Ré', 'Fá']).line),
    };
  if (q.kind === 'keySignature' && shown.kind === 'keySignature')
    return {
      asked: both(keySignatureText(t, shown)),
      options: [],
      said: RESULTS.map((r) => keySignatureFeedback(t, shown, r, [], q.answer).line),
    };
  if (q.kind === 'keyPairs' && shown.kind === 'keyPairs')
    return { asked: [keyPairsTitle(t, shown)], options: [], said: [keyPairsFeedback(t, shown, 'wrong').line] };
  throw new Error(q.kind);
}

describe('T11 · every question has its texts', () => {
  const RAW =
    /\b(interval|listen|keyboard|staff|scale|keysig|pitch|find|rhythm|minor)\.[a-z]\w*|\{\{|undefined|NaN|[A-G][#b]?\d|\s{2}|[,:]\s*[.:,]/;
  const levels = stage.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));

  it.each(levels)('%s level %i', (part, level) => {
    for (let seed = 1; seed <= 25; seed++) {
      for (const { question: q, family } of drawEvidencedRound(part, level, seed, seed % 4, seed % 3)) {
        const where = `${family} ${JSON.stringify(q)}`;
        const { asked, options, said } = textsOf(q);
        for (const text of [...asked, ...options, ...said]) {
          expect(text, where).toBeTruthy();
          expect(text, where).not.toMatch(RAW);
          // the sheet: raising is never "pôr um sustenido", and a scale has no feeling
          expect(text, where).not.toMatch(/p[oô]r (um )?sustenido|trist|alegr|sombri|precisa tocar/i);
        }
        expect(new Set(options).size, where).toBe(options.length);
        // a signature is asked without telling how many signs it has
        if (q.kind === 'keySignature') expect(asked.join(' '), where).not.toMatch(/\d|um sinal|dois/);
      }
    }
  });
});
