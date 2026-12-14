import type { PublicQuestion } from '@clube/games';
import type { Letter, PitchedNote } from '@clube/theory';
import type { TFunction } from 'i18next';
import type { ReviewItemDto } from '../api/generated';
import { toQuestion } from '../games/TrailRound';
import { listenQuestionText, optionLabel } from './listen-text';
import { findPromptText, keyName, letterName, nameQuestionText } from './keyboard-text';
import { reportNoteLabel } from './report-text';
import { staffAnswerText, touchNames } from './staff-game-text';
import { substageTitle } from './trail-text';

/** An error that can only be asked again with the sound on (Ouça e responda). */
export const needsSound = (item: ReviewItemDto): boolean => item.question.kind === 'listen';

/** One error of the Revisão in words: the part, the subject and the last answer. */
export interface ReviewItemText {
  /** "T2 · Toque a nota"; for a sound subject "T1 · sons próximos". */
  label: string;
  /** Where it happened, when not on the trail: "no Desafio do dia". */
  origin?: string | undefined;
  /** "Lá", "Dó central", "Grave". */
  subject: string;
  /** The question, when the subject alone is not enough ("Que nota vem depois do Mi?"). */
  context?: string;
  /** "Você tocou o Si (2 vezes)"; for a sound subject "Errou 4 vezes". */
  lastAnswer: string;
}

function optionText(t: TFunction, q: PublicQuestion, index: number): string {
  if (q.kind === 'listen') return q.options[index] ? optionLabel(t, q.options[index]) : '';
  if (q.kind === 'find') return '';
  if (q.kind === 'staffText') return q.options[index] ? staffAnswerText(t, q.options[index]) : '';
  const letter = q.options[index] as Letter | undefined;
  return letter ? letterName(letter) : '';
}

/** A note on the staff, as in the report: "Ré · embaixo da pauta". */
const onStaff = (t: TFunction, p: PitchedNote) => reportNoteLabel(t, { ...p.note, octave: p.octave });

/** The words of an error on the Revisão list; `forTeacher`: about the student ("Tocou o Dó"), not to them. */
export function reviewItemText(t: TFunction, item: ReviewItemDto, forTeacher = false): ReviewItemText {
  const q = toQuestion(item.question);
  const tr = t as unknown as (key: string, options?: Record<string, unknown>) => string;
  const title = substageTitle(t, item.substage);
  const said = forTeacher ? 'modes.review.student' : 'modes.review';
  const origin =
    item.source === 'daily_challenge' || item.source === 'free_practice'
      ? tr(`modes.review.from.${item.source}`)
      : undefined;
  const times = item.misses > 1 ? ` ${t('modes.review.times', { count: item.misses })}` : '';

  // Ouça e responda: the subject is the part at its level, never "Som 2" (it changes every draw)
  if (typeof item.level === 'number') {
    const missed = t('modes.review.missed', { count: item.misses });
    if (item.pair && item.pair.length === 2) {
      const [a = '', b = ''] = item.pair.map((v) => tr(`listen.instruments.${v}`));
      return {
        label: `${item.stage} · ${title}`,
        origin,
        subject: t('modes.review.pair', { a, b }),
        lastAnswer: missed,
      };
    }
    const levelName = tr(`modes.review.levels.${item.substage.replace('.', '-')}.l${item.level}`, {
      defaultValue: t('modes.review.level', { level: item.level }),
    });
    return { label: `${item.stage} · ${levelName}`, origin, subject: title, lastAnswer: missed };
  }
  const label = `${item.stage} · ${title}`;

  if (q.kind === 'find') {
    const p = q.prompt;
    const subject =
      p.type === 'staff'
        ? onStaff(t, p.note)
        : 'letter' in p
          ? letterName(p.letter)
          : findPromptText(t, p, q.taps).title;
    const tapped = item.lastAnswer.keys?.[0];
    // black keys have no name until T9
    const named = (key: number) => (p.type === 'staff' ? touchNames(t, p.note, key).chosen : keyName(key));
    const name = tapped !== undefined ? named(tapped) : undefined;
    const answer = name ? tr(`${said}.youTapped`, { answer: name }) : tr(`${said}.youTappedBlack`);
    return { label, origin, subject, lastAnswer: answer + times };
  }
  const right = optionText(t, q, item.rightAnswer.optionIndex ?? -1);
  const chosen = optionText(t, q, item.lastAnswer.optionIndex ?? -1);
  const lastAnswer = tr(`${said}.youChose`, { answer: chosen }) + times;
  if (q.kind === 'staff') return { label, origin, subject: onStaff(t, q.note), lastAnswer };
  // "Esta nota é o Sol?": the subject is the note shown
  if (q.kind === 'staffText') return { label, origin, subject: onStaff(t, q.notes[0]!), lastAnswer };
  if (q.kind === 'name') return { label, origin, subject: right, context: nameQuestionText(t, q.stimulus), lastAnswer };
  return { label, origin, subject: right, context: listenQuestionText(t, q).title, lastAnswer };
}
