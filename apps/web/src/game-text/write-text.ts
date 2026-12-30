import type { PublicQuestion, PublicStaffSequenceQuestion } from '@clube/games';
import {
  type Clef,
  type Letter,
  type PitchedNote,
  noteAtStep,
  otherClef,
  samePlaceInOtherClef,
  staffPosition,
} from '@clube/theory';
import type { TFunction } from 'i18next';
import { clefName, placeInClef, readReason, sitsText } from './clef-text';
import { letterName } from './keyboard-text';
import { writeSpelledTitle } from './pitch-text';
import { keysigPlaceTitle } from './keysig-text';
import { intervalPlaceTitle } from './interval-text';
import { chordPlaceTitle } from './chord-text';
import { scalePlaceTitle } from './scale-text';
import { staffNoteName } from './staff-text';

/** Texts of the two games of T4 answered by placing or linking notes: Ponha na pauta and Pares. */

type Place = Extract<PublicQuestion, { kind: 'place' }>;
type Pairs = Extract<PublicQuestion, { kind: 'pairs' }>;
type Result = 'correct' | 'partial' | 'wrong';

/** "Ponha o Lá em cima da pauta". */
export function writeQuestionText(t: TFunction, prompt: Place['prompt']): string {
  switch (prompt.type) {
    case 'note': {
      const note = letterName(prompt.letter);
      // T3 v2.0: a reference of register, one exact place
      if (prompt.register === 'middleC') return t('staff.write.middleC');
      if (prompt.register)
        return t(prompt.register === 'lower' ? 'staff.write.noteLower' : 'staff.write.noteHigher', { note });
      if (!prompt.side) return t('staff.write.note', { note });
      return t(prompt.side === 'above' ? 'staff.write.noteAbove' : 'staff.write.noteBelow', { note });
    }
    case 'key':
      return t('staff.write.key');
    case 'step':
      return t(prompt.direction === 'up' ? 'staff.write.stepUp' : 'staff.write.stepDown');
    case 'otherClef':
      return t('staff.write.otherClef');
    // T7 (P4): the name with its sign
    case 'spelled':
      return writeSpelledTitle(t, prompt);
    // T8: a degree of a scale, written or corrected
    case 'scaleDegree':
    case 'fixWritten':
      return scalePlaceTitle(t, prompt);
    // T9 (AC45): a row of names to write under a key signature
    case 'row':
      return keysigPlaceTitle(t, prompt)!;
    // T10: a note written from a fixed one
    case 'interval':
    case 'number':
    case 'change':
    case 'invert':
      return intervalPlaceTitle(t, prompt);
    case 'chord':
      return chordPlaceTitle(t, prompt.symbol);
  }
}

/** The right place nearest to the one chosen: "Ponha o Mi" may have two. */
export const nearestStep = (steps: readonly number[], step: number): number =>
  steps.reduce((best, s) => (Math.abs(s - step) < Math.abs(best - step) ? s : best));

/** The feedback of Ponha na pauta: the note and its place, or where the student put it. */
export function writeFeedback(
  t: TFunction,
  question: Place,
  { step, right }: { step: number; right: number },
  result: Result,
): { title: string; line: string } {
  const clef = question.clefSign ?? 'treble';
  const note = noteAtStep(right, clef);
  if (result === 'correct') {
    const line = t('staff.write.rightLine', { note: staffNoteName(t, note), place: placeInClef(t, note, clef) });
    return { title: t('staff.correct'), line };
  }
  if (result === 'partial') {
    const side = question.prompt.type === 'note' ? question.prompt.side : undefined;
    const asked = side ?? (right > step ? 'higher' : 'lower');
    return {
      title: t('staff.write.almost'),
      line: t(`staff.write.almostWhere.${asked}`, { note: letterName(note.note.letter) }),
    };
  }
  const put = letterName(noteAtStep(step, clef).note.letter);
  const prompt = question.prompt;
  // written on the place the note has on the other clef: the place changes, the pitch stays
  const keptPlace = prompt.type === 'otherClef' && staffPosition(prompt.reference, otherClef(clef)).step === step;
  const line = sitsText(t, note, clef);
  return {
    title: t('staff.write.wrong', { note: put }),
    line: keptPlace ? `${line} ${t('staff.write.samePitch')}` : line,
  };
}

