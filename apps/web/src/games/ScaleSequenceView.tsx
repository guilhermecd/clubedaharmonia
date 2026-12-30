import { type ScaleItem, filledRow, melodyPlacesRight, motifPlacesRight, rowPitches, scaleItemKey } from '@clube/games';
import { type Letter, type PrintedSign, pitchedNote } from '@clube/theory';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/atoms';
import { KeyStaffView, MeterScoreView, Staff, useSequenceBoard } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { chordSequenceFeedback, isChordSequence } from '../game-text/chord-text';
import { keyStaffLabel } from '../game-text/keysig-text';
import { scoreLabel } from '../game-text/meter-text';
import { motifDegrees } from '../game-text/minor-scale-text';
import { noteName } from '../game-text/note-name';
import { scaleItemWord, scaleSequenceFeedback, scaleSequenceText } from '../game-text/scale-text';
import { type QuestionViewProps, resultOf } from './question-view';
import { useStaffPlayer } from './staff-player';

/** The signs of the bank of names and signs (EM25), in the order of the buttons. */
const SPELLING_SIGNS = ['none', 'sharp', 'flat'] as const satisfies readonly PrintedSign[];
const SIGN_GLYPH = { none: '', sharp: '♯', flat: '♭' } as const;
const LETTERS: readonly Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/**
 * T8 · Monte a sequência (EM04, EM05, EM11, EM25, EM31, EM35, EM42, EM61): places in a row, some given
 * and fixed (the tonic, a melody's first and last notes), the others filled from a bank. A place is
 * right by what is put in it, never by which card. Eight places wrap to two lines of four on a phone.
 *
 * - EM25 (`spelling`): the bank is every name with no sign, ♯ and ♭; the screen asks for the sign and
 *   then the name, so nothing tells how many signs the scale has.
 * - EM61 (`melody`): any melody that keeps the conditions is right; each place is marked by them, and
 *   the feedback shows one right melody as an example, never as the only one.
 *
 * Nothing sounds before the answer; after it, the row sounds (the student's, when right).
 */
export function ScaleSequenceView({ question, game, paused, frame }: QuestionViewProps<'scaleSequence'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const words = question.bank.map((item) => scaleItemWord(t, item));
  const right = grade?.result.correctOrder;
  const given = grade && 'order' in grade.answer ? grade.answer.order : undefined;
  const { playStaffNotes } = useStaffPlayer([], current);
  // EM61: each place by the conditions (the same rule the API graded with), never by one answer
  // T11 (EMN44): a motif too, by the degrees each place may have
  const judge = question.ask === 'melody' ? melodyPlacesRight : question.motif ? motifPlacesRight : undefined;
  const rightPlaces = given && judge?.({ ...question, answer: [] }, given);
  const board = useSequenceBoard({
    cards: words,
    places: question.slots.filter((s) => s === null).length,
    given: question.slots.map((slot) => (slot ? scaleItemWord(t, slot) : null)),
    wrap: 4,
    reusable: question.reusable,
    disabled: game.pending !== undefined || paused,
    answer: right?.map((i) => words[i]!),
    rightPlaces,
    filled: question.filled,
    captions: question.motif && motifDegrees(t, question.motif.places),
    cardsLabel: t(question.ask === 'buildSteps' ? 'scale.sequence.stepsCards' : 'scale.sequence.cards'),
    onReady: (order) => game.answer({ order }),
  });
  const text = scaleSequenceText(t, question);
  const result = grade ? resultOf(grade.result) : undefined;
  const rightCount = right && given ? placesRight(question.bank, right, given, rightPlaces) : 0;
  const example = right ? filledRow(question, right).map((item) => scaleItemWord(t, item)) : [];
  const feedback =
    result &&
    (isChordSequence(question) && right
      ? chordSequenceFeedback(t, question, result, rowPitches(question, right))
      : scaleSequenceFeedback(t, question, result, rightCount, example));
  // after the answer the row sounds, each name in its register: the student's when right, else the right one
  const playRow =
    question.ask === 'buildSteps' || !right
      ? undefined
      : () => void playStaffNotes(rowPitches(question, result === 'correct' && given ? given : right));
  return (
    <RoundTemplate
      {...frame}
      beside={Boolean(question.spelling) || isChordSequence(question)}
      question={text.title}
      questionHint={grade ? undefined : text.hint}
      // T9: a staff with its key signature over the board is tall before the answer too
      tight={Boolean(grade || question.keyStaff || question.score)}
      stimulus={
        <div className="flex flex-col gap-3">
          {question.staff && (
            <Staff
              clef={question.staff.clef}
              label={t('scale.sequence.staffLabel', {
                clef: t(`scale.labels.${question.staff.clef === 'bass' ? 'fa' : 'sol'}`),
                count: question.staff.notes.length,
              })}
              notes={question.staff.notes.map((n) => ({ note: pitchedNote(n.letter, n.octave), sign: n.sign }))}
            />
          )}
          {/* T9: the key signature of the scale to build (AC28) or the notes to read under it (AC40) */}
          {question.keyStaff && <KeyStaffView staff={question.keyStaff} label={keyStaffLabel(t, question.keyStaff)} />}
          {/* T9 (AC50): the bar to read, with its key signature, signs and ties */}
          {question.score && <MeterScoreView score={question.score} label={scoreLabel(t, question.score)} />}
          {board.places}
        </div>
      }
      answers={
        question.spelling
          ? !grade && (
              <SpellingBank bank={question.bank} board={board} disabled={game.pending !== undefined || paused} />
            )
          : board.cards
      }
      feedback={
        grade &&
        feedback && (
          <Feedback
            key={current}
            result={result!}
            title={feedback.title}
            line={feedback.line}
            onListen={playRow}
            onContinue={game.next}
          />
        )
      }
    />
  );
}

