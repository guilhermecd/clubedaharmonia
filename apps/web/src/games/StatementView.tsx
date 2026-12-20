import { useTranslation } from 'react-i18next';
import { AnswerGrid } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { type QuestionViewProps, shortcutsHint } from './question-view';

/**
 * T1 v2.0 (CC, Relâmpago): two sentences about sounds, one right. No sound plays: it is about the
 * concept, never evidence of listening. A tap answers; after it, the right sentence is said again.
 */
export function StatementView({ question, game, paused, errorLine, frame }: QuestionViewProps<'statement'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const sentence = (id: string) => t(`statements.${id}` as never);
  const options = question.options.map(sentence);
  const chosenAt = grade && 'optionIndex' in grade.answer ? grade.answer.optionIndex : undefined;
  const pendingAt = game.pending && 'optionIndex' in game.pending ? game.pending.optionIndex : undefined;
  const rightAt = grade?.result.correctIndex;
  return (
    <RoundTemplate
      {...frame}
      question={t('statement.question')}
      tight={Boolean(grade)}
      answers={
        <>
          <AnswerGrid
            key={current}
            options={options}
            correctIndex={rightAt}
            chosenIndex={chosenAt}
            pendingIndex={pendingAt}
            onChoose={(index) => game.answer({ optionIndex: index })}
            keyboard={!paused}
            columns={1}
            compact
          />
          {errorLine}
        </>
      }
      answersHint={shortcutsHint(t, options.length)}
      feedback={
        grade &&
        rightAt !== undefined && (
          <Feedback
            key={current}
            result={grade.result.isCorrect ? 'correct' : 'wrong'}
            title={grade.result.isCorrect ? t('statement.right') : t('statement.wasOther')}
            line={options[rightAt]!}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
