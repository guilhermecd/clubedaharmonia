import {
  type ChordSymbol,
  type PublicChordQuestion,
  type TrailQuestion,
  STAGES,
  drawEvidencedRound,
  publicQuestion,
  rowPitches,
} from '@clube/games';
import { midiOf, parsePitchedNote } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import { keysOfSymbol, soundOfChord } from '../games/chord-sound';
import i18n from '../i18n';
import {
  chordFeedbackLine,
  chordKeysLabel,
  chordOptionText,
  chordPairsFeedback,
  chordPairsTitle,
  chordPlaceFeedback,
  chordPlaceTitle,
  chordQuestionText,
  chordSequenceFeedback,
  chordSequenceText,
  chordVisualLabel,
  contextText,
  symbolText,
} from './chord-text';
import { findFeedback, findPromptText } from './keyboard-text';
import { listenAnswerFeedback, listenQuestionText, optionLabel } from './listen-text';

const t = i18n.t;
const stage = STAGES.find((s) => s.id === 'T12')!;
const RESULTS = ['correct', 'partial', 'wrong'] as const;

/** Every text of a question: what is asked, each option, and the feedback. */
function textsOf(q: TrailQuestion): { asked: string[]; options: string[]; said: string[] } {
  const shown = publicQuestion(q);
  const both = (x: { title: string; hint?: string | undefined }) => [
    x.title,
    ...(x.hint === undefined ? [] : [x.hint]),
  ];
  if (q.kind === 'listen' && shown.kind === 'listen')
    return {
      asked: both(listenQuestionText(t, shown)),
      options: q.options.map((o, i) => (o.kind === 'keys' ? chordKeysLabel(t, o.value.lit, i + 1) : optionLabel(t, o))),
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
  if (q.kind === 'chord' && shown.kind === 'chord')
    return {
      asked: [...both(chordQuestionText(t, shown)), ...(q.visual ? [chordVisualLabel(t, q.visual)] : [])],
      options: q.options.map((o, i) => chordOptionText(t, o, i)),
      said: [chordFeedbackLine(t, shown, q.correctIndex)],
    };
  if (q.kind === 'place' && q.prompt.type === 'chord') {
    const { symbol } = q.prompt;
    return {
      asked: [chordPlaceTitle(t, symbol)],
      options: [],
      said: RESULTS.map((r) => chordPlaceFeedback(t, symbol, r).line),
    };
  }
  if (q.kind === 'scaleSequence' && shown.kind === 'scaleSequence')
    return {
      asked: both(chordSequenceText(t, shown)),
      options: [],
      said: RESULTS.map((r) => chordSequenceFeedback(t, shown, r, rowPitches(q, q.answer)).line),
    };
  if (q.kind === 'keyPairs' && shown.kind === 'keyPairs')
    return {
      asked: [chordPairsTitle(t, shown)],
      options: [],
      said: [chordPairsFeedback(t, shown, q.matches, () => 'Dó', 'wrong').line],
    };
  throw new Error(q.kind);
}

describe('T12 · every question has its texts', () => {
  const RAW =
    /\b(chord|interval|listen|keyboard|staff|scale|keysig|pitch|find|minor)\.[a-z]\w*|\{\{|undefined|NaN|\s{2}|[,:]\s*[.:,]/;
  const levels = stage.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));

  it.each(levels)('%s level %i', (part, level) => {
    for (let seed = 1; seed <= 15; seed++) {
      for (const { question: q, family } of drawEvidencedRound(part, level, seed, seed % 4, seed % 3)) {
        const where = `${family} ${JSON.stringify(q)}`;
        const { asked, options, said } = textsOf(q);
        for (const text of [...asked, ...options, ...said]) {
          expect(text, where).toBeTruthy();
          expect(text, where).not.toMatch(RAW);
          // the sheet: a quality has no feeling
          expect(text, where).not.toMatch(/trist|alegr|sombri|feliz/i);
        }
        expect(new Set(options).size, where).toBe(options.length);
      }
    }
  });
});

describe('T12 · names and symbols', () => {
  const C = { letter: 'C', sign: 'none' } as const;
  it('writes the canonical symbols, the other marks and the bass', () => {
    const symbol = (mark: ChordSymbol['mark']) => symbolText({ root: C, mark });
    expect((['major', 'minor', 'flatFifth', 'sharpFifth'] as const).map(symbol)).toEqual([
      'C',
      'Cm',
      'Cm(♭5)',
      'C(♯5)',
    ]);
    expect((['maj', 'capitalM', 'min', 'degree', 'dim', 'plus', 'aug', 'aum'] as const).map(symbol)).toEqual([
      'Cmaj',
      'CM',
      'Cmin',
      'C°',
      'Cdim',
      'C+',
      'Caug',
      'Caum',
    ]);
    expect(
      symbolText({ root: { letter: 'B', sign: 'flat' }, mark: 'minor', bass: { letter: 'F', sign: 'none' } }),
    ).toBe('B♭m/F');
  });

  it('says of ° and dim exactly what the sheet writes', () => {
    expect(contextText(t, 'threeNotes')).toBe('Neste material, ° e dim indicam acordes de três notas.');
    expect(contextText(t, 'unexplained')).toBe('O material não explica este símbolo.');
  });
});

describe('T12 · what sounds after an answer about the writing', () => {
  const name = (letter: 'C' | 'E' | 'G' | 'A', sign: 'none' | 'flat' = 'none') => ({ letter, sign });
  it('plays a symbol from its bass, in the keys written here by hand', () => {
    expect(keysOfSymbol({ root: name('C'), mark: 'major' })).toEqual([60, 64, 67]);
    expect(keysOfSymbol({ root: name('C'), mark: 'dim' })).toEqual([60, 63, 66]);
    expect(keysOfSymbol({ root: name('C'), mark: 'plus' })).toEqual([60, 64, 68]);
    expect(keysOfSymbol({ root: name('C'), mark: 'major', bass: name('E') })).toEqual([64, 67, 72]);
    expect(keysOfSymbol({ root: name('A'), mark: 'minor' })).toEqual([57, 60, 64]);
    expect(keysOfSymbol({ root: name('A'), mark: 'minor', bass: name('E') })).toEqual([64, 69, 72]);
  });

  it('plays the notes shown, all at once, and nothing for a symbol nobody explained', () => {
    let staffs = 0;
    let silent = 0;
    for (const [part, level] of [
      ['T12.7', 1],
      ['T12.7', 3],
      ['T12.8', 1],
    ] as const)
      for (let seed = 1; seed <= 20; seed++)
        for (const { question: q } of drawEvidencedRound(part, level, seed, 0, 0)) {
          if (q.kind !== 'chord') continue;
          const sound = soundOfChord(publicQuestion(q) as PublicChordQuestion, q.correctIndex);
          if (q.visual?.type === 'staff') {
            staffs++;
            expect(sound!.events.map((e) => [e.at, midiOf(parsePitchedNote(e.pitch!))])).toEqual(
              q.visual.notes.map((n) => [0, midiOf(n)]),
            );
          }
          if (
            q.context === 'unexplained' &&
            q.visual?.type === 'symbol' &&
            ['dim', 'degree'].includes(q.visual.symbol.mark)
          ) {
            silent++;
            expect(sound).toBeUndefined();
          }
        }
    expect(staffs).toBeGreaterThan(0);
    expect(silent).toBeGreaterThan(0);
  });
});