/** Places right: by the conditions (EM61), or by what each place has (a name by its spelling). */
function placesRight(
  bank: readonly ScaleItem[],
  right: readonly number[],
  given: readonly number[],
  byConditions: readonly boolean[] | undefined,
): number {
  if (byConditions) return byConditions.filter(Boolean).length;
  return right.filter(
    (card, i) => given[i] !== undefined && scaleItemKey(bank[given[i]!]!) === scaleItemKey(bank[card]!),
  ).length;
}

/**
 * EM25: the sign first (Sem sinal, ♯, ♭; it stays chosen), then the name, put in the next empty
 * place. Each name with each sign is one card of the bank; none is used up.
 */
function SpellingBank({
  bank,
  board,
  disabled,
}: {
  bank: readonly ScaleItem[];
  board: ReturnType<typeof useSequenceBoard>;
  disabled: boolean;
}) {
  const { t } = useTranslation();
  const [sign, setSign] = useState<(typeof SPELLING_SIGNS)[number]>('none');
  const accidental = sign === 'sharp' ? 1 : sign === 'flat' ? -1 : 0;
  const cardOf = (letter: Letter) =>
    bank.findIndex(
      (item) => item.kind === 'name' && item.note.note.letter === letter && item.note.note.accidental === accidental,
    );
  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label={t('scale.sequence.signs')} className="grid grid-cols-3 gap-2">
        {SPELLING_SIGNS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={sign === s}
            disabled={disabled}
            onClick={() => setSign(s)}
            className={`flex min-h-14 items-center justify-center rounded-xl border-2 px-1 text-lg leading-6 font-extrabold transition-transform enabled:active:scale-[0.97] disabled:opacity-40 ${
              sign === s
                ? 'border-primaria bg-item-ativo text-texto ring-4 ring-primaria ring-inset'
                : 'border-borda bg-fundo text-texto'
            }`}
          >
            {s === 'none' ? (
              t('scale.sequence.noSign')
            ) : (
              <span className="text-3xl leading-8" aria-label={t(`pitch.signs.${s}`)}>
                {SIGN_GLYPH[s]}
              </span>
            )}
          </button>
        ))}
      </div>
      <div role="group" aria-label={t('scale.sequence.letters')} className="grid grid-cols-4 gap-2">
        {LETTERS.map((letter) => {
          const card = cardOf(letter);
          const name = noteName({ letter, accidental });
          return (
            <button
              key={letter}
              type="button"
              disabled={disabled || card < 0 || !board.canChoose}
              onClick={() => board.choose(card)}
              className="flex h-16 items-center justify-center rounded-xl border-2 border-borda bg-superficie text-2xl leading-7 font-extrabold text-texto transition-transform enabled:hover:border-primaria enabled:active:scale-[0.97] disabled:opacity-40"
            >
              {name}
            </button>
          );
        })}
      </div>
      <Button fullWidth disabled={disabled || !board.full} onClick={board.send}>
        {t('sequence.ready')}
      </Button>
    </div>
  );
}
