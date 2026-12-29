import type { ListenOption, ListenQuestion, Move } from '@clube/games';
import type { TFunction } from 'i18next';

type PublicListen = Omit<ListenQuestion, 'correctIndex'>;
/** i18n with keys built at run time (the typed `t` only takes literal keys). */
type Translate = (key: string, values?: Record<string, unknown>) => string;

const soundNumber = (option: ListenOption) => Number(String(option.value).replace('sound', ''));

/**
 * The feedback of T1 v2.0, from the sheet's lines of each family ("✓ Isso! O Som 2 é mais grave." /
 * "✗ Ouça os dois de novo: o Som 2 é mais grave."). Never "fino" or "grosso" (sheet: no metaphors
 * as definitions), never a note name.
 */
export function soundQualityFeedback(
  t: TFunction,
  q: PublicListen,
  right: ListenOption,
  correct: boolean,
): { title: string; line: string } {
  const f = (key: string, values: Record<string, unknown> = {}) =>
    (t as unknown as Translate)(`listen.t1.${key}`, values);
  const yes = f('correct');
  // "o piano", "do piano"
  const the = (instrument: unknown) => (t as unknown as Translate)(`listen.theInstrument.${String(instrument)}`);
  const of = (instrument: unknown) => (t as unknown as Translate)(`listen.ofInstrument.${String(instrument)}`);
  switch (q.prompt) {
    // CL: one sound, with or without a clear pitch
    case 't1HasPitch': {
      const line = f(right.value === 'withPitch' ? 'hasPitch' : 'noPitch');
      return correct ? { title: yes, line } : { title: f('listenAgain'), line: `${line} ${f('bothMakeMusic')}` };
    }
    // CP, CT: the sound asked is the only one of its class
    case 't1WhichWithPitch':
    case 't1WhichWithoutPitch':
    case 't1OnlyWithPitch':
    case 't1OnlyWithoutPitch': {
      const number = soundNumber(right);
      const withPitch = q.prompt === 't1WhichWithPitch' || q.prompt === 't1OnlyWithPitch';
      const line = f(withPitch ? 'soundHasPitch' : 'soundNoPitch', { number });
      return correct
        ? { title: yes, line }
        : { title: f('wasSound', { number }), line: `${line} ${f('bothMakeMusic')}` };
    }
    // AG, AA
    case 't1Lower':
    case 't1Higher': {
      const number = soundNumber(right);
      const line = f(q.prompt === 't1Lower' ? 'soundLower' : 'soundHigher', { number });
      return correct
        ? { title: yes, line }
        : { title: f('wasSound', { number }), line: `${f('hearBoth')} ${lower(line)}` };
    }
    // AR
    case 't1SecondPitch': {
      const lowerSecond = right.value === 'secondLower';
      const line = f(lowerSecond ? 'secondLower' : 'secondHigher');
      return correct
        ? { title: yes, line }
        : { title: f(lowerSecond ? 'secondWasLower' : 'secondWasHigher'), line: `${f('hearBoth')} ${lower(line)}` };
    }
    // ATG, ATA, ATM: the one asked among three
    case 't1Lowest':
    case 't1Highest':
    case 't1Middle': {
      const number = soundNumber(right);
      const key = q.prompt === 't1Lowest' ? 'lowestIs' : q.prompt === 't1Highest' ? 'highestIs' : 'middleIs';
      const line = f(key, { number });
      return correct ? { title: yes, line } : { title: f('wasSound', { number }), line: `${line} ${f('hearThree')}` };
    }
    // DV and DG: two notes far apart
    case 't1Direction':
    case 't1PathTwo': {
      const up = right.kind === 'contour' ? movesOf(right.value)[0] === 'up' : right.value === 'up';
      return correct
        ? { title: yes, line: f(up ? 'wentUp' : 'wentDown') }
        : { title: f('listenAgain'), line: f(up ? 'secondUpPath' : 'secondDownPath') };
    }
    // DM: three notes one way
    case 't1PathThree': {
      const up = movesOf(right.value as number[])[0] === 'up';
      return correct
        ? { title: yes, line: f(up ? 'pathUp' : 'pathDown') }
        : { title: f('listenAgain'), line: f(up ? 'wholeUp' : 'wholeDown') };
    }
    // DI: the second higher, the same or lower
    case 't1Compare': {
      const answer = f(
        right.value === 'secondHigher' ? 'wentUp' : right.value === 'secondLower' ? 'wentDown' : 'stayed',
      );
      return correct
        ? { title: yes, line: answer }
        : { title: f('listenAgain'), line: f('compareAgain', { answer: lower(answer) }) };
    }
    // TC, TL: the one asked of two lengths
    case 't1Shorter':
    case 't1Longer': {
      const number = soundNumber(right);
      const line = f(q.prompt === 't1Shorter' ? 'soundShorter' : 'soundLonger', { number });
      return correct
        ? { title: yes, line }
        : { title: f('wasSound', { number }), line: `${f('hearToTheEnd')} ${lower(line)}` };
    }
    // TR (O11), TI, TD (O12): how long the second lasted, against the first
    case 't1SecondLength':
    case 't1CompareLength':
    case 't1LengthBars': {
      const sign =
        right.kind === 'bars'
          ? Math.sign(right.value[1]! - right.value[0]!)
          : right.value === 'lastedLess'
            ? -1
            : right.value === 'lastedMore'
              ? 1
              : 0;
      const line = f(sign < 0 ? 'secondLastedLess' : sign > 0 ? 'secondLastedMore' : 'sameLength');
      const again = q.prompt === 't1SecondLength' ? 'hearToTheEnd' : 'whenEachEnds';
      return correct ? { title: yes, line } : { title: f('listenAgain'), line: `${f(again)} ${lower(line)}` };
    }
    // TTM, TTX, TTI: the one asked among three lengths
    case 't1Shortest':
    case 't1Longest':
    case 't1MiddleLength': {
      const number = soundNumber(right);
      const key = q.prompt === 't1Shortest' ? 'shortestIs' : q.prompt === 't1Longest' ? 'longestIs' : 'middleLengthIs';
      const line = f(key, { number });
      return correct ? { title: yes, line } : { title: f('wasSound', { number }), line: `${line} ${f('untilTheEnd')}` };
    }
    // IF, IW: the one asked of two levels
    case 't1Louder':
    case 't1Softer': {
      const number = soundNumber(right);
      const louder = q.prompt === 't1Louder';
      return correct
        ? { title: yes, line: f(louder ? 'soundLouder' : 'soundSofter', { number }) }
        : {
            title: f('wasSound', { number }),
            line: `${f('samePitch')} ${f(louder ? 'soundSoundsLouder' : 'soundSoundsSofter', { number })}`,
          };
    }
    // IR: the second louder or softer
    case 't1SecondLoudness': {
      const louder = right.value === 'louder';
      return correct
        ? { title: yes, line: f(louder ? 'secondLouder' : 'secondSofter') }
        : {
            title: f('listenAgain'),
            line: `${f('samePitch')} ${f(louder ? 'secondSoundsLouder' : 'secondSoundsSofter')}`,
          };
    }
    // II: softer, the same or louder
    case 't1CompareLoudness': {
      const which = right.value === 'softer' ? 0 : right.value === 'equal' ? 1 : 2;
      return correct
        ? { title: yes, line: f(['secondSofter', 'sameLoudness', 'secondLouder'][which]!) }
        : { title: f('listenAgain'), line: f(['intensityDown', 'intensitySame', 'intensityUp'][which]!) };
    }
    // IE: a sound that grows, fades or stays
    case 't1Swell': {
      const line = f(right.value === 'gotLouder' ? 'swellUp' : right.value === 'gotSofter' ? 'swellDown' : 'swellSame');
      return correct ? { title: yes, line } : { title: f('listenAgain'), line: `${f('startToEnd')} ${lower(line)}` };
    }
    // B2 (O17), B4 (O18, O19 with `transfer`): the source heard
    case 't1WhichInstrument': {
      const instrument = the(right.value);
      if (q.transfer) {
        return correct
          ? { title: yes, line: f('otherPassage', { instrument }) }
          : { title: f('wasSource', { instrument }), line: f('compareFeatures') };
      }
      if (q.options.length === 2) {
        return correct
          ? { title: yes, line: f('isSource', { instrument }) }
          : { title: f('listenAgain'), line: f('notByPitch', { of: of(right.value) }) };
      }
      return correct
        ? { title: yes, line: f('recognized', { instrument }) }
        : { title: f('wasSource', { instrument }), line: f('compareAgain2') };
    }
    // BR: the one of the reference's source
    case 't1SameAsReference': {
      const number = soundNumber(right);
      const source = sourceOf(q.sounds[0]);
      if (q.transfer) {
        return correct
          ? { title: yes, line: f('otherPassage', { instrument: the(source) }) }
          : { title: f('wasSound', { number }), line: f('compareFeatures') };
      }
      return correct
        ? { title: yes, line: f('sameSource', { number, instrument: the(source) }) }
        : { title: f('wasSound', { number }), line: f('notByPitch', { of: of(source) }) };
    }
    // BD: the one of another source
    case 't1OtherInstrument': {
      const number = soundNumber(right);
      const line = f('otherSource', { number, instrument: the(sourceOf(q.sounds[number - 1])) });
      return correct
        ? { title: yes, line }
        : { title: f('wasSound', { number }), line: `${line} ${f('compareAgain2')}` };
    }
    // BT: never a source's name
    case 't1OtherTimbre': {
      const number = soundNumber(right);
      const line = f('otherTimbre', { number });
      return correct ? { title: yes, line } : { title: f('wasSound', { number }), line: `${f('eachSound')} ${line}` };
    }
    // BC: the one of the source asked
    case 't1MadeBy': {
      const number = soundNumber(right);
      const by = (t as unknown as Translate)(`listen.byInstrument.${String(q.instrument)}`);
      return correct
        ? { title: yes, line: f('recognized', { instrument: the(q.instrument) }) }
        : { title: f('wasSound', { number }), line: `${f('madeBy', { number, by })} ${f('compareAgain2')}` };
    }
    // X1: the one property changed
    case 't1WhatChanged': {
      const line = f('changed', { property: f(`properties.${String(right.value)}`) });
      return correct ? { title: yes, line } : { title: f('listenAgain'), line: `${line} ${f('hearTheChange')}` };
    }
    default:
      return { title: correct ? yes : f('listenAgain'), line: '' };
  }
}

