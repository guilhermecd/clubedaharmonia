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
export function t1Feedback(
  t: TFunction,
  q: PublicListen,
  right: ListenOption,
  correct: boolean,
): { title: string; line: string } {
  const f = (key: string, values: Record<string, unknown> = {}) =>
    (t as unknown as Translate)(`listen.t1.${key}`, values);
  const yes = f('correct');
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
    default:
      return { title: correct ? yes : f('listenAgain'), line: '' };
  }
}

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

/** ATO, TO: the order of the cards. */
export function orderFeedback(
  t: TFunction,
  right: readonly number[],
  given: readonly number[],
): { result: 'correct' | 'partial' | 'wrong'; title: string; line: string } {
  const f = (key: string, values: Record<string, unknown> = {}) =>
    (t as unknown as Translate)(`listen.t1.${key}`, values);
  const hits = right.filter((card, i) => given[i] === card).length;
  if (hits === right.length) return { result: 'correct', title: f('correct'), line: f('orderFound') };
  const order = right.map((card) => (t as unknown as Translate)('soundSequence.card', { number: card + 1 })).join(', ');
  return {
    result: hits > 0 ? 'partial' : 'wrong',
    title: f(hits > 0 ? 'partial' : 'listenAgain'),
    line: f('rightOrder', { order }),
  };
}

/** "O Som 2..." inside a sentence after a colon: "o Som 2...". */
const lower = (line: string) => line.charAt(0).toLowerCase() + line.slice(1);
