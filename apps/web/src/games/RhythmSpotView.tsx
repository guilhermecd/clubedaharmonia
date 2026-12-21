import { type RhythmSpotCard } from '@clube/games';
import { FIGURE_UNITS, stemOf } from '@clube/theory';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/atoms';
import { AnswerGrid, RhythmLine, Staff } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { rhythmSpotLine, rhythmSpotTitle, spotCardLabel, spotCardText, unitsText } from '../game-text/rhythm-text';
import { type QuestionViewProps, shortcutsHint } from './question-view';

/**
 * T5 · Ache o erro about durations (FE, RE, VE, HE): 4 cards, one wrong. A card with a name or a
 * value shows the figure and, under it, what is written; a stem card shows a note on the staff
 * with its stem. After the answer the wrong card shows what is right: its name or value next to
 * the struck one, or the right stem drawn. Nothing sounds.
 */
export function RhythmSpotView({ question, game, paused, errorLine, frame }: QuestionViewProps<'rhythmSpot'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { options } = question;
  const clef = question.clefSign ?? 'treble';
  const chosenAt = grade && 'optionIndex' in grade.answer ? grade.answer.optionIndex : undefined;
  const pendingAt = game.pending && 'optionIndex' in game.pending ? game.pending.optionIndex : undefined;
  const rightAt = grade?.result.correctIndex;
  const wrongCard = rightAt === undefined ? undefined : options[rightAt];

  return (
    <RoundTemplate
      {...frame}
      question={rhythmSpotTitle(t, question)}
      tight={Boolean(grade)}
      answers={
        <>
          <AnswerGrid
            key={current}
            options={options.map((card, i) => spotCardLabel(t, card, i))}
            correctIndex={rightAt}
            chosenIndex={chosenAt}
            pendingIndex={pendingAt}
            onChoose={(index) => game.answer({ optionIndex: index })}
            keyboard={!paused}
            compact
            plain
            renderOption={(i) => (
              <SpotCard
                card={options[i]!}
                clef={clef}
                corrected={i === rightAt}
                chosenWrong={i === chosenAt && i !== rightAt}
              />
            )}
          />
          {errorLine}
        </>
      }
      answersHint={shortcutsHint(t, options.length)}
      feedback={
        grade &&
        wrongCard && (
          <Feedback
            key={current}
            result={grade.result.isCorrect ? 'correct' : 'wrong'}
            title={t(grade.result.isCorrect ? 'rhythm.feedback.correct' : 'rhythm.feedback.wrong')}
            line={rhythmSpotLine(t, wrongCard, clef)}
            onContinue={game.next}
          />
        )
      }
    />
  );
}

/** One card: the drawing and what is written under it; corrected after the answer. */
function SpotCard({
  card,
  clef,
  corrected,
  chosenWrong,
}: {
  card: RhythmSpotCard;
  clef: 'treble' | 'bass';
  corrected: boolean;
  chosenWrong: boolean;
}) {
  const { t } = useTranslation();
  const mark = (
    <>
      {corrected && <Icon name="check" size={20} />}
      {chosenWrong && <Icon name="cross" size={20} />}
    </>
  );
  if (card.type === 'stem') {
    // the wrong stem dashed next to the right one, once corrected
    const right = stemOf(card.note, clef);
    return (
      <span className="flex w-full flex-col items-center" aria-hidden="true">
        <Staff
          option
          oneNote
          clef={clef}
          label=""
          notes={[
            corrected
              ? { note: card.note, figure: card.figure, stem: right, oldStem: card.stem }
              : { note: card.note, figure: card.figure, stem: card.stem },
          ]}
        />
        <span className="flex h-6 items-center gap-1.5">{mark}</span>
      </span>
    );
  }
  const written = spotCardText(t, card);
  const right =
    card.type === 'named'
      ? t(card.rest ? `rhythm.rests.${card.figure}` : `rhythm.figures.${card.figure}`)
      : unitsText(t, FIGURE_UNITS[card.figure]);
  return (
    <span className="flex w-full flex-col items-center gap-1 py-1" aria-hidden="true">
      <RhythmLine
        option
        groups={[{ figure: card.figure, rest: card.type === 'named' && card.rest, count: 1 }]}
        label=""
      />
      <span className="flex flex-wrap items-center justify-center gap-x-1.5 text-center">
        {mark}
        {corrected && <s className="font-semibold">{written}</s>}
        {corrected ? right : written}
      </span>
    </span>
  );
}