/** X2: ✓ both, ~ one of the two; the two that changed, said in the order of the options. */
export function twoChangedFeedback(
  t: TFunction,
  q: PublicListen,
  right: readonly number[],
  chosen: readonly number[],
): { result: 'correct' | 'partial' | 'wrong'; title: string; line: string } {
  const f = (key: string, values: Record<string, unknown> = {}) =>
    (t as unknown as Translate)(`listen.t1.${key}`, values);
  const [first, second] = [...right].sort((a, b) => a - b).map((i) => f(`properties.${String(q.options[i]!.value)}`));
  const line = f('twoChanged', { first, second });
  const hits = chosen.filter((i) => right.includes(i)).length;
  if (hits === right.length) return { result: 'correct', title: f('correct'), line };
  return {
    result: hits > 0 ? 'partial' : 'wrong',
    title: f(hits > 0 ? 'partial' : 'listenAgain'),
    line: `${hits > 0 ? `${f('oneOfTwo')} ` : ''}${line} ${f('hearTheChange')}`,
  };
}

/**
 * T1.7 reviews: after a mistake, the part whose skill to take up again ("retome a habilidade
 * indicada"); nothing after a right answer or outside the reviews.
 */
export function withReview<F extends { title: string; line: string }>(
  t: TFunction,
  feedback: F,
  reviewOf: string | undefined,
  right: boolean,
  title: (part: string) => string,
): F {
  if (!reviewOf || right) return feedback;
  const part = title(reviewOf);
  return { ...feedback, line: `${feedback.line} ${(t as unknown as Translate)('listen.t1.takeUpAgain', { part })}` };
}

