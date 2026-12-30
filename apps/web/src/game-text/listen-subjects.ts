import type { ListenOption, ListenPrompt, ListenQuestion } from '@clube/games';
import type { TFunction } from 'i18next';
import { type ChordByEarPrompt, chordListenLine, chordListenText, isChordByEar } from './chord-text';
import { intervalListenLine, intervalListenText } from './interval-text';
import { keysigListenText } from './keysig-text';
import { type ScaleByEarPrompt, isScaleByEar, minorListenLine, minorListenText } from './minor-scale-text';
import { meterListenLine, meterListenText } from './meter-text';
import { pitchListenLine, pitchListenText } from './pitch-text';
import { rhythmListenLine, rhythmListenTitle } from './rhythm-text';
import { scaleListenLine } from './scale-text';

/** i18n with keys built at run time (the typed `t` only takes literal keys). */
type Translate = (key: string, values?: Record<string, unknown>) => string;
type PublicListen = Omit<ListenQuestion, 'correctIndex'>;

/** What a question by ear is about, in what the screen says of it. */
interface HeardSubject {
  /** The question and what to listen for. */
  readonly text: (t: TFunction, q: PublicListen) => { title: string; hint?: string };
  /** What the right answer is; `answer`, its words. */
  readonly line: (t: TFunction, q: PublicListen, right: ListenOption, answer: string) => string;
  /** Where the words of a wrong answer are ("Ouça de novo."): `rhythm.feedback` unless said. */
  readonly wrong?: string;
}

const lineOf =
  (line: (t: TFunction, q: PublicListen, rightIndex: number) => string): HeardSubject['line'] =>
  (t, q, right) =>
    line(t, q, q.options.indexOf(right));

/**
 * The subjects heard, by the start of their prompts. `t5…` to `t10…` are values of the contract, kept
 * in the stored rounds: they name what is heard and never the stage being played (a review or a later
 * stage asks them too). A new subject is one more line here, its prompts named by the subject.
 */
const SUBJECTS = {
  t5: {
    // the pulse of the 4 clicks first (REG has no count-in: its clicks are the question)
    text: (t, q) => ({
      title: rhythmListenTitle(t, q),
      hint: t(q.prompt === 't5Regular' ? 'rhythm.hints.regular' : 'rhythm.hints.listen'),
    }),
    line: lineOf(rhythmListenLine),
  },
  t6: { text: meterListenText, line: lineOf(meterListenLine) },
  t7: { text: pitchListenText, line: lineOf(pitchListenLine) },
  t8: {
    // the question, and what to listen for (the steps, never the first or the last note)
    text: (t, q) => ({
      title: (t as unknown as Translate)(`listen.questions.${q.prompt}`),
      hint: t('scale.hints.listen'),
    }),
    line: lineOf(scaleListenLine),
  },
  t9: {
    text: keysigListenText,
    // the right answer, then what to listen for
    line: (t, q, right, answer) => {
      const drawn = right.kind === 'keyStaff' || right.kind === 'keySignature';
      const number = q.options.indexOf(right) + 1;
      return t('keysig.listen.line', { answer: drawn ? t('pitch.labels.card', { number }) : answer });
    },
  },
  // the distance heard in semitones, never a class
  t10: { text: intervalListenText, line: lineOf(intervalListenLine), wrong: 'interval.feedback' },
  // whole scales and their forms: these prompts are named by the subject (`isScaleByEar`)
  scales: { text: minorListenText, line: minorListenLine, wrong: 'interval.feedback' },
  // chords and their qualities, states and symbols (`isChordByEar`)
  chords: { text: chordListenText, line: chordListenLine, wrong: 'interval.feedback' },
} as const satisfies Record<string, HeardSubject>;

/** The prompts of these subjects. */
export type SubjectPrompt =
  | Extract<ListenPrompt, `${Exclude<keyof typeof SUBJECTS, 't10' | 'scales' | 'chords'>}${string}` | `t10${string}`>
  | ScaleByEarPrompt
  | ChordByEarPrompt;

const keyOf = (prompt: ListenPrompt) =>
  isScaleByEar(prompt) ? 'scales' : isChordByEar(prompt) ? 'chords' : /^t\d+(?=[A-Z])/.exec(prompt)?.[0];

/** True when one of the subjects says the words of the question. */
export const hasSubject = (prompt: ListenPrompt): prompt is SubjectPrompt => (keyOf(prompt) ?? '') in SUBJECTS;

const subjectOf = (prompt: SubjectPrompt): HeardSubject => SUBJECTS[keyOf(prompt) as keyof typeof SUBJECTS];

export const subjectText = (t: TFunction, prompt: SubjectPrompt, q: PublicListen) => subjectOf(prompt).text(t, q);

/** The feedback of a question by ear: the right answer in words and, after a mistake, to listen again. */
export function subjectFeedback(
  t: TFunction,
  prompt: SubjectPrompt,
  q: PublicListen,
  answer: { readonly right: ListenOption; readonly words: string; readonly correct: boolean },
): { title: string; line: string } {
  const tr = t as unknown as Translate;
  const { wrong = 'rhythm.feedback', line: say } = subjectOf(prompt);
  const line = say(t, q, answer.right, answer.words);
  return answer.correct
    ? { title: tr('listen.feedback.correct'), line }
    : { title: tr(`${wrong}.wrong`), line: `${line} ${tr(`${wrong}.listenAgain`)}` };
}
