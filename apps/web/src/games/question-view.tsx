import type { PublicQuestion, TrailAnswer } from '@clube/games';
import type { Letter } from '@clube/theory';
import type { TFunction } from 'i18next';
import type { ReactNode } from 'react';
import type { AnswerResultDto } from '../api/generated';
import { letterName } from '../game-text/keyboard-text';
import type { useRound } from '../hooks';

type Round = ReturnType<typeof useRound<PublicQuestion, TrailAnswer, AnswerResultDto>>;

/** What each game's view gets from the round: its question, and what is the same in every game. */
export interface QuestionViewProps<K extends PublicQuestion['kind']> {
  question: Extract<PublicQuestion, { kind: K }>;
  game: Round;
  /** The trail part of the question ("T3.5"). */
  part: string | undefined;
  /** True while a dialog is open over the round. */
  paused: boolean;
  /**
   * The same on the template of every game, the state of the answer on its way included
   * (`status`, `busy`): no game draws it.
   */
  frame: {
    bar: ReactNode;
    note: string | undefined;
    stageLabel: string;
    dialog: ReactNode;
    status: ReactNode;
    busy: boolean;
  };
}

/** "No computador, as teclas 1 e 2 também respondem.": as many keys as answers. */
export const shortcutsHint = (t: TFunction, options: number): string =>
  options === 2 ? t('round.shortcutsHintTwo') : t('round.shortcutsHint', { last: options });

/** ✓, ~ or ✗. */
export const resultOf = (grade: AnswerResultDto): 'correct' | 'partial' | 'wrong' =>
  (grade.result as 'correct' | 'partial' | 'wrong' | undefined) ?? (grade.isCorrect ? 'correct' : 'wrong');

/** "Toque o Sol": the name of the note asked for in dark orange (`destaque-texto`). */
export function highlightNote(title: string, letter: Letter): ReactNode {
  const name = letterName(letter);
  const at = title.indexOf(name);
  if (at < 0) return title;
  // "Dós" keeps its plural ending inside the color
  const end = title.slice(at + name.length).search(/[^\p{L}]|$/u) + at + name.length;
  return (
    <>
      {title.slice(0, at)}
      <span className="text-destaque-texto">{title.slice(at, end)}</span>
      {title.slice(end)}
    </>
  );
}