/** The instrument of a sound of T1.6 (all its notes are of one). */
const sourceOf = (sound: { events: readonly { instrument?: string }[] } | undefined) => sound?.events[0]?.instrument;

/** The questions of T1.4 whose lengths are shown after the answer ("veja os comprimentos"). */
export const LENGTH_PROMPTS: ReadonlySet<string> = new Set([
  't1Shorter',
  't1Longer',
  't1SecondLength',
  't1CompareLength',
  't1Shortest',
  't1Longest',
  't1MiddleLength',
]);

/** "Barras: curta, longa" (TD): each bar said against the others. */
export const barsLabel = (t: TFunction, lengths: readonly number[]): string => {
  const f = t as unknown as Translate;
  const longest = Math.max(...lengths);
  const bars = lengths.map((l) => f(l === longest ? 'listen.bars.long' : 'listen.bars.short')).join(', ');
  return f('listen.bars.label', { bars });
};

/** The moves of a drawing (`[0, 1, 1, 0]` → sobe, repete, desce). */
export const movesOf = (heights: readonly number[]): Move[] =>
  heights.slice(1).map((h, i) => (h > heights[i]! ? 'up' : h < heights[i]! ? 'down' : 'same'));

/** "sobe, repete, desce". */
export const movesText = (t: TFunction, moves: readonly Move[]): string =>
  moves.map((m) => (t as unknown as Translate)(`listen.moves.${m}`)).join(', ');

