import type { TrebleReadingExplanation } from '@clube/games';
import { type Note, formatNote } from '@clube/theory';
import type { TFunction } from 'i18next';
import { placeText, positionText } from './staff-text';

/** Step counts written as words ("dois degraus"). */
const NUMBER_WORDS = {
  2: 'numbers.2',
  3: 'numbers.3',
  4: 'numbers.4',
  5: 'numbers.5',
  6: 'numbers.6',
  7: 'numbers.7',
} as const;

/** Note names of stage 1: Dó-Ré-Mi, no letters (letters come in T12). */
export function noteName(n: Note): string {
  return formatNote(n, { naming: 'solfege' });
}

/**
 * Title and one-line explanation of the feedback panel.
 * Right: "Isso! É Lá." / "Lá fica no 2º espaço da pauta."
 * Wrong: "Era Lá." / "Sol fica na 2ª linha. Lá é o espaço logo acima."
 */
export function trebleReadingFeedback(
  t: TFunction,
  explanation: TrebleReadingExplanation,
): { title: string; line: string } {
  const name = noteName(explanation.note.note);
  if (explanation.result === 'correct') {
    const inStaff = explanation.position.region === 'inside';
    return {
      title: t('lightning.correctTitle', { note: name }),
      line: t(inStaff ? 'lightning.sitsAtInStaff' : 'lightning.sitsAt', {
        note: name,
        position: positionText(t, explanation.position),
      }),
    };
  }
  const chosenName = noteName(explanation.chosen.note);
  const where = t('lightning.sitsAt', { note: chosenName, position: positionText(t, explanation.chosenPosition) });
  const { steps } = explanation;
  let relation: string;
  if (Math.abs(steps) === 1) {
    const target = placeText(t, explanation.position);
    relation =
      steps > 0
        ? t('lightning.isJustAbove', { note: name, target })
        : t('lightning.isJustBelow', { note: name, target });
  } else {
    const distance = Math.abs(steps);
    const wordKey = NUMBER_WORDS[distance as keyof typeof NUMBER_WORDS] as (typeof NUMBER_WORDS)[2] | undefined;
    const count = wordKey ? t(wordKey) : String(distance);
    relation =
      steps > 0
        ? t('lightning.isStepsAbove', { note: name, amount: count })
        : t('lightning.isStepsBelow', { note: name, amount: count });
  }
  return { title: t('lightning.wrongTitle', { note: name }), line: `${where} ${relation}` };
}
