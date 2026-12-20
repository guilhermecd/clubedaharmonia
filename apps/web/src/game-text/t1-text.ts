import type { ListenOption, ListenQuestion } from '@clube/games';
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
    default:
      return { title: correct ? yes : f('listenAgain'), line: '' };
  }
}

/** "O Som 2..." inside a sentence after a colon: "o Som 2...". */
const lower = (line: string) => line.charAt(0).toLowerCase() + line.slice(1);
