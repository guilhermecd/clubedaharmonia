import { type PublicQuestion, type PublicStaffSequenceQuestion, missedCard, missedNote } from '@clube/games';
import { type Clef, type Letter, type PitchedNote, noteAtStep } from '@clube/theory';
import type { TFunction } from 'i18next';
import type { ReviewItemDto } from '../api/generated';
import { listenQuestionText, optionLabel } from './listen-text';
import { meterFillTitle, meterOptionWords, meterQuestionText } from './meter-text';
import { pitchOptionText, pitchQuestionText } from './pitch-text';
import { scaleSequenceText } from './scale-text';
import { keyPairsTitle, keySignatureText } from './keysig-text';
import { fillTitle, rhythmOptionWords, rhythmQuestionText, rhythmSpotTitle } from './rhythm-text';
import { findPromptText, keyName, letterName, nameQuestionText, noteToTap } from './keyboard-text';
import { reportNoteLabel } from './report-text';
import { noteOfStaffText, touchNames } from './staff-game-text';
import {
  chordFindText,
  chordOptionText,
  chordPlaceTitle,
  chordQuestionText,
  isChordFind,
  isDrawnChord,
} from './chord-text';
import { levelText, substageTitle } from './trail-text';
import { intervalOptionText, intervalQuestionText, isDrawnInterval } from './interval-text';

/** An error that can only be asked again with the sound on (Ouça e responda). */
export const needsSound = (item: ReviewItemDto): boolean =>
  item.question.kind === 'listen' ||
  item.question.kind === 'soundSequence' ||
  item.question.kind === 'rhythmSequence' ||
  (item.question.kind === 'find' && 'sound' in item.question.prompt);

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
  // T1 v2.0 (CC): the sentence
  if (q.kind === 'statement') return q.options[index] ? t(`statements.${q.options[index]}` as never) : '';
  if (q.kind === 'listen') return q.options[index] ? optionLabel(t, q.options[index]) : '';
  if (q.kind !== 'staff' && q.kind !== 'name') return '';
  const letter = q.options[index];
  return letter ? letterName(letter) : '';
}

/** A note on the staff, as in the report: "Ré · embaixo da pauta". */
const onStaff = (t: TFunction, p: PitchedNote, clef?: Clef) =>
  reportNoteLabel(t, { ...p.note, octave: p.octave, clef });

/** The note to write, or the first one of the board or of the sequence with a wrong name, and the name given to it. */
function writtenNote(
  q: Extract<PublicQuestion, { kind: 'place' | 'pairs' }> | PublicStaffSequenceQuestion,
  { rightAnswer, lastAnswer }: ReviewItemDto,
): { note: PitchedNote; clef: Clef | undefined; given: Letter | undefined } {
  if (q.kind === 'place') {
    const at = (step: number) => noteAtStep(step, q.clefSign ?? 'treble');
    const note = at(rightAnswer.step ?? 0);
    return { note, clef: q.clefSign, given: at(lastAnswer.step ?? rightAnswer.step ?? 0).note.letter };
  }
  if (q.kind === 'sequence') {
    const names = lastAnswer.names ?? [];
    const at = missedNote(rightAnswer.names ?? [], { names });
    return { note: q.notes[at]!, clef: q.clefSign, given: names[at] };
  }
  const pairs = lastAnswer.pairs ?? [];
  const missed = missedCard(rightAnswer.pairs ?? [], { pairs });
  const { note, clefSign } = q.cards[missed]!;
  const linked = pairs[missed] ?? -1;
  return { note, clef: clefSign, given: q.partners?.[linked]?.note.note.letter ?? q.names[linked] };
}

