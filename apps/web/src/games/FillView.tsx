import type { RhythmSymbol } from '@clube/theory';
import { useTranslation } from 'react-i18next';
import { MeterScoreView, RhythmLine, useSequenceBoard } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { meterFillLine, meterFillTitle, scoreLabel, symbolText } from '../game-text/meter-text';
import { fillLine, fillTitle, lineLabel, symbolLabel } from '../game-text/rhythm-text';
import { type QuestionViewProps, resultOf } from './question-view';

const groupOf = (piece: RhythmSymbol) => ({ figure: piece.figure, rest: piece.rest, count: 1 });

/**
 * T5 · Complete os tempos (O12 to O14): a bank of figures (and, in O14, rests), each usable many
 * times, and as many places as pieces asked. Any order and any choice with the right total, the
 * right number of pieces and the right number of rests is ✓; up to one beat off (or the total right
 * with the rests wrong) is ~. Nothing sounds. After the answer, the line made and, when it was not
 * right, one right way.
 */
export function FillView({ question, game, paused, errorLine, frame }: QuestionViewProps<'fill'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  // T6 Monte o compasso: the bar's time signature and its fixed start; the pieces may be dotted
  const time = question.time;
  const words = question.bank.map((piece) => (time ? symbolText(t, piece) : symbolLabel(t, piece)));
  const pieceOf = (word: string) => question.bank[words.indexOf(word)];
  const board = useSequenceBoard({
    cards: words,
    places: question.pieces,
    reusable: true,
    disabled: Boolean(grade) || game.pending !== undefined || paused,
    renderWord: (word) => {
      const piece = pieceOf(word);
      return piece ? (
        <>
          {piece.dotted ? (
            <MeterScoreView option size="piece" score={{ notes: [piece], bars: [], end: 'none' }} label="" />
          ) : (
            <RhythmLine option size="place" groups={[groupOf(piece)]} label="" />
          )}
          <span className="sr-only">{word}</span>
        </>
      ) : (
        word
      );
    },
    cardsLabel: t('rhythm.labels.bank'),
    drawn: true,
    onReady: (order) => game.answer({ order }),
  });
  const given = grade && 'order' in grade.answer ? grade.answer.order : undefined;
  const result = grade ? resultOf(grade.result) : undefined;
  const example = grade?.result.correctOrder?.map((i) => groupOf(question.bank[i]!));
  const start = time && { time, notes: question.prefix ?? [], bars: [], end: 'none' as const };
  const exampleScore =
    time && grade?.result.correctOrder
      ? {
          time,
          notes: [...(question.prefix ?? []), ...grade.result.correctOrder.map((i) => question.bank[i]!)],
          bars: [],
          end: 'final' as const,
        }
      : undefined;
  return (
    <RoundTemplate
      {...frame}
      question={time ? meterFillTitle(t, question) : fillTitle(t, question)}
      questionHint={grade ? undefined : t(time ? 'meter.hints.fill' : 'rhythm.hints.fill')}
      tight={Boolean(grade)}
      stimulus={
        <div className="flex flex-col gap-3">
          {start && <MeterScoreView size="piece" score={start} label={scoreLabel(t, start)} />}
          {board.places}
          {grade && result !== 'correct' && exampleScore && (
            <figure className="flex flex-col items-center gap-1">
              <figcaption className="text-base leading-6 font-bold">{t('rhythm.feedback.fillExample')}</figcaption>
              <MeterScoreView score={exampleScore} label={scoreLabel(t, exampleScore)} />
            </figure>
          )}
          {grade && result !== 'correct' && !time && example && (
            <figure className="flex flex-col items-center gap-1">
              <figcaption className="text-base leading-6 font-bold">{t('rhythm.feedback.fillExample')}</figcaption>
              <RhythmLine groups={example} label={lineLabel(t, example)} />
            </figure>
          )}
        </div>
      }
      answers={
        <>
          {!grade && board.cards}
          {errorLine}
        </>
      }
      feedback={
        grade &&
        result &&
        given && (
          <Feedback
            key={current}
            result={result}
            title={t(`rhythm.feedback.${result}`)}
            line={time ? meterFillLine(t, question, given, result) : fillLine(t, question, given, result)}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
