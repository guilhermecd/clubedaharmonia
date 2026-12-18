import { missedNote } from '@clube/games';
import { useTranslation } from 'react-i18next';
import { Staff, useSequenceBoard } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { clefName } from '../game-text/clef-text';
import { letterName } from '../game-text/keyboard-text';
import { sequenceFeedback } from '../game-text/write-text';
import { type QuestionViewProps, resultOf } from './question-view';
import { useStaffPlayer } from './staff-player';

/** Monte a sequência: the names of the notes on the staff, in order. After the answer they all sound, each one lit. */
export function SequenceView(props: QuestionViewProps<'sequence'>) {
  // the places are empty again at every question
  return <SequenceQuestionView key={props.game.current} {...props} />;
}

function SequenceQuestionView({ question, game, paused, errorLine, frame }: QuestionViewProps<'sequence'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { notes, cards, clefSign: clef = 'treble' } = question;
  const { litEvent, playStaffNotes } = useStaffPlayer([], current);
  const play = () => void playStaffNotes(notes);
  const right = grade?.result.correctNames as typeof cards | undefined;
  const given = grade && 'names' in grade.answer ? grade.answer.names : undefined;
  const board = useSequenceBoard({
    cards: cards.map(letterName),
    places: notes.length,
    reusable: question.reusableCards ?? false,
    disabled: game.pending !== undefined || paused,
    answer: right?.map(letterName),
    onReady: (order) => {
      play();
      game.answer({ names: order.map((card) => cards[card]!) });
    },
  });
  const feedback =
    grade &&
    right &&
    given &&
    sequenceFeedback(
      t,
      question,
      { given, missed: missedNote(right, { names: given }), right },
      resultOf(grade.result),
    );
  const tone = (i: number) => {
    if (litEvent !== undefined) return i === litEvent ? 'lit' : 'faded';
    return right && given?.[i] === right[i] ? 'correct' : undefined;
  };
  return (
    <RoundTemplate
      {...frame}
      question={t('sequence.question')}
      questionHint={grade ? undefined : t(question.reusableCards ? 'sequence.hintBank' : 'sequence.hint')}
      tight={Boolean(grade)}
      stimulus={
        <div className="flex flex-col gap-3">
          <Staff
            notes={notes.map((note, i) => ({ note, tone: tone(i) }))}
            clef={clef}
            label={t('sequence.staffLabel', { count: notes.length, clef: clefName(t, clef) })}
          />
          {board.places}
        </div>
      }
      answers={
        <>
          {board.cards}
          {errorLine}
        </>
      }
      feedback={
        feedback &&
        grade && (
          <Feedback
            key={current}
            result={resultOf(grade.result)}
            title={feedback.title}
            line={feedback.line}
            onListen={play}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