/** The words of an error on the Revisão list; `forTeacher`: about the student ("Tocou o Dó"), not to them. */
export function reviewItemText(t: TFunction, item: ReviewItemDto, forTeacher = false): ReviewItemText {
  const q: PublicQuestion = item.question;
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
    const levelName = levelText(t, item.substage, item.level) ?? t('modes.review.level', { level: item.level });
    return { label: `${item.stage} · ${levelName}`, origin, subject: title, lastAnswer: missed };
  }
  const label = `${item.stage} · ${title}`;

  // a chord on the keys or on the staff: one key or one note alone says nothing of it
  if (q.kind === 'find' && isChordFind(q.prompt))
    return {
      label,
      origin,
      subject: chordFindText(t, q.prompt).title,
      lastAnswer: t('modes.review.missed', { count: item.misses }),
    };
  if (q.kind === 'place' && q.prompt.type === 'chord')
    return {
      label,
      origin,
      subject: chordPlaceTitle(t, q.prompt.symbol),
      lastAnswer: t('modes.review.missed', { count: item.misses }),
    };

  if (q.kind === 'find') {
    const p = q.prompt;
    const asked = noteToTap(p);
    const subject = asked
      ? onStaff(t, asked, 'clefSign' in p ? p.clefSign : undefined)
      : p.type === 'between'
        ? (keyName(item.rightAnswer.keys?.[0] ?? 0) ?? '')
        : 'letter' in p
          ? letterName(p.letter)
          : findPromptText(t, p, q.taps).title;
    const tapped = item.lastAnswer.keys?.[0];
    // black keys have no name until T9
    const named = (key: number) => (asked ? touchNames(t, asked, key).chosen : keyName(key));
    const name = tapped !== undefined ? named(tapped) : undefined;
    const answer = name ? tr(`${said}.youTapped`, { answer: name }) : tr(`${said}.youTappedBlack`);
    return { label, origin, subject, lastAnswer: answer + times };
  }
  // "Tecla 1", "Nota 2", a card and "Sim" say nothing without the drawing: only how many times
  const missed = t('modes.review.missed', { count: item.misses });
  if (q.kind === 'keyChoice') {
    const size = q.keyboard.lit.length === 2 ? 2 : 3;
    const subject = q.letter ? letterName(q.letter) : findPromptText(t, { type: 'group', size }, 1).title;
    return { label, origin, subject, lastAnswer: missed };
  }
  if (q.kind === 'spot') {
    const card = q.options[item.rightAnswer.optionIndex ?? 0]!;
    return { label, origin, subject: onStaff(t, card.note, q.clefSign), lastAnswer: missed };
  }
  if (q.kind === 'sameNote') return { label, origin, subject: onStaff(t, q.note, q.clefSign), lastAnswer: missed };
  if (q.kind === 'keySequence') {
    // the first key missed
    const keys = item.lastAnswer.keys ?? [];
    const at = Math.max(
      0,
      (item.rightAnswer.keys ?? []).findIndex((key, i) => keys[i] !== key),
    );
    return { label, origin, subject: onStaff(t, q.notes[at]!, q.clefSign), lastAnswer: missed };
  }
  if (q.kind === 'staffText') {
    const note = noteOfStaffText(q, item.rightAnswer.optionIndex ?? 0);
    return { label, origin, subject: onStaff(t, note, q.clefSign), lastAnswer: missed };
  }
  // T2 v2.0 (V5, A4): a run of names without a staff, the subject is the name missed
  if (q.kind === 'sequence' && !('notes' in q)) {
    const right = item.rightAnswer.names ?? [];
    const names = item.lastAnswer.names ?? [];
    const at = missedNote(right, { names });
    const chosen = names[at];
    const lastAnswer = chosen ? tr(`${said}.youChose`, { answer: letterName(chosen) }) + times : missed;
    return { label, origin, subject: letterName(right[at] ?? q.given), lastAnswer };
  }
  if (q.kind === 'place' || q.kind === 'pairs' || q.kind === 'sequence') {
    const { note, clef, given } = writtenNote(q, item);
    // the right name in another octave would look right
    const told = given && given !== note.note.letter;
    const lastAnswer = told ? tr(`${said}.youChose`, { answer: letterName(given) }) + times : missed;
    return { label, origin, subject: onStaff(t, note, clef), lastAnswer };
  }
  // T5: the question itself; a chosen figure, name or length is said, a card or a board is not
  if (q.kind === 'rhythm') {
    const at = (i: number | undefined) => (i === undefined || !q.options[i] ? '' : rhythmOptionWords(t, q.options[i]));
    const chosen = at(item.lastAnswer.optionIndex);
    return {
      label,
      origin,
      subject: at(item.rightAnswer.optionIndex),
      context: rhythmQuestionText(t, q).title,
      lastAnswer: chosen ? tr(`${said}.youChose`, { answer: chosen }) + times : missed,
    };
  }
  // T6: the question itself; a chosen word, number or length is said, a card or a drawing is not
  if (q.kind === 'meter') {
    const drawn = (i: number) => ['score', 'pulses', 'symbol'].includes(q.options[i]?.kind ?? 'score');
    const at = (i: number | undefined) =>
      i === undefined || !q.options[i] || drawn(i) ? '' : meterOptionWords(t, q.options[i], i);
    const chosen = at(item.lastAnswer.optionIndex);
    return {
      label,
      origin,
      // the right word with the question around it; a drawn answer: the question alone
      subject: at(item.rightAnswer.optionIndex) || meterQuestionText(t, q).title,
      ...(at(item.rightAnswer.optionIndex) ? { context: meterQuestionText(t, q).title } : {}),
      lastAnswer: chosen ? tr(`${said}.youChose`, { answer: chosen }) + times : missed,
    };
  }
  if (q.kind === 'rhythmSpot') return { label, origin, subject: rhythmSpotTitle(t, q), lastAnswer: missed };
  if (q.kind === 'fill')
    return { label, origin, subject: q.time ? meterFillTitle(t, q) : fillTitle(t, q), lastAnswer: missed };
  if (q.kind === 'rhythmPairs') {
    const rests = q.partners.every((g) => g.rest);
    return {
      label,
      origin,
      subject: t(rests ? 'rhythm.questions.pairsRests' : 'rhythm.questions.pairsGroups'),
      lastAnswer: missed,
    };
  }
  if (q.kind === 'rhythmSequence')
    return {
      label,
      origin,
      subject: t(q.time ? 'meter.questions.sequence' : 'rhythm.questions.sequence'),
      lastAnswer: missed,
    };
  // T7: the question itself; a chosen word or name is said, a card, a keyboard or a pair is not
  if (q.kind === 'pitch') {
    const words = (i: number | undefined) =>
      i === undefined || !q.options[i] || !['word', 'name', 'degreeChange', 'noteStep'].includes(q.options[i].kind)
        ? ''
        : pitchOptionText(t, q.options[i], i);
    const chosen = words(item.lastAnswer.optionIndex);
    const title = pitchQuestionText(t, q).title;
    const rightWords = words(item.rightAnswer.optionIndex);
    return {
      label,
      origin,
      subject: rightWords || title,
      ...(rightWords ? { context: title } : {}),
      lastAnswer: chosen ? tr(`${said}.youChose`, { answer: chosen }) + times : missed,
    };
  }
  // T10: the question itself; an answer in words is said, a card or a staff is not
  if (q.kind === 'noteInterval') {
    const words = (i: number | undefined) => {
      const option = i === undefined ? undefined : q.options[i];
      return !option || i === undefined || isDrawnInterval(option) ? '' : intervalOptionText(t, option, i);
    };
    const title = intervalQuestionText(t, q).title;
    const rightWords = words(item.rightAnswer.optionIndex);
    const chosen = words(item.lastAnswer.optionIndex);
    return {
      label,
      origin,
      subject: rightWords || title,
      ...(rightWords ? { context: title } : {}),
      lastAnswer: chosen ? tr(`${said}.youChose`, { answer: chosen }) + times : missed,
    };
  }
  // a chord: the question itself; an answer in words is said, a card or a staff is not
  if (q.kind === 'chord') {
    const words = (i: number | undefined) => {
      const option = i === undefined ? undefined : q.options[i];
      return !option || i === undefined || isDrawnChord(option) ? '' : chordOptionText(t, option, i);
    };
    const title = chordQuestionText(t, q).title;
    const rightWords = words(item.rightAnswer.optionIndex);
    const chosen = words(item.lastAnswer.optionIndex);
    return {
      label,
      origin,
      subject: rightWords || title,
      ...(rightWords ? { context: title } : {}),
      lastAnswer: chosen ? tr(`${said}.youChose`, { answer: chosen }) + times : missed,
    };
  }
  if (q.kind === 'notePairs') return { label, origin, subject: t('pitch.pairs.question'), lastAnswer: missed };
  if (q.kind === 'pathSequence') return { label, origin, subject: t('pitch.sequence.question'), lastAnswer: missed };
  // T9: what was written or linked
  if (q.kind === 'keySignature') return { label, origin, subject: keySignatureText(t, q).title, lastAnswer: missed };
  if (q.kind === 'keyPairs') return { label, origin, subject: keyPairsTitle(t, q), lastAnswer: missed };
  // T8: what was built (a scale, its steps, a melody)
  if (q.kind === 'scaleSequence') return { label, origin, subject: scaleSequenceText(t, q).title, lastAnswer: missed };
  // T1 v2.0: what was built, never the sounds in words
  if (q.kind === 'soundSequence')
    return { label, origin, subject: t(`soundSequence.subject.${q.ask}`), lastAnswer: missed };
  const right = optionText(t, q, item.rightAnswer.optionIndex ?? -1);
  const chosen = optionText(t, q, item.lastAnswer.optionIndex ?? -1);
  const lastAnswer = tr(`${said}.youChose`, { answer: chosen }) + times;
  if (q.kind === 'staff') return { label, origin, subject: onStaff(t, q.note, q.clefSign), lastAnswer };
  if (q.kind === 'name') return { label, origin, subject: right, context: nameQuestionText(t, q.stimulus), lastAnswer };
  if (q.kind === 'statement') return { label, origin, subject: right, context: t('statement.question'), lastAnswer };
  return { label, origin, subject: right, context: listenQuestionText(t, q).title, lastAnswer };
}
