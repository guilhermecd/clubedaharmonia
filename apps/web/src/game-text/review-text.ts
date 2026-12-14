import type { PublicQuestion } from '@clube/games';
import type { Letter } from '@clube/theory';
import type { TFunction } from 'i18next';
import type { ReviewItemDto } from '../api/generated';
import { toQuestion } from '../games/TrailRound';
import { listenQuestionText, optionLabel } from './listen-text';
import { findPromptText, keyName, letterName, nameQuestionText } from './keyboard-text';
import { noteName } from './treble-reading-text';
import { substageTitle } from './trail-text';

/** One error of the Revisão in words: where it came from, the subject and the last answer. */
export interface ReviewItemText {
  /** "T2 · Toque a nota", or "Desafio do dia". */
  label: string;
  /** "Lá", "Dó central", "Grave". */
  subject: string;
  /** The question, when the subject alone is not enough ("Que nota vem depois do Mi?"). */
  context?: string;
  /** "Você tocou o Si 2 vezes". */
  lastAnswer: string;
}

function optionText(t: TFunction, q: PublicQuestion, index: number): string {
  if (q.kind === 'listen') return q.options[index] ? optionLabel(t, q.options[index]) : '';
  if (q.kind === 'find') return '';
  const letter = q.options[index] as Letter | undefined;
  return letter ? letterName(letter) : '';
}

/** The words of an error on the Revisão list. */
export function reviewItemText(t: TFunction, item: ReviewItemDto): ReviewItemText {
  const q = toQuestion(item.question);
  const label =
    item.source === 'daily_challenge'
      ? t('modes.challenge.name')
      : `${item.stage} · ${substageTitle(t, item.substage)}`;
  const times = item.misses > 1 ? ` ${t('modes.review.times', { count: item.misses })}` : '';

  if (q.kind === 'find') {
    const p = q.prompt;
    const subject = 'letter' in p ? letterName(p.letter) : findPromptText(t, p, q.taps).title;
    const tapped = item.lastAnswer.keys?.[0];
    // black keys have no name until T9
    const name = tapped !== undefined ? keyName(tapped) : undefined;
    const answer = name ? t('modes.review.youTapped', { answer: name }) : t('modes.review.youTappedBlack');
    return { label, subject, lastAnswer: answer + times };
  }
  const right = optionText(t, q, item.rightAnswer.optionIndex ?? -1);
  const chosen = optionText(t, q, item.lastAnswer.optionIndex ?? -1);
  const lastAnswer = t('modes.review.youChose', { answer: chosen }) + times;
  if (q.kind === 'staff') {
    const letter = q.options[item.rightAnswer.optionIndex ?? 0] as Letter;
    return { label, subject: noteName({ letter, accidental: 0 }), lastAnswer };
  }
  if (q.kind === 'name') return { label, subject: right, context: nameQuestionText(t, q.stimulus), lastAnswer };
  return { label, subject: right, context: listenQuestionText(t, q).title, lastAnswer };
}