/** The label of a drawing of T1 v2.0, move by move: "Desenho: sobe, repete, desce". */
export const contourMovesLabel = (t: TFunction, heights: readonly number[]): string =>
  (t as unknown as Translate)('listen.contourLabel', { shape: movesText(t, movesOf(heights)) });

/**
 * DC · "Qual desenho mostra todos os movimentos?" (a choice) and DO (built): ✓ every move right, ~
 * x of n, ✗ none; the right path said move by move.
 */
export function pathFeedback(
  t: TFunction,
  right: readonly Move[],
  given: readonly Move[],
): { result: 'correct' | 'partial' | 'wrong'; title: string; line: string } {
  const f = (key: string, values: Record<string, unknown> = {}) =>
    (t as unknown as Translate)(`listen.t1.${key}`, values);
  const hits = right.filter((m, i) => given[i] === m).length;
  if (hits === right.length) return { result: 'correct', title: f('correct'), line: f('allMoves') };
  const line = `${f('someMoves', { right: hits, total: right.length })} ${f('thePath', { moves: movesText(t, right) })}`;
  return { result: hits > 0 ? 'partial' : 'wrong', title: f(hits > 0 ? 'partial' : 'listenAgain'), line };
}

/** ATO, TO: the order of the cards (of pitches or of lengths). */
export function orderFeedback(
  t: TFunction,
  right: readonly number[],
  given: readonly number[],
  of: 'pitchOrder' | 'lengthOrder' = 'pitchOrder',
): { result: 'correct' | 'partial' | 'wrong'; title: string; line: string } {
  const f = (key: string, values: Record<string, unknown> = {}) =>
    (t as unknown as Translate)(`listen.t1.${key}`, values);
  const hits = right.filter((card, i) => given[i] === card).length;
  const found = of === 'pitchOrder' ? 'orderFound' : 'lengthOrderFound';
  if (hits === right.length) return { result: 'correct', title: f('correct'), line: f(found) };
  const order = right.map((card) => (t as unknown as Translate)('soundSequence.card', { number: card + 1 })).join(', ');
  const line = f('rightOrder', { order });
  return {
    result: hits > 0 ? 'partial' : 'wrong',
    title: f(hits > 0 ? 'partial' : 'listenAgain'),
    line: of === 'lengthOrder' ? `${line} ${f('seeLengths')}` : line,
  };
}

/** "O Som 2..." inside a sentence after a colon: "o Som 2...". */
const lower = (line: string) => line.charAt(0).toLowerCase() + line.slice(1);