/** "Na clave de fá, a 3ª linha é o Ré. O Si da 3ª linha é na clave de sol." */
function pairReason(t: TFunction, note: PitchedNote, clef: Clef, chosen: Letter): string {
  const { kind, region, number: count } = staffPosition(note, clef);
  // outside the staff a space counts from the staff: the 1st space above has no ledger line
  const outsideSpace = region !== 'inside' && kind === 'space';
  const place = region === 'inside' ? kind : outsideSpace ? (`${region}Space` as const) : region;
  const number = outsideSpace ? count + 1 : count;
  const is = t('staff.pairs.isNote', {
    clef: clefName(t, clef),
    place: t(`staff.pairs.the.${place}`, { number }),
    note: letterName(note.note.letter),
  });
  if (samePlaceInOtherClef(note, clef).note.letter !== chosen) return is;
  const other = t('staff.pairs.otherIs', {
    other: letterName(chosen),
    place: t(`staff.pairs.of.${place}`, { number }),
    clef: clefName(t, otherClef(clef)),
  });
  return `${is} ${other}`;
}

/** "Na clave de fá, o Si fica logo em cima da pauta.": the side of the board the note was not linked to. */
const partnerPlace = (t: TFunction, note: PitchedNote): string =>
  t('staff.pairs.sits', {
    note: staffNoteName(t, note),
    place: placeInClef(t, note, 'bass'),
  });

/** The feedback of Monte a sequência: how many names are right, and where the first note missed is. */
export function sequenceFeedback(
  t: TFunction,
  { notes, clefSign: clef = 'treble' }: PublicStaffSequenceQuestion,
  { given, missed, right }: { given: readonly Letter[]; missed: number; right: readonly Letter[] },
  result: Result,
): { title: string; line: string } {
  if (result === 'correct')
    return { title: t('staff.correct'), line: t('sequence.rightLine', { count: notes.length }) };
  const note = notes[missed]!;
  const chosen = given[missed];
  const count = right.filter((name, i) => name === given[i]).length;
  return {
    title: result === 'partial' ? t('sequence.partial', { count, total: notes.length }) : t('sequence.seeOrder'),
    line:
      clef === 'bass' && chosen === samePlaceInOtherClef(note, clef).note.letter
        ? readReason(t, note, clef, { chosen })
        : sitsText(t, note, clef),
  };
}

type SameNote = Extract<PublicQuestion, { kind: 'sameNote' }>;

/** The feedback of "Qual pauta mostra a mesma nota?": after a mistake, what the other staff shows. */
export function sameNoteFeedback(
  t: TFunction,
  { note, options }: SameNote,
  right: number,
  correct: boolean,
): { title: string; line: string } {
  if (correct) {
    return { title: t('staff.correct'), line: t('staff.sameNote.sameKey', { note: staffNoteName(t, note) }) };
  }
  const other = options[1 - right]!;
  const words = { number: 2 - right, note: letterName(other.note.letter) };
  return {
    title: t('staff.sameNote.wrong', { number: right + 1 }),
    line:
      other.note.letter === note.note.letter
        ? t(other.octave < note.octave ? 'staff.sameNote.otherLower' : 'staff.sameNote.otherHigher', words)
        : t('staff.sameNote.otherNote', { ...words, note: staffNoteName(t, other) }),
  };
}

/** The feedback of Pares: after a mistake, why the first note missed has its name or its partner. */
export function pairsFeedback(
  t: TFunction,
  question: Pairs,
  { missed, chosen }: { missed: number; chosen: Letter | undefined },
  result: Result,
): { title: string; line: string } {
  if (result === 'correct') return { title: t('staff.correct'), line: t('staff.pairs.rightLine') };
  const { note, clefSign = 'treble' } = question.cards[missed]!;
  return {
    title: t(result === 'partial' ? 'staff.pairs.partial' : 'staff.pairs.wrong'),
    line: question.partners || !chosen ? partnerPlace(t, note) : pairReason(t, note, clefSign, chosen),
  };
}
