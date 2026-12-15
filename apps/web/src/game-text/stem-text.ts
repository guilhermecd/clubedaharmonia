import type { PublicQuestion, StaffAnswer, StemCard } from '@clube/games';
import { type PitchedNote, type Stem, stemOf } from '@clube/theory';
import type { TFunction } from 'i18next';
import { placeInClef } from './clef-text';

/** Texts about stems (today T4.8): the rule of the 3rd line, and the side of the note. */

type StaffText = Extract<PublicQuestion, { kind: 'staffText' }>;
interface FeedbackText {
  title: string;
  line: string;
}

/** "haste para cima, do lado direito". */
const stemText = (t: TFunction, { direction, side }: Stem) =>
  t('staff.stems.stemText', { way: t(`staff.stems.way.${direction}`), side: t(`staff.stems.side.${side}`) });

/** "Cartão 1: nota no 2º espaço, haste para cima, do lado direito": what is drawn, right or wrong. */
export const stemCardText = (t: TFunction, { note, stem }: StemCard, number: number): string =>
  t('staff.stems.card', {
    number,
    place: placeInClef(t, note, 'treble'),
    way: t(`staff.stems.way.${stem.direction}`),
    side: t(`staff.stems.side.${stem.side}`),
  });

/** The staff of the questions with stems, in words; before the answer, a missing stem is not told. */
export function stemStaffText(t: TFunction, q: StaffText, answered: boolean): string {
  if (!q.stems) return t(answered ? 'staff.stems.withStemLabel' : 'staff.stems.noStemLabel');
  return t('staff.stems.pairLabel', { first: stemText(t, q.stems[0]!), second: stemText(t, q.stems[1]!) });
}

/** Why a drawn stem is wrong: the way it should go, or the side it should be on. */
export function stemMistake(t: TFunction, { note, stem }: StemCard, name: string = t('staff.stems.theNote')): string {
  const { direction } = stemOf(note, 'treble');
  if (stem.direction !== direction) {
    return t(direction === 'up' ? 'staff.stems.upWrong' : 'staff.stems.downWrong', { note: name });
  }
  return t(direction === 'up' ? 'staff.stems.upSide' : 'staff.stems.downSide');
}

/** Feedback of the questions about stems answered with words. */
export function stemFeedback(t: TFunction, q: StaffText, right: StaffAnswer, correct: boolean): FeedbackText {
  const note: PitchedNote = q.notes[0]!;
  const { direction, side } = stemOf(note, 'treble');
  const name = t('staff.stems.theNote');
  const rule = t(direction === 'up' ? 'staff.stems.upSide' : 'staff.stems.downSide');
  if (q.ask === 'stemSide') {
    return correct
      ? { title: t('staff.correct'), line: rule }
      : {
          title: t(`staff.stems.stays.${side}`),
          line: `${t('staff.stems.upSide')} ${t('staff.stems.downSide')}`,
        };
  }
  if (q.ask === 'whichStem') {
    const number = right === 'note1' ? 1 : 2;
    const wrong = { note: q.notes[2 - number]!, stem: q.stems![2 - number]! };
    return {
      title: correct ? t('staff.correct') : t('staff.pair.wrong', { number }),
      line: stemMistake(t, wrong, t('staff.stems.noteNumber', { number: 3 - number })),
    };
  }
  return correct
    ? { title: t('staff.correct'), line: t(direction === 'up' ? 'staff.stems.up' : 'staff.stems.down', { note: name }) }
    : {
        title: t(`staff.stems.goes.${direction}`),
        line: t(direction === 'up' ? 'staff.stems.upWrong' : 'staff.stems.downWrong', { note: name }),
      };
}
