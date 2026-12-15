import { missedCard } from '@clube/games';
import { useTranslation } from 'react-i18next';
import { PairsBoard } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { pairsFeedback } from '../game-text/write-text';
import { type QuestionViewProps, resultOf } from './question-view';
import { useStaffPlayer } from './staff-player';

/** Pares: link 3 notes to their names, or to the same notes on the other clef. After the answer the right pairs show and the notes sound in order. */
export function PairsView({ question, game, paused, errorLine, frame }: QuestionViewProps<'pairs'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { litEvent, playStaffNotes } = useStaffPlayer([], current);
  const play = () => void playStaffNotes(question.cards.map((card) => card.note));
  const matches = grade?.result.correctPairs;
  const linked = grade && 'pairs' in grade.answer ? grade.answer.pairs : undefined;
  const missed = matches && linked ? missedCard(matches, { pairs: linked }) : 0;
  const feedback =
    grade &&
    linked &&
    pairsFeedback(t, question, { missed, chosen: question.names[linked[missed]!] }, resultOf(grade.result));
  return (
    <RoundTemplate
      {...frame}
      question={t(question.partners ? 'staff.pairs.questionSame' : 'staff.pairs.question')}
      tight={Boolean(grade)}
      answers={
        <>
          <PairsBoard
            key={current}
            cards={question.cards}
            names={question.names}
            partners={question.partners}
            disabled={game.pending !== undefined || paused}
            matches={matches}
            sounding={litEvent}
            onReady={(pairs) => {
              play();
              game.answer({ pairs });
            }}
          />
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
